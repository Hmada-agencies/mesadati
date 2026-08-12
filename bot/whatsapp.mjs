/** طبقة WhatsApp Cloud API الرسمية (Meta Graph API). */
import { WA } from "./config.mjs";

const api = (p) => `https://graph.facebook.com/${WA.version}/${p}`;

async function post(body) {
  if (!WA.token || !WA.phoneNumberId) {
    throw new Error("WHATSAPP_TOKEN أو WHATSAPP_PHONE_NUMBER_ID فاضي بملف .env");
  }
  const res = await fetch(api(`${WA.phoneNumberId}/messages`), {
    method: "POST",
    headers: { Authorization: `Bearer ${WA.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data?.error || {};
    const e = new Error(`WhatsApp API ${res.status}: ${err.message || JSON.stringify(data).slice(0, 200)}`);
    e.code = err.code;
    e.subcode = err.error_subcode;
    e.outsideWindow = err.code === 131047 || /24 hour|re-engagement/i.test(err.message || "");
    e.notAllowed = err.code === 131030; // الرقم مش ضمن المستقبِلين المسموحين برقم الاختبار
    throw e;
  }
  return data;
}

export const sendText = (to, body) =>
  post({ to, type: "text", text: { preview_url: false, body: String(body).slice(0, 4000) } });

/** رسالة قالب معتمد — الطريقة الوحيدة للتواصل خارج نافذة الـ 24 ساعة. */
export const sendTemplate = (to, name, lang, params = []) =>
  post({
    to,
    type: "template",
    template: {
      name,
      language: { code: lang },
      ...(params.length
        ? { components: [{ type: "body", parameters: params.map((t) => ({ type: "text", text: String(t) })) }] }
        : {}),
    },
  });

/** تعليم الرسالة كمقروءة + مؤشر الكتابة. فشلها ما بيوقف البوت. */
export async function markRead(messageId, withTyping = true) {
  try {
    await post({
      status: "read",
      message_id: messageId,
      ...(withTyping ? { typing_indicator: { type: "text" } } : {}),
    });
  } catch (e) {
    if (withTyping) return markRead(messageId, false); // نسخ API أقدم ما بتدعم المؤشر
    console.warn("  ⚠ ما قدرت أعلّم الرسالة كمقروءة:", e.message);
  }
}

/** استخراج الرسائل من payload الـ webhook. */
export function parseWebhook(body) {
  const out = [];
  for (const entry of body?.entry || []) {
    for (const change of entry.changes || []) {
      const v = change.value || {};
      for (const m of v.messages || []) {
        out.push({
          id: m.id,
          from: m.from,
          type: m.type,
          text: m.type === "text" ? m.text?.body : null,
          name: v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name || null,
          timestamp: Number(m.timestamp || 0),
        });
      }
    }
  }
  return out;
}
