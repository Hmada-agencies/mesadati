/**
 * تحويل الصور المولّدة لكليبات فيديو (Seedance عبر fal.ai).
 * الاستعمال: node scripts/img2video.mjs <post-id>
 *
 * مشاهد visual="screen" ما بتنولّد — لازم تكون تسجيل شاشة حقيقي بـ raw/scene-N.mp4
 */
import fs from "node:fs";
import path from "node:path";
import { fal } from "@fal-ai/client";
import {
  MODELS, PRICING, CLIP_SECONDS, PATHS, postDir, readBrief,
  setStatus, ensureDir, animatedScenes, requireEnv,
} from "./config.mjs";
import { assertBudget, logCost } from "./cost.mjs";

async function animate(imgPath, motionPrompt) {
  const buf = fs.readFileSync(imgPath);
  const url = await fal.storage.upload(new Blob([buf], { type: "image/png" }));

  const result = await fal.subscribe(MODELS.video, {
    input: {
      image_url: url,
      prompt: motionPrompt || "slow push in, subtle natural motion",
      resolution: "1080p",
      duration: String(CLIP_SECONDS),
    },
    logs: false,
  });

  const videoUrl = result?.data?.video?.url || result?.video?.url;
  if (!videoUrl) throw new Error(`الرد ما فيه رابط فيديو: ${JSON.stringify(result?.data || result).slice(0, 200)}`);

  const res = await fetch(videoUrl);
  if (!res.ok) throw new Error(`فشل تنزيل الفيديو: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function imgToVideo(id) {
  fal.config({ credentials: requireEnv("FAL_KEY", "جيبه من https://fal.ai/dashboard/keys") });

  const brief = readBrief(id);
  const scenes = animatedScenes(brief);

  // تحقق إن تسجيلات الشاشة موجودة قبل ما نصرف ولا دولار
  const missing = (brief.scenes || [])
    .filter((s) => s.visual === "screen")
    .filter((s) => !fs.existsSync(path.join(postDir(id), "raw", `scene-${s.n}.mp4`)));
  if (missing.length) {
    const list = missing.map((s) => `  • مشهد ${s.n}: raw/scene-${s.n}.mp4 — ${s.source_note || "تسجيل شاشة"}`).join("\n");
    throw new Error(`ناقص تسجيلات شاشة (ما بتنولّد — لازم تسجلها بنفسك):\n${list}`);
  }

  if (scenes.length === 0) {
    console.log("• ما في مشاهد معلّمة animate:true — كلها رح تاخد حركة مجانية بـ ffmpeg.");
    setStatus(id, "video", true);
    return;
  }

  const perClip = CLIP_SECONDS * PRICING.videoPerSecond;
  const estimate = scenes.length * perClip;
  const { remaining } = assertBudget(estimate, `${scenes.length} كليب × ${CLIP_SECONDS}ث`);
  console.log(`• ${scenes.length} كليب × $${perClip.toFixed(3)} = ~$${estimate.toFixed(3)} (متبقي: $${remaining.toFixed(2)})`);

  const outDir = ensureDir(path.join(postDir(id), "video"));

  for (const scene of scenes) {
    const out = path.join(outDir, `scene-${scene.n}.mp4`);
    if (fs.existsSync(out)) {
      console.log(`  ↷ مشهد ${scene.n}: الفيديو موجود، تخطيت`);
      continue;
    }
    const img = path.join(postDir(id), "images", `scene-${scene.n}.png`);
    if (!fs.existsSync(img)) throw new Error(`ما لقيت صورة المشهد ${scene.n} — شغّل gen_images.mjs أول.`);

    let buf, lastErr;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        buf = await animate(img, scene.motion_prompt);
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`  ⚠ مشهد ${scene.n} محاولة ${attempt}/2 فشلت: ${err.message}`);
        if (attempt < 2) await new Promise((r) => setTimeout(r, 3000));
      }
    }
    if (!buf) throw new Error(`فشل توليد فيديو المشهد ${scene.n}: ${lastErr?.message}`);

    fs.writeFileSync(out, buf);
    logCost(id, `video:${MODELS.video}`, CLIP_SECONDS, PRICING.videoPerSecond);
    console.log(`  ✓ مشهد ${scene.n} → ${path.relative(PATHS.root, out)}`);
  }

  setStatus(id, "video", true);
}

if (process.argv[1]?.endsWith("img2video.mjs")) {
  const id = process.argv[2];
  if (!id) { console.error("الاستعمال: node scripts/img2video.mjs <post-id>"); process.exit(1); }
  imgToVideo(id).catch((e) => { console.error("✗ " + e.message); process.exit(1); });
}
