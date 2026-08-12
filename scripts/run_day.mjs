/**
 * الأوركستريتور: brief.json → final.mp4
 * الاستعمال:
 *   node scripts/run_day.mjs <post-id>              تشغيل كامل
 *   node scripts/run_day.mjs <post-id> --dry-run    فحص بدون صرف ولا توليد
 *   node scripts/run_day.mjs <post-id> --no-video   صور ثابتة بدل كليبات (توفير)
 */
import fs from "node:fs";
import path from "node:path";
import {
  PATHS, MODELS, PRICING, CLIP_SECONDS, MONTHLY_CAP_USD, VIDEO_ENABLED,
  postDir, readBrief, generatedScenes, animatedScenes, totalDuration,
} from "./config.mjs";
import { monthToDate } from "./cost.mjs";
import { genImages } from "./gen_images.mjs";
import { imgToVideo } from "./img2video.mjs";
import { renderCaptions } from "./render_captions.mjs";
import { makeReel } from "./make_reel.mjs";

function preflight(id, { noVideo }) {
  const brief = readBrief(id);
  const problems = [];
  const warnings = [];

  if (!brief.scenes?.length) problems.push("ما في مشاهد بالـ brief");
  const total = totalDuration(brief);
  if (total < 22 || total > 35) warnings.push(`الطول ${total}ث خارج المدى المستهدف 22-35ث`);
  if (!brief.cta) warnings.push("ما في CTA");
  if (!brief.caption_post) warnings.push("ما في كابشن منشور");

  for (const s of brief.scenes || []) {
    if (s.visual === "generated" && !s.image_prompt)
      problems.push(`مشهد ${s.n}: مولّد بس بدون image_prompt (شغّل image-prompt-agent)`);
    if (s.visual === "screen") {
      const raw = path.join(postDir(id), "raw", `scene-${s.n}.mp4`);
      if (!fs.existsSync(raw))
        problems.push(`مشهد ${s.n}: ناقص تسجيل شاشة → raw/scene-${s.n}.mp4 — ${s.source_note || ""}`);
    }
  }

  const gen = generatedScenes(brief);
  const anim = animatedScenes(brief);
  const imgUnit = PRICING.image[MODELS.image] ?? 0.039;
  const cost = gen.length * imgUnit + (noVideo ? 0 : anim.length * CLIP_SECONDS * PRICING.videoPerSecond);

  return { brief, problems, warnings, total, genCount: gen.length, animCount: anim.length, cost };
}

export async function runDay(id, opts = {}) {
  console.log(`\n━━ ${id} ━━`);
  // الكليبات المدفوعة مطفية افتراضياً — الحركة بتيجي مجاناً من ffmpeg
  opts = { ...opts, noVideo: opts.noVideo || !VIDEO_ENABLED };
  const { brief, problems, warnings, total, genCount, animCount, cost } = preflight(id, opts);

  console.log(`عمود: ${brief.pillar} · لغة: ${brief.lang} · ${brief.scenes.length} مشهد · ${total}ث`);
  console.log(`صور مولّدة: ${genCount} · كليبات مدفوعة: ${animCount} · تكلفة مقدّرة: $${cost.toFixed(3)}`);
  console.log(`المصروف هذا الشهر: $${monthToDate().toFixed(2)} / $${MONTHLY_CAP_USD}`);

  warnings.forEach((w) => console.warn(`  ⚠ ${w}`));
  if (problems.length) {
    console.error("\n✗ وقفت قبل ما أبدأ:");
    problems.forEach((p) => console.error(`  • ${p}`));
    throw new Error("صلّح النقاط فوق وأعد التشغيل.");
  }

  if (opts.dryRun) {
    console.log("\n✓ الفحص نظيف. شيل --dry-run للتشغيل الفعلي.");
    return null;
  }

  console.log("\n[1/4] توليد الصور (Nano Banana)");
  await genImages(id);

  if (opts.noVideo) {
    console.log("\n[2/4] بدون كليبات مدفوعة — كل المشاهد بتاخد حركة كاميرا مجانية بـ ffmpeg");
  } else {
    console.log("\n[2/4] تحويل الصور لفيديو (Seedance)");
    await imgToVideo(id);
  }

  console.log("\n[3/4] رسم الكابشنات (Chrome)");
  await renderCaptions(id);

  console.log("\n[4/4] المونتاج (ffmpeg)");
  const final = await makeReel(id);

  console.log(`\nالمصروف بعد هاد البوست: $${monthToDate().toFixed(2)} / $${MONTHLY_CAP_USD}`);
  return final;
}

if (process.argv[1]?.endsWith("run_day.mjs")) {
  const args = process.argv.slice(2);
  const id = args.find((a) => !a.startsWith("--"));
  if (!id) {
    console.error("الاستعمال: node scripts/run_day.mjs <post-id> [--dry-run] [--no-video]");
    const q = PATHS.queue;
    if (fs.existsSync(q)) {
      const ids = fs.readdirSync(q).filter((d) => fs.existsSync(path.join(q, d, "brief.json")));
      if (ids.length) console.error("\nالبوستات الجاهزة:\n" + ids.map((i) => "  " + i).join("\n"));
    }
    process.exit(1);
  }
  runDay(id, { dryRun: args.includes("--dry-run"), noVideo: args.includes("--no-video") })
    .catch((e) => { console.error("\n✗ " + e.message); process.exit(1); });
}
