/**
 * تقدير تكلفة بوست أو كل الطابور قبل أي صرف.
 * الاستعمال:
 *   node scripts/estimate.mjs            كل الطابور
 *   node scripts/estimate.mjs <post-id>  بوست واحد
 */
import fs from "node:fs";
import path from "node:path";
import {
  PATHS, MODELS, PRICING, CLIP_SECONDS, MONTHLY_CAP_USD, VIDEO_ENABLED,
  postDir, readBrief, generatedScenes, animatedScenes, totalDuration,
} from "./config.mjs";
import { monthToDate } from "./cost.mjs";

const imgUnit = PRICING.image[MODELS.image] ?? 0.039;
const clipCost = CLIP_SECONDS * PRICING.videoPerSecond;

function estimateOne(id) {
  const brief = readBrief(id);
  const gen = generatedScenes(brief).length;
  const anim = VIDEO_ENABLED ? animatedScenes(brief).length : 0;
  const screens = (brief.scenes || []).filter((s) => s.visual === "screen");
  const missing = screens.filter((s) => !fs.existsSync(path.join(postDir(id), "raw", `scene-${s.n}.mp4`)));
  const done = brief._status?.final === true;
  return {
    id,
    pillar: brief.pillar || "?",
    lang: brief.lang || "?",
    seconds: totalDuration(brief),
    gen,
    anim,
    missing: missing.length,
    cost: done ? 0 : gen * imgUnit + anim * clipCost,
    done,
  };
}

const arg = process.argv[2];
const ids = arg
  ? [arg]
  : fs.existsSync(PATHS.queue)
    ? fs.readdirSync(PATHS.queue)
        .filter((d) => !d.startsWith("_") && fs.existsSync(path.join(PATHS.queue, d, "brief.json")))
        .sort()
    : [];

if (!ids.length) {
  console.log("الطابور فاضي — شغّل /batch-week أول.");
  process.exit(0);
}

const rows = ids.map(estimateOne);
const w = Math.max(...rows.map((r) => r.id.length), 8);

console.log(`\nسعر الصورة: $${imgUnit} (${MODELS.image})`);
console.log(
  VIDEO_ENABLED
    ? `كليبات AI مفعّلة: $${clipCost.toFixed(3)} للكليب (${CLIP_SECONDS}ث)\n`
    : `كليبات AI مطفية — الحركة مجانية بـ ffmpeg (شغّلها بـ VIDEO_ENABLED=true)\n`
);
console.log(`${"البوست".padEnd(w)}  عمود   لغة  الطول  صور  كليب  ناقص  التكلفة`);
console.log("─".repeat(w + 50));
for (const r of rows) {
  console.log(
    `${r.id.padEnd(w)}  ${r.pillar.padEnd(6)} ${r.lang.padEnd(3)}  ${String(r.seconds).padStart(4)}ث  ` +
    `${String(r.gen).padStart(3)}  ${String(r.anim).padStart(4)}  ${String(r.missing).padStart(4)}  ` +
    `${r.done ? "منتج ✓" : "$" + r.cost.toFixed(3)}`
  );
}

const total = rows.reduce((a, r) => a + r.cost, 0);
const spent = monthToDate();
console.log("─".repeat(w + 50));
console.log(`المجموع المتبقي إنتاجه: $${total.toFixed(2)}`);
console.log(`المصروف هذا الشهر: $${spent.toFixed(2)} / $${MONTHLY_CAP_USD}  →  بعد التنفيذ: $${(spent + total).toFixed(2)}`);

const blocked = rows.filter((r) => r.missing > 0);
if (blocked.length) {
  console.log(`\n⚠ ${blocked.length} بوست ناقصهم تسجيلات شاشة (ما بتنولّد — لازم تسجلها بنفسك):`);
  blocked.forEach((r) => console.log(`  • ${r.id} — ${r.missing} تسجيل`));
}
if (spent + total > MONTHLY_CAP_USD) {
  console.log(`\n✗ المجموع بيتجاوز السقف الشهري. قلّل المشاهد المولّدة أو استعمل --no-video.`);
}
