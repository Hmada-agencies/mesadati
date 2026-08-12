/**
 * webhook واتساب. تشغيل: node bot/server.mjs
 *
 * Meta بتتوقع رد 200 بسرعة، عشان هيك بنرد فوراً وبنعالج الرسالة بالخلفية.
 */
import http from "node:http";
import { PORT, WA, loadClient } from "./config.mjs";
import { parseWebhook, sendText, markRead } from "./whatsapp.mjs";
import { getSession, log, activeCount } from "./session.mjs";
import { reply } from "./brain.mjs";

const restaurant = loadClient();
const seen = new Set(); // Meta بتعيد إرسال نفس الرسالة أحياناً — بنمنع الرد مرتين

if (restaurant._placeholder) {
  console.warn("⚠ شغال على بيانات مبدئية (clients/demo.json) — بدّلها ببيانات المطعم الحقيقي قبل أي ديمو.\n");
}

async function handle(msg) {
  if (seen.has(msg.id)) return;
  seen.add(msg.id);
  if (seen.size > 1000) seen.clear();

  if (msg.type !== "text" || !msg.text) {
    await sendText(msg.from, "אני עונה על הודעות טקסט בלבד כרגע 🙂");
    return;
  }

  console.log(`\n← ${msg.from}${msg.name ? ` (${msg.name})` : ""}: ${msg.text}`);
  log(msg.from, "in", msg.text);
  await markRead(msg.id);

  const started = Date.now();
  try {
    const session = getSession(msg.from);
    const out = await reply(session, restaurant, msg.text);
    await sendText(msg.from, out.text);
    log(msg.from, "out", out.text);
    console.log(`→ ${out.text}`);
    console.log(`  (${Date.now() - started}ms${out.reserved ? " · حجز" : ""}${out.escalated ? " · تحويل" : ""})`);
  } catch (e) {
    console.error("  ✗ فشل الرد:", e.message);
    try {
      await sendText(msg.from, "סליחה, יש תקלה רגעית. מישהו מהמסעדה יחזור אליך.");
    } catch {}
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, restaurant: restaurant._slug, sessions: activeCount() }));
  }

  // تحقق الـ webhook من Meta
  if (req.method === "GET" && url.pathname === "/webhook") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token && token === WA.verifyToken) {
      console.log("✓ Meta تحققت من الـ webhook");
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end(challenge);
    }
    console.warn("✗ فشل تحقق الـ webhook — VERIFY_TOKEN مش مطابق");
    res.writeHead(403);
    return res.end();
  }

  if (req.method === "POST" && url.pathname === "/webhook") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      res.writeHead(200);
      res.end(); // نرد فوراً، وبعدها نعالج
      try {
        for (const msg of parseWebhook(JSON.parse(body || "{}"))) handle(msg);
      } catch (e) {
        console.error("✗ payload غير صالح:", e.message);
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, () => {
  console.log(`🍽️  بوت ${restaurant.name_he || restaurant._slug} شغال على المنفذ ${PORT}`);
  console.log(`   webhook:  http://localhost:${PORT}/webhook`);
  console.log(`   صحة:      http://localhost:${PORT}/health`);
  if (!WA.token) console.warn("   ⚠ WHATSAPP_TOKEN فاضي — الاستقبال شغال بس الإرسال رح يفشل");
  console.log("\n   للتجربة بدون واتساب:  npm run bot:chat\n");
});
