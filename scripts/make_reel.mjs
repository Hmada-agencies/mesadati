/**
 * المونتاج النهائي: مشاهد + كابشنات + لوجو → final.mp4 (1080×1920, 30fps, H.264)
 * الاستعمال: node scripts/make_reel.mjs <post-id>
 *
 * مرحلتين مقصودتين: توحيد كل مشهد لوحده (أسهل بالتشخيص لما يفشل مشهد واحد)،
 * وبعدين دمج + لوجو + صوت.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { VIDEO, PATHS, postDir, readBrief, setStatus, ensureDir, totalDuration } from "./config.mjs";

function ffmpeg(args, label) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", ...args]);
    let err = "";
    p.stderr.on("data", (d) => (err += d.toString()));
    p.on("error", (e) => reject(new Error(`ما قدرت أشغل ffmpeg: ${e.message}`)));
    p.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg فشل عند "${label}" (كود ${code}):\n${err.trim().slice(0, 800)}`))
    );
  });
}

/** أولوية المصدر: فيديو مولّد ← تسجيل شاشة ← صورة ثابتة */
function sourceFor(id, scene) {
  const dir = postDir(id);
  const candidates = [
    { file: path.join(dir, "video", `scene-${scene.n}.mp4`), kind: "video" },
    { file: path.join(dir, "raw", `scene-${scene.n}.mp4`), kind: "video" },
    { file: path.join(dir, "raw", `scene-${scene.n}.mov`), kind: "video" },
    { file: path.join(dir, "images", `scene-${scene.n}.png`), kind: "image" },
  ];
  const hit = candidates.find((c) => fs.existsSync(c.file));
  if (!hit) {
    throw new Error(
      `مشهد ${scene.n}: ما في مصدر. متوقع واحد من:\n` +
        candidates.map((c) => "  • " + path.relative(PATHS.root, c.file)).join("\n") +
        (scene.visual === "screen" ? `\n  ← هاد مشهد تسجيل شاشة: ${scene.source_note || ""}` : "")
    );
  }
  return hit;
}

function findMusic(brief) {
  if (brief.music_file) {
    const p = path.join(PATHS.music, brief.music_file);
    if (fs.existsSync(p)) return p;
  }
  if (!fs.existsSync(PATHS.music)) return null;
  const files = fs.readdirSync(PATHS.music).filter((f) => /\.(mp3|m4a|aac|wav)$/i.test(f));
  return files.length ? path.join(PATHS.music, files[0]) : null;
}

export async function makeReel(id) {
  const brief = readBrief(id);
  const dir = postDir(id);
  const tmp = ensureDir(path.join(dir, "tmp"));

  const total = totalDuration(brief);
  if (total < 20 || total > 40) {
    console.warn(`  ⚠ الطول الكلي ${total}ث — المدى المستهدف 22-35ث حسب strategy.md`);
  }

  // ── مرحلة 1: توحيد كل مشهد ─────────────────────────────────────────────
  const parts = [];
  for (const scene of brief.scenes || []) {
    const dur = Number(scene.duration || 3);
    const src = sourceFor(id, scene);
    const cap = path.join(dir, "captions", `scene-${scene.n}.png`);
    const hasCap = fs.existsSync(cap);
    const out = path.join(tmp, `scene-${scene.n}.mp4`);

    const inputs = ["-i", src.file];

    let base;
    if (src.kind === "image") {
      // صورة ثابتة → حركة كاميرا مجانية (ken burns) بدل كليب مدفوع.
      // بنكبّر 12% وبنزحف للداخل على طول المشهد — بمشهد قصير الفرق عن كليب AI مش بينشاف.
      const frames = Math.max(2, Math.round(dur * VIDEO.fps));
      const step = (0.12 / frames).toFixed(6);
      const bigW = Math.round(VIDEO.width * 1.15);
      const bigH = Math.round(VIDEO.height * 1.15);
      base =
        `[0:v]scale=${bigW}:${bigH}:force_original_aspect_ratio=increase,crop=${bigW}:${bigH},` +
        `zoompan=z='min(zoom+${step},1.12)':d=${frames}:` +
        `x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${VIDEO.width}x${VIDEO.height}:fps=${VIDEO.fps},` +
        `setsar=1,trim=0:${dur},setpts=PTS-STARTPTS`;
    } else {
      // tpad بيمدّ آخر فريم لو الكليب أقصر من مدة المشهد، وبعدها trim بيقص بالضبط
      base =
        `[0:v]scale=${VIDEO.width}:${VIDEO.height}:force_original_aspect_ratio=increase,` +
        `crop=${VIDEO.width}:${VIDEO.height},fps=${VIDEO.fps},setsar=1,` +
        `tpad=stop_mode=clone:stop_duration=${dur},trim=0:${dur},setpts=PTS-STARTPTS`;
    }

    const filter = hasCap
      ? `${base}[bg];[1:v]scale=${VIDEO.width}:${VIDEO.height}[cap];[bg][cap]overlay=0:0:format=auto[v]`
      : `${base}[v]`;

    await ffmpeg(
      [
        "-y", ...inputs,
        ...(hasCap ? ["-i", cap] : []),
        "-filter_complex", filter,
        "-map", "[v]", "-an",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
        out,
      ],
      `مشهد ${scene.n}`
    );
    parts.push(out);
    const how = src.kind === "image" ? "حركة مجانية" : "كليب";
    console.log(`  ✓ مشهد ${scene.n} (${dur}ث · ${how} · ${path.basename(src.file)}${hasCap ? " + كابشن" : ""})`);
  }

  if (!parts.length) throw new Error("ما في مشاهد بالـ brief.");

  // ── مرحلة 2: دمج + لوجو + موسيقى ───────────────────────────────────────
  const listFile = path.join(tmp, "concat.txt");
  fs.writeFileSync(listFile, parts.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"), "utf8");

  const final = path.join(dir, "final.mp4");
  const hasLogo = fs.existsSync(PATHS.logoPng);
  const music = findMusic(brief);

  const args = ["-y", "-f", "concat", "-safe", "0", "-i", listFile];
  if (hasLogo) args.push("-i", PATHS.logoPng);
  if (music) args.push("-stream_loop", "-1", "-i", music);

  if (hasLogo) {
    args.push(
      "-filter_complex",
      `[1:v]scale=96:96,format=rgba,colorchannelmixer=aa=0.85[lg];[0:v][lg]overlay=W-w-40:40[v]`,
      "-map", "[v]"
    );
  } else {
    args.push("-map", "0:v");
  }

  if (music) args.push("-map", `${hasLogo ? 2 : 1}:a`, "-shortest", "-c:a", "aac", "-b:a", "128k");
  else args.push("-an");

  args.push("-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", "-r", String(VIDEO.fps), final);

  await ffmpeg(args, "الدمج النهائي");

  setStatus(id, "final", true);
  const mb = (fs.statSync(final).size / 1048576).toFixed(1);
  console.log(`\n  ✓ جاهز: ${path.relative(PATHS.root, final)}  (${total}ث · ${mb}MB${music ? " · مع موسيقى" : " · بدون صوت"})`);
  if (!music) console.log("    ملاحظة: انشره وضيف صوت trending من داخل انستقرام — بيوصل أكثر من موسيقى مدمجة.");
  return final;
}

if (process.argv[1]?.endsWith("make_reel.mjs")) {
  const id = process.argv[2];
  if (!id) { console.error("الاستعمال: node scripts/make_reel.mjs <post-id>"); process.exit(1); }
  makeReel(id).catch((e) => { console.error("✗ " + e.message); process.exit(1); });
}
