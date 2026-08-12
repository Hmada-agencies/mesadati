/** التحقق من الحجز + تخزينه + إشعار صاحب المطعم. */
import fs from "node:fs";
import { PATHS, WA, ensureDir, localNow } from "./config.mjs";
import { sendText, sendTemplate } from "./whatsapp.mjs";

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const HEADER =
  "created_at,restaurant,customer_wa,name,people,date,time,phone,notes,status\n";

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
};

/** بيرجع {ok:true} أو {ok:false, error} برسالة يقدر البوت يقولها للزبون. */
export function validate(client, { name, people, date, time }) {
  const r = client.reservations || {};
  if (!r.enabled) return { ok: false, error: "الحجز مش مفعّل عند هاد المطعم." };

  if (!name || String(name).trim().length < 2) return { ok: false, error: "الاسم ناقص." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return { ok: false, error: "صيغة التاريخ غلط (لازم YYYY-MM-DD)." };
  if (!/^\d{1,2}:\d{2}$/.test(String(time))) return { ok: false, error: "صيغة الوقت غلط (لازم HH:MM)." };

  const n = Number(people);
  if (!Number.isInteger(n) || n < 1) return { ok: false, error: "عدد الأشخاص غلط." };
  const max = Number(r.max_people || 12);
  if (n > max) return { ok: false, error: `أكبر حجز أونلاين ${max} أشخاص. لمجموعة أكبر لازم تحكي مع المطعم.` };

  const now = localNow();
  const when = new Date(`${date}T${String(time).padStart(5, "0")}:00`);
  const nowLocal = new Date(`${now.date}T${now.time}:00`);
  if (Number.isNaN(when.getTime())) return { ok: false, error: "التاريخ أو الوقت غير صالح." };
  if (when <= nowLocal) return { ok: false, error: "الوقت المطلوب بالماضي." };

  const notice = Number(r.min_notice_minutes || 0);
  if (notice && (when - nowLocal) / 60000 < notice) {
    return { ok: false, error: `الحجز بدّه ${notice} دقيقة على الأقل قبل الموعد.` };
  }

  const dayKey = DAY_KEYS[new Date(`${date}T12:00:00`).getDay()];
  const hours = client.hours?.[dayKey];
  if (!hours) return { ok: false, error: "المطعم مسكّر بهاد اليوم." };

  const [open, close] = hours;
  const t = toMinutes(time);
  // آخر حجز قبل الإغلاق بساعة — ما بينحجز على باب السكر
  if (t < toMinutes(open) || t > toMinutes(close) - 60) {
    return { ok: false, error: `ساعات العمل بهاد اليوم ${open}-${close}، وآخر حجز قبل الإغلاق بساعة.` };
  }

  return { ok: true };
}

export function save(client, customerWa, { name, people, date, time, phone, notes }) {
  ensureDir(PATHS.data);
  if (!fs.existsSync(PATHS.reservations)) fs.writeFileSync(PATHS.reservations, HEADER, "utf8");
  const row = [
    new Date().toISOString(), client._slug, customerWa, name, people, date, time,
    phone || customerWa, notes || "", "new",
  ].map(csvCell).join(",");
  fs.appendFileSync(PATHS.reservations, row + "\n", "utf8");
}

/**
 * إشعار صاحب المطعم. هاي الرسالة هي يلي بتخليه يحس بالقيمة كل يوم.
 * خارج نافذة 24 ساعة، Meta بتسمح بالقوالب المعتمدة فقط — عشان هيك في مسارين.
 */
export async function notifyOwner(client, { name, people, date, time, phone }) {
  const to = (client.reservations?.notify_phone || client.escalation_phone || "").replace(/[^\d]/g, "");
  if (!to) {
    console.warn("  ⚠ ما في notify_phone بملف المطعم — الحجز انسجل بس صاحب المطعم ما انبلغ.");
    return { sent: false, reason: "no_number" };
  }

  const summary = `הזמנה חדשה 🍽️\n${name} · ${people} סועדים\n${date} בשעה ${time}\nטלפון: ${phone || "-"}`;

  try {
    if (WA.reservationTemplate) {
      await sendTemplate(to, WA.reservationTemplate, "he", [name, String(people), date, time, phone || "-"]);
    } else {
      await sendText(to, summary);
    }
    return { sent: true };
  } catch (e) {
    if (e.outsideWindow) {
      console.error(
        "  ✗ ما وصل الإشعار: صاحب المطعم برّا نافذة الـ 24 ساعة.\n" +
        "    الحل الدائم: اعمل قالب utility معتمد بلوحة Meta وحط اسمه بـ WHATSAPP_TEMPLATE_RESERVATION.\n" +
        "    حل مؤقت للتجربة: خلي صاحب المطعم يبعت أي رسالة للبوت (بيفتح النافذة 24 ساعة)."
      );
    } else if (e.notAllowed) {
      console.error("  ✗ رقم صاحب المطعم مش ضمن أرقام الاختبار المسموحة — ضيفه بلوحة Meta.");
    } else {
      console.error("  ✗ فشل إشعار صاحب المطعم:", e.message);
    }
    return { sent: false, reason: e.code || "send_failed" };
  }
}
