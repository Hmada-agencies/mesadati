import fs from "node:fs";
import { PATHS, MONTHLY_CAP_USD } from "./config.mjs";

const HEADER = "timestamp,month,post_id,item,units,unit_cost_usd,cost_usd\n";

function ensureLog() {
  if (!fs.existsSync(PATHS.costLog)) fs.writeFileSync(PATHS.costLog, HEADER, "utf8");
}

const monthKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** مجموع المصروف من بداية الشهر الحالي. */
export function monthToDate(month = monthKey()) {
  ensureLog();
  const lines = fs.readFileSync(PATHS.costLog, "utf8").trim().split(/\r?\n/).slice(1);
  let sum = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = line.split(",");
    if (cols[1] === month) sum += Number(cols[6] || 0);
  }
  return Math.round(sum * 10000) / 10000;
}

/**
 * بيوقف التنفيذ قبل ما يصرف لو التقدير بيتجاوز السقف الشهري.
 * هاد هو الحاجز الوحيد بين "مصنع محتوى" و"فاتورة مفاجئة".
 */
export function assertBudget(estimateUsd, label = "العملية") {
  const spent = monthToDate();
  if (spent + estimateUsd > MONTHLY_CAP_USD) {
    throw new Error(
      `وقفت قبل الصرف: ${label} تكلفتها ~$${estimateUsd.toFixed(3)}، ` +
        `والمصروف هذا الشهر $${spent.toFixed(2)} من سقف $${MONTHLY_CAP_USD}. ` +
        `ارفع MONTHLY_CAP_USD بملف .env أو استنى الشهر الجاي.`
    );
  }
  return { spent, remaining: MONTHLY_CAP_USD - spent };
}

export function logCost(postId, item, units, unitCost) {
  ensureLog();
  const cost = units * unitCost;
  const now = new Date();
  fs.appendFileSync(
    PATHS.costLog,
    [now.toISOString(), monthKey(now), postId, item, units, unitCost, cost.toFixed(4)].join(",") + "\n",
    "utf8"
  );
  return cost;
}

// تشغيل مباشر: node scripts/cost.mjs  → يعرض المصروف
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("cost.mjs")) {
  const spent = monthToDate();
  console.log(`المصروف هذا الشهر: $${spent.toFixed(2)} / $${MONTHLY_CAP_USD}`);
  console.log(`المتبقي: $${(MONTHLY_CAP_USD - spent).toFixed(2)}`);
}
