import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BOT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(BOT_DIR, "..");

// تحميل .env (نفس أسلوب سكربتات المحتوى)
const envPath = path.join(ROOT, ".env");
if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

export const PATHS = {
  bot: BOT_DIR,
  clients: path.join(BOT_DIR, "clients"),
  prompts: path.join(BOT_DIR, "prompts"),
  data: path.join(BOT_DIR, "data"),
  reservations: path.join(BOT_DIR, "data", "reservations.csv"),
  conversations: path.join(BOT_DIR, "data", "conversations.log"),
};

export const PORT = Number(process.env.PORT || 3000);
export const TZ = process.env.RESTAURANT_TZ || "Asia/Jerusalem";
/**
 * مثبّت على نسخة محددة عن قصد — مش alias زي gemini-flash-latest.
 * سلوك البوت ما بيتغير فجأة عند زبون بدون ما تعرف.
 */
export const BRAIN_MODEL = process.env.BRAIN_MODEL || "gemini-3.6-flash";

export const WA = {
  version: process.env.WHATSAPP_API_VERSION || "v23.0",
  token: process.env.WHATSAPP_TOKEN || "",
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
  verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "",
  /** قالب معتمد لإشعار الحجز. بدونه الإشعار بينبعت كنص عادي (بيشتغل بنافذة 24 ساعة بس). */
  reservationTemplate: process.env.WHATSAPP_TEMPLATE_RESERVATION || "",
};

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

/** بيحمّل ملف المطعم. هاد الملف الوحيد يلي بيتغير بين مطعم ومطعم. */
export function loadClient(slug = process.env.RESTAURANT_SLUG || "demo") {
  const p = path.join(PATHS.clients, `${slug}.json`);
  if (!fs.existsSync(p)) {
    const available = fs.existsSync(PATHS.clients)
      ? fs.readdirSync(PATHS.clients).filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", ""))
      : [];
    throw new Error(
      `ما لقيت ملف المطعم "${slug}" (${p}).` +
        (available.length ? `\nالمتاح: ${available.join(", ")}` : "")
    );
  }
  const client = JSON.parse(fs.readFileSync(p, "utf8"));
  client._slug = slug;
  return client;
}

/** الوقت المحلي للمطعم — بينحقن بتعليمات النظام عشان "بكرا" و"اليوم" يكونوا صح. */
export function localNow(tz = TZ) {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "long", hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
    weekday: parts.weekday,
    iso: now.toISOString(),
  };
}

export function requireEnv(name, hint) {
  const v = process.env[name];
  if (!v) throw new Error(`المتغير ${name} فاضي بملف .env — ${hint}`);
  return v;
}
