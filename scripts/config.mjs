import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Node >= 20.6 يقرا .env بدون مكتبة خارجية
const envPath = path.join(ROOT, ".env");
if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // نسخة Node قديمة — قراءة يدوية بسيطة
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

export const PATHS = {
  root: ROOT,
  brand: path.join(ROOT, "brand"),
  fonts: path.join(ROOT, "brand", "fonts"),
  music: path.join(ROOT, "brand", "music"),
  content: path.join(ROOT, "content"),
  queue: path.join(ROOT, "content", "queue"),
  costLog: path.join(ROOT, "cost_log.csv"),
  tracker: path.join(ROOT, "tracker.csv"),
  // اللوجو الأساسي — PNG شفاف 512. النسخة 192 بتتولد منه تلقائياً للواترمارك.
  logoDark: path.join(ROOT, "brand", "mesadati-logo-512.png"),
  logoPng: path.join(ROOT, "brand", "logo-192.png"),
};

export const VIDEO = { width: 1080, height: 1920, fps: 30 };

export const MODELS = {
  image: process.env.IMAGE_MODEL || "gemini-2.5-flash-image",
  imagePro: "gemini-3-pro-image-preview",
  video: process.env.VIDEO_MODEL || "bytedance/seedance-2.0/image-to-video",
};

// أسعار معلنة (آب 2026). حدّثها لو تغيرت — كل الحسابات بتتبعها من هون.
export const PRICING = {
  image: {
    "gemini-2.5-flash-image": 0.039,
    "gemini-3-pro-image-preview": 0.134,
  },
  videoPerSecond: 0.025,
};

/** كل كليب مولّد بيتولد بهاد الطول، وffmpeg بيقصّه لمدة المشهد. تكلفة ثابتة ومتوقعة. */
export const CLIP_SECONDS = Number(process.env.CLIP_SECONDS || 5);
export const MONTHLY_CAP_USD = Number(process.env.MONTHLY_CAP_USD || 20);

/**
 * كليبات AI المدفوعة (Seedance/fal). مطفية افتراضياً: كل المشاهد بتاخد حركة كاميرا
 * مجانية بـ ffmpeg. شغّلها (VIDEO_ENABLED=true بملف .env) لما يصير في دخل من الأجنسي.
 */
export const VIDEO_ENABLED = String(process.env.VIDEO_ENABLED ?? "false").toLowerCase() === "true";

export const BRAND = {
  ink: "#1B1712",
  brass: "#C08A34",
  brassBright: "#E3B463",
  cream: "#F6EFE2",
};

export const postDir = (id) => path.join(PATHS.queue, id);
export const briefPath = (id) => path.join(postDir(id), "brief.json");

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

export function readBrief(id) {
  const p = briefPath(id);
  if (!fs.existsSync(p)) throw new Error(`ما لقيت brief.json للبوست "${id}" — المسار: ${p}`);
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function writeBrief(id, brief) {
  fs.writeFileSync(briefPath(id), JSON.stringify(brief, null, 2) + "\n", "utf8");
}

export function setStatus(id, key, value) {
  const brief = readBrief(id);
  brief._status = { ...(brief._status || {}), [key]: value };
  writeBrief(id, brief);
}

/** المشاهد يلي لازم تتولد صورها. */
export const generatedScenes = (brief) =>
  (brief.scenes || []).filter((s) => s.visual === "generated");

/**
 * المشاهد يلي بتستاهل كليب فيديو مدفوع.
 * الباقي بياخد حركة كاميرا مجانية (zoompan) بـ ffmpeg — بمشهد 3 ثواني الفرق مش بينشاف،
 * والفرق بالتكلفة ×5. حط "animate": true بس للمشهد البطل.
 */
export const animatedScenes = (brief) =>
  generatedScenes(brief).filter((s) => s.animate === true);

export function totalDuration(brief) {
  return (brief.scenes || []).reduce((a, s) => a + Number(s.duration || 0), 0);
}

export function requireEnv(name, hint) {
  const v = process.env[name];
  if (!v) throw new Error(`المتغير ${name} فاضي بملف .env — ${hint}`);
  return v;
}
