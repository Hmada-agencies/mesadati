/**
 * توليد صور الخلفية بـ Nano Banana (Gemini).
 * الاستعمال: node scripts/gen_images.mjs <post-id>
 *
 * قاعدة: الصور خلفيات بس. النص العبري بينرسم بـ render_captions.mjs كطبقة منفصلة،
 * لأن نماذج الصور بتكسّر الحروف العبرية.
 */
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import {
  MODELS, PRICING, PATHS, postDir, readBrief, setStatus,
  ensureDir, generatedScenes, requireEnv,
} from "./config.mjs";
import { assertBudget, logCost } from "./cost.mjs";

const ASPECT = "9:16";

/** بيحوّل أخطاء جوجل الطويلة لرسالة مفهومة، وبيقول إذا الإعادة بتفيد ولا لأ. */
function explain(err) {
  const raw = String(err?.message || err);

  if (/limit:\s*0/.test(raw) && /free_tier/.test(raw)) {
    return {
      fatal: true,
      msg:
        "حسابك بجوجل على الطبقة المجانية، وهي بتعطي صفر صور (limit: 0).\n" +
        "    الحل: فعّل الفوترة على المشروع —\n" +
        "      1. افتح https://aistudio.google.com/apikey\n" +
        "      2. جنب مفتاحك اضغط على اسم المشروع → Set up Billing\n" +
        "      3. ضيف بطاقة (بتدفع بس على يلي بتستهلكه — ~$0.04 للصورة)\n" +
        "    بعدها شغّل: node scripts/check_keys.mjs",
    };
  }
  if (/RESOURCE_EXHAUSTED|429/.test(raw)) {
    const wait = raw.match(/retry in ([\d.]+)s/i)?.[1];
    return { fatal: false, msg: `تجاوزت حد الطلبات مؤقتاً${wait ? ` — بيرجع بعد ${Math.ceil(+wait)} ثانية` : ""}` };
  }
  if (/API key not valid|API_KEY_INVALID|401|PERMISSION_DENIED/.test(raw)) {
    return { fatal: true, msg: "مفتاح GEMINI_API_KEY مرفوض — تأكد منه بملف .env" };
  }
  if (/SAFETY|blocked|PROHIBITED/i.test(raw)) {
    return { fatal: true, msg: "البرومبت انرفض لأسباب محتوى — عدّل الوصف بالـ brief.json" };
  }
  return { fatal: false, msg: raw.slice(0, 300) };
}

async function generateOne(ai, prompt) {
  const req = { model: MODELS.image, contents: prompt };

  // نجرب مع تحديد الأبعاد؛ لو نسخة الـ SDK ما بتدعمها نرجع بدونها
  let res;
  try {
    res = await ai.models.generateContent({ ...req, config: { imageConfig: { aspectRatio: ASPECT } } });
  } catch (err) {
    if (!/aspectRatio|imageConfig|Unknown name|INVALID_ARGUMENT/i.test(String(err))) throw err;
    console.warn("   ⚠ الـ SDK ما قبل imageConfig — رجعت بدونها (الأبعاد محددة بالبرومبت).");
    res = await ai.models.generateContent(req);
  }

  const parts = res?.candidates?.[0]?.content?.parts || [];
  const img = parts.find((p) => p.inlineData?.data);
  if (!img) {
    const text = parts.map((p) => p.text).filter(Boolean).join(" ").slice(0, 200);
    throw new Error(`ما رجعت صورة. رد النموذج: ${text || "(فاضي)"}`);
  }
  return Buffer.from(img.inlineData.data, "base64");
}

export async function genImages(id) {
  const apiKey = requireEnv("GEMINI_API_KEY", "جيبه من https://aistudio.google.com/apikey");
  const brief = readBrief(id);
  const scenes = generatedScenes(brief);

  if (scenes.length === 0) {
    console.log("• ما في مشاهد مولّدة — تخطيت توليد الصور.");
    setStatus(id, "images", true);
    return;
  }

  const unit = PRICING.image[MODELS.image] ?? 0.039;
  const estimate = scenes.length * unit;
  const { remaining } = assertBudget(estimate, `توليد ${scenes.length} صورة`);
  console.log(`• ${scenes.length} صورة × $${unit} = ~$${estimate.toFixed(3)} (متبقي بالسقف: $${remaining.toFixed(2)})`);

  const outDir = ensureDir(path.join(postDir(id), "images"));
  const ai = new GoogleGenAI({ apiKey });

  for (const scene of scenes) {
    const out = path.join(outDir, `scene-${scene.n}.png`);
    if (fs.existsSync(out)) {
      console.log(`  ↷ مشهد ${scene.n}: الصورة موجودة، تخطيت (احذفها لو بدك تعيد التوليد)`);
      continue;
    }
    if (!scene.image_prompt) throw new Error(`مشهد ${scene.n} ما إله image_prompt — شغّل image-prompt-agent أول.`);

    let buf, lastMsg;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        buf = await generateOne(ai, scene.image_prompt);
        break;
      } catch (err) {
        const { fatal, msg } = explain(err);
        lastMsg = msg;
        // خطأ نهائي (فوترة، مفتاح، محتوى) — الإعادة ما بتفيد، بنوقف فوراً
        if (fatal) throw new Error(`مشهد ${scene.n}: ${msg}`);
        console.warn(`  ⚠ مشهد ${scene.n} محاولة ${attempt}/3: ${msg}`);
        if (attempt < 3) await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
    if (!buf) throw new Error(`فشل توليد صورة المشهد ${scene.n} بعد 3 محاولات: ${lastMsg}`);

    fs.writeFileSync(out, buf);
    logCost(id, `image:${MODELS.image}`, 1, unit);
    console.log(`  ✓ مشهد ${scene.n} → ${path.relative(PATHS.root, out)}`);
  }

  setStatus(id, "images", true);
}

if (process.argv[1]?.endsWith("gen_images.mjs")) {
  const id = process.argv[2];
  if (!id) { console.error("الاستعمال: node scripts/gen_images.mjs <post-id>"); process.exit(1); }
  genImages(id).catch((e) => { console.error("✗ " + e.message); process.exit(1); });
}
