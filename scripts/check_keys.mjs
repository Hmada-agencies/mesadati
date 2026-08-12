/**
 * فحص إن المفاتيح موجودة وشغالة — بدون ما يصرف ولا دولار.
 * الاستعمال: node scripts/check_keys.mjs
 */
import { MONTHLY_CAP_USD, VIDEO_ENABLED } from "./config.mjs";

const mask = (k) => (k.length > 12 ? `${k.slice(0, 6)}…${k.slice(-4)}` : "…");
let bad = 0;

console.log("\n━━ فحص المفاتيح ━━\n");

// ── Gemini (الصور) ──────────────────────────────────────────────
const gk = process.env.GEMINI_API_KEY?.trim();
if (!gk) {
  console.error("✗ GEMINI_API_KEY فاضي بملف .env");
  bad++;
} else {
  console.log(`• GEMINI_API_KEY: ${mask(gk)}`);
  try {
    // نداء مجاني: قائمة النماذج — بيتأكد إن المفتاح مقبول بدون ما يولّد صورة
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
      headers: { "x-goog-api-key": gk },
    });
    if (r.ok) {
      const data = await r.json();
      const names = (data.models || []).map((m) => m.name.replace("models/", ""));
      const hasImage = names.some((n) => n.includes("flash-image") || n.includes("pro-image"));
      console.log(`  ✓ المفتاح شغال (${names.length} نموذج متاح)`);
      if (hasImage) {
        console.log("  ✓ نموذج توليد الصور متاح");
        console.log("  ℹ ملاحظة: توفّر النموذج مش نفسه الإذن باستعماله.");
        console.log("    الطبقة المجانية بتعطي صفر صور — لازم فوترة مفعّلة على المشروع.");
        console.log("    التأكد الوحيد بيصير عند أول توليد فعلي.");
      } else { console.warn("  ⚠ ما لقيت نموذج صور بالقائمة"); bad++; }
    } else {
      const t = await r.text();
      console.error(`  ✗ المفتاح مرفوض (HTTP ${r.status}): ${t.slice(0, 150)}`);
      bad++;
    }
  } catch (e) {
    console.error(`  ✗ ما قدرت أوصل لجوجل: ${e.message}`);
    bad++;
  }
}

// ── fal.ai (الفيديو) ────────────────────────────────────────────
const fk = process.env.FAL_KEY?.trim();
if (!VIDEO_ENABLED) {
  console.log("\n• كليبات AI المدفوعة: مطفية (VIDEO_ENABLED=false)");
  console.log("  ✓ الحركة بتيجي مجاناً من ffmpeg — مفتاح fal مش مطلوب هلق");
} else if (!fk) {
  console.error("\n✗ FAL_KEY فاضي بملف .env (مطلوب لأن VIDEO_ENABLED=true)");
  bad++;
} else {
  console.log(`\n• FAL_KEY: ${mask(fk)}`);
  if (!fk.includes(":")) {
    console.warn("  ⚠ الشكل غريب — مفتاح fal عادة بيكون <id>:<secret>. تأكد إنك نسخته كامل.");
  }
  // فحص مجاني: بنسأل عن حالة طلب وهمي. لو المفتاح سليم بيرجع 404 (الطلب مش موجود)،
  // ولو المفتاح غلط بيرجع 401/403 قبل ما يوصل لفحص الطلب.
  const probe = "https://queue.fal.run/fal-ai/flux/requests/00000000-0000-0000-0000-000000000000/status";
  try {
    const r = await fetch(probe, { headers: { Authorization: `Key ${fk}` } });
    if (r.status === 404 || r.status === 400) {
      console.log("  ✓ المفتاح شغال");
    } else if (r.status === 401) {
      console.error("  ✗ المفتاح غلط أو ناقص — تأكد إنك نسخته كامل (id:secret)");
      bad++;
    } else if (r.status === 403) {
      console.error("  ✗ المفتاح مرفوض (403) — عادة معناها الحساب بدون وسيلة دفع مفعّلة");
      console.error("    افتح fal.ai/dashboard/billing وضيف بطاقة، بعدها أعد الفحص.");
      bad++;
    } else if (r.ok) {
      console.log("  ✓ المفتاح شغال");
    } else {
      console.log(`  ⚠ رد غير متوقع (HTTP ${r.status}) — رح نتأكد عند أول توليد فيديو`);
    }
  } catch (e) {
    console.error(`  ✗ ما قدرت أوصل لـ fal: ${e.message}`);
    bad++;
  }
}

console.log(`\nسقف الإنفاق الشهري: $${MONTHLY_CAP_USD}`);
console.log("─".repeat(46));
if (bad) { console.error(`✗ ${bad} مشكلة. صلّحها بملف .env وأعد الفحص.`); process.exit(1); }
console.log("✓ كل إشي جاهز. المصنع بيقدر يشتغل.");
