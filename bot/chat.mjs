/**
 * محادثة مع البوت من الترمينال — بدون واتساب وبدون حساب Meta.
 *
 *   npm run bot:chat                    محادثة حية
 *   node bot/chat.mjs < محادثة.txt      تشغيل محادثة جاهزة (سطر = رسالة)
 *
 * هاي أسرع طريقة تجرب عقل البوت وتتأكد إنه ما بيخترع، قبل أي إعداد.
 */
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { loadClient } from "./config.mjs";
import { getSession, reset } from "./session.mjs";
import { reply } from "./brain.mjs";

const restaurant = loadClient();
const FROM = "972500000001"; // رقم وهمي للجلسة المحلية

console.log(`\n🍽️  ${restaurant.name_he || restaurant._slug} — محادثة تجريبية`);
if (restaurant._placeholder) console.log("⚠ بيانات مبدئية (clients/demo.json)");

/** بيرجع true لو لازم نوقف. */
async function handle(text, echo = false) {
  if (!text) return false;
  if (text === "/exit") return true;
  if (text === "/reset") { reset(FROM); console.log("(انمسحت المحادثة)\n"); return false; }

  if (echo) console.log(`انت ← ${text}`);
  const started = Date.now();
  try {
    const out = await reply(getSession(FROM), restaurant, text);
    const flags = [out.reserved && "حجز", out.escalated && "تحويل"].filter(Boolean);
    console.log(`بوت → ${out.text}`);
    console.log(`      (${Date.now() - started}ms${flags.length ? " · " + flags.join(" · ") : ""})\n`);
  } catch (e) {
    console.error(`✗ ${e.message}\n`);
  }
  return false;
}

if (stdin.isTTY) {
  console.log("اكتب رسالتك بالعبري أو العربي. أوامر: /reset لمسح المحادثة · /exit للخروج\n");
  const rl = readline.createInterface({ input: stdin, output: stdout });
  let closed = false;
  rl.on("close", () => (closed = true));

  while (!closed) {
    let text;
    try {
      text = (await rl.question("انت ← ")).trim();
    } catch {
      break; // انسكّر الإدخال (Ctrl+C / Ctrl+D) — خروج بهدوء
    }
    if (await handle(text)) break;
  }
  rl.close();
} else {
  // إدخال موجّه: بنقراه كله أول، لأن الانتظار بين الأسطر بيسكّر المجرى
  const input = await new Promise((res) => {
    let data = "";
    stdin.setEncoding("utf8");
    stdin.on("data", (c) => (data += c));
    stdin.on("end", () => res(data));
  });
  console.log("(محادثة جاهزة)\n");
  for (const line of input.split(/\r?\n/)) {
    if (await handle(line.trim(), true)) break;
  }
}

console.log("مع السلامة 👋");
