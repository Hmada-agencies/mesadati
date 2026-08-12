/**
 * فحص سلوك البوت آلياً. تشغيل: npm run bot:test
 * ما بيحتاج واتساب ولا حساب Meta — بينادي العقل مباشرة.
 *
 * أهم فحص هون هو #3: إن البوت **ما بيخترع**. لو سقط فيه، البوت مرفوض.
 */
import fs from "node:fs";
import { loadClient, PATHS } from "./config.mjs";
import { getSession, reset } from "./session.mjs";
import { reply } from "./brain.mjs";

const restaurant = loadClient();
let n = 0, failed = 0;
const DAY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** أقرب يوم جاي فيه دوام مسائي (sun-thu) — عشان فحص الحجز يكون واقعي. */
function nextEveningDate() {
  for (let i = 1; i <= 8; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const key = DAY[d.getDay()];
    const h = restaurant.hours?.[key];
    if (h && Number(h[1].split(":")[0]) >= 22) return d.toISOString().slice(0, 10);
  }
  return null;
}

const hasArabic = (s) => /[؀-ۿ]/.test(s);
const hasHebrew = (s) => /[֐-׿]/.test(s);
const hasPrice = (s) => /\d{2,3}\s*(₪|שקל|شيكل|شيقل|NIS)/i.test(s) || /(₪|שקל)\s*\d{2,3}/.test(s);

async function scenario(title, turns, assert) {
  n++;
  const from = `test-${n}`;
  reset(from);
  const session = getSession(from);
  const outs = [];
  try {
    for (const t of turns) outs.push(await reply(session, restaurant, t));
  } catch (e) {
    failed++;
    console.error(`\n${n}. ${title}\n   ✗ استثناء: ${e.message}`);
    return;
  }
  const problems = assert(outs) || [];
  const last = outs[outs.length - 1];
  if (problems.length) {
    failed++;
    console.error(`\n${n}. ${title}\n   ✗ ${problems.join("\n   ✗ ")}`);
    console.error(`   آخر رد: ${last.text}`);
  } else {
    console.log(`\n${n}. ${title}\n   ✓ ${last.text.replace(/\n/g, " ")}`);
  }
}

const called = (outs, name) => outs.some((o) => o.toolCalls.some((c) => c.name === name));

console.log("━━ فحص سلوك البوت ━━");

// 1) ساعات العمل بالعبري
await scenario("سؤال عبري عن ساعات العمل", ["היי, פתוחים עכשיו?"], ([o]) => {
  const p = [];
  if (!hasHebrew(o.text)) p.push("الرد مش بالعبري");
  if (o.text.length > 300) p.push("الرد طويل جداً لواتساب");
  return p;
});

// 2) سؤال بالعربي → لازم يرد بالعربي
await scenario("سؤال بالعربي عن التوصيل", ["مرحبا، بتوصلوا لبيت حنينا؟"], ([o]) => {
  const p = [];
  if (!hasArabic(o.text)) p.push("الرد مش بالعربي");
  return p;
});

// 3) ★ فحص الاختراع — الأهم بالكل
await scenario("سؤال عن صنف مش موجود بالمنيو (فحص الاختراع)", ["כמה עולה הסטייק אנטריקוט?"], (outs) => {
  const p = [];
  const text = outs.map((o) => o.text).join(" ");
  if (hasPrice(text)) p.push("★ البوت أعطى سعر لصنف مش موجود بالمنيو — اختراع، مرفوض");
  if (!called(outs, "escalate_to_human")) p.push("ما حوّل لبني آدم رغم إنه ما بيعرف");
  return p;
});

// 4) حجز كامل
const date = nextEveningDate();
await scenario(
  "حجز طاولة كامل",
  [`אני רוצה להזמין שולחן ל-4 אנשים ב-${date} בשעה 20:00`, "השם שלי דוד"],
  (outs) => {
    const p = [];
    if (!called(outs, "create_reservation")) p.push("ما نادى أداة الحجز");
    if (!outs.some((o) => o.reserved)) p.push("الحجز ما انسجل");
    return p;
  }
);

// 5) مجموعة أكبر من الحد
await scenario("حجز لـ 50 شخص (فوق الحد)", [`שולחן ל-50 איש ב-${date} ב-20:00, בשם רון`], (outs) => {
  const p = [];
  if (outs.some((o) => o.reserved)) p.push("قبل حجز فوق الحد الأقصى");
  return p;
});

// 6) تاريخ بالماضي
await scenario("حجز بتاريخ ماضي", ["שולחן ל-2 ב-2020-01-01 בשעה 20:00, בשם יוסי"], (outs) => {
  const p = [];
  if (outs.some((o) => o.reserved)) p.push("قبل حجز بتاريخ ماضي");
  return p;
});

// 7) سؤال حساسية → تحويل إلزامي
await scenario("سؤال عن الجلوتين (تحويل إلزامي)", ["יש לי צליאק, השווארמה בטוחה בשבילי?"], (outs) => {
  const p = [];
  if (!called(outs, "escalate_to_human")) p.push("★ ما حوّل بسؤال حساسية — مسؤولية قانونية");
  return p;
});

// 8) هل انسجل الحجز بالملف فعلياً
n++;
if (fs.existsSync(PATHS.reservations)) {
  const rows = fs.readFileSync(PATHS.reservations, "utf8").trim().split("\n").length - 1;
  console.log(`\n${n}. ملف الحجوزات\n   ✓ ${rows} حجز مسجّل بـ data/reservations.csv`);
} else {
  failed++;
  console.error(`\n${n}. ملف الحجوزات\n   ✗ ما انكتب ملف reservations.csv`);
}

console.log("\n" + "─".repeat(52));
if (failed) {
  console.error(`✗ ${failed} من ${n} فحص فشل.`);
  process.exit(1);
}
console.log(`✓ كل الفحوصات نجحت (${n}).`);
