/**
 * فحص البايبلاين بدون أي API ولا مصاري.
 * بيتأكد من الجزئين يلي بيفشلوا عادة: رسم العبري RTL، ودمج ffmpeg.
 *
 * الاستعمال: node scripts/selftest.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { PATHS, VIDEO, postDir, ensureDir, writeBrief } from "./config.mjs";
import { renderCaptions } from "./render_captions.mjs";
import { makeReel } from "./make_reel.mjs";

const ID = "_selftest";

const BRIEF = {
  id: ID,
  date: new Date().toISOString().slice(0, 10),
  pillar: "proof",
  lang: "he",
  topic: "فحص البايبلاين",
  hook: 'השעה 23:40. לקוח שואל "פתוחים?".',
  scenes: [
    { n: 1, duration: 3, caption: "השעה 23:40", highlight: "23:40", visual: "static" },
    { n: 2, duration: 3, caption: "4 הודעות. אף אחת לא נענתה.", highlight: "4", visual: "static" },
    { n: 3, duration: 3, caption: "3 שניות. אוטומטי.", highlight: "3 שניות", visual: "static" },
    { n: 4, duration: 3, caption: "الرد بـ 3 ثواني. أوتوماتيك.", highlight: "3 ثواني", visual: "static" },
  ],
  caption_post: "فحص",
  hashtags: ["#מסעדות"],
  cta: 'כתוב לי "בוט" בדיאם',
  _status: {},
};

const run = (args, label) =>
  new Promise((res, rej) => {
    const p = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", ...args]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => rej(new Error(`ffmpeg ما اشتغل: ${e.message}`)));
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`${label} فشل (${c}): ${err.slice(0, 400)}`))));
  });

let failures = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { failures++; console.error(`  ✗ ${m}`); };

console.log("\n━━ فحص البايبلاين ━━\n");

// 1) ffmpeg
console.log("[1/4] ffmpeg");
if (!ffmpegPath || !fs.existsSync(ffmpegPath)) { bad("ffmpeg-static مش منصّب — شغّل npm install"); process.exit(1); }
ok(`ffmpeg موجود: ${path.basename(ffmpegPath)}`);

// 2) صور خلفية وهمية
console.log("\n[2/4] تجهيز خلفيات وهمية");
const dir = ensureDir(postDir(ID));
const imgDir = ensureDir(path.join(dir, "images"));
writeBrief(ID, BRIEF);
const colors = ["0x1B1712", "0x3A2A18", "0x2A2018", "0x241C14"];
for (let i = 0; i < BRIEF.scenes.length; i++) {
  const out = path.join(imgDir, `scene-${i + 1}.png`);
  await run(["-y", "-f", "lavfi", "-i", `color=c=${colors[i]}:s=${VIDEO.width}x${VIDEO.height}`, "-frames:v", "1", out], "خلفية");
}
ok(`${BRIEF.scenes.length} خلفية جاهزة`);

// 3) الكابشنات — الاختبار الحقيقي: عبري RTL + عربي
console.log("\n[3/4] رسم الكابشنات (Chrome) — العبري والعربي");
try {
  await renderCaptions(ID);
  for (const s of BRIEF.scenes) {
    const p = path.join(dir, "captions", `scene-${s.n}.png`);
    if (!fs.existsSync(p)) { bad(`كابشن المشهد ${s.n} ما انرسم`); continue; }
    const kb = fs.statSync(p).size / 1024;
    if (kb < 3) bad(`كابشن المشهد ${s.n} حجمه ${kb.toFixed(1)}KB — غالباً فاضي (مشكلة خط)`);
    else ok(`كابشن ${s.n}: ${kb.toFixed(0)}KB`);
  }
  if (fs.existsSync(PATHS.logoPng)) ok("اللوجو انحوّل لـ PNG"); else bad("اللوجو ما انحوّل");
} catch (e) {
  bad(`رسم الكابشنات فشل: ${e.message}`);
}

// 4) المونتاج
console.log("\n[4/4] المونتاج");
try {
  const final = await makeReel(ID);
  const mb = fs.statSync(final).size / 1048576;
  if (mb < 0.05) bad(`الفيديو حجمه ${mb.toFixed(2)}MB — صغير بشكل مريب`);
  else ok(`final.mp4 = ${mb.toFixed(1)}MB`);
} catch (e) {
  bad(`المونتاج فشل: ${e.message}`);
}

console.log("\n" + "─".repeat(50));
if (failures) {
  console.error(`✗ ${failures} فحص فشل.`);
  process.exit(1);
}
console.log("✓ البايبلاين شغال. افتح الملف وتأكد بعينك إن العبري بالاتجاه الصح:");
console.log(`  ${path.join(dir, "final.mp4")}`);
console.log("\n(ما انصرف ولا دولار — كل هاد بدون APIs.)");
