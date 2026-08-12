/**
 * تبديل اللغة + بناء روابط الواتساب + تشغيل الديمو.
 * كل النصوص من content.js — هاد الملف بيوزّعها بس.
 */
import { T, CONTACT, waLink } from "./content.js";
import { mountChat } from "./demo.js";

const LANGS = ["he", "ar", "en"];
const STORE = "mesadati.lang";

/** بيجيب قيمة من كائن بمسار "a.b.0.c" — بيرجع undefined لو المسار غلط. */
const dig = (obj, path) =>
  path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

/**
 * الافتراضي **عبري دائماً** — 80% من السوق (content/strategy.md §5)، وكثير من أصحاب
 * المطاعم الإسرائيليين متصفحهم مضبوط إنجليزي. الاعتماد على navigator.language كان
 * بيعرض الموقع بالإنجليزي لجمهورنا الأساسي.
 * الاستثناء الوحيد: متصفح بالعربي → عربي.
 */
function pickLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (LANGS.includes(q)) return q;
  const saved = localStorage.getItem(STORE);
  if (LANGS.includes(saved)) return saved;
  return (navigator.language || "").slice(0, 2) === "ar" ? "ar" : "he";
}

function apply(lang) {
  const t = T[lang];
  if (!t) return;

  document.documentElement.lang = lang;
  document.documentElement.dir = t._dir;

  // النصوص العادية
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const v = dig(t, el.dataset.i18n);
    if (typeof v === "string") el.textContent = v;
  }

  // السمات: data-i18n-attr="content:meta.description" (مفصولة بفاصلة لأكثر من وحدة)
  for (const el of document.querySelectorAll("[data-i18n-attr]")) {
    for (const pair of el.dataset.i18nAttr.split(",")) {
      const [attr, path] = pair.split(":").map((s) => s.trim());
      const v = dig(t, path);
      if (typeof v === "string") el.setAttribute(attr, v);
    }
  }

  // روابط الواتساب — الرسالة الجاهزة بتتغير مع اللغة
  const href = waLink(lang);
  for (const a of document.querySelectorAll("[data-wa]")) {
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
  }

  // روابط الهاتف
  for (const a of document.querySelectorAll('a[href^="tel:"]')) {
    a.href = "tel:" + CONTACT.phone;
  }

  // أزرار اللغة
  for (const b of document.querySelectorAll(".lang button")) {
    b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  }

  document.title = t.meta.title;

  // الديمو بينعاد بناؤه بلغة الصفحة (لو القسم موجود)
  if (document.getElementById("chat-body")) mountChat(t);
}

function init() {
  const lang = pickLang();
  apply(lang);

  for (const b of document.querySelectorAll(".lang button")) {
    b.addEventListener("click", () => {
      localStorage.setItem(STORE, b.dataset.lang);
      apply(b.dataset.lang);
    });
  }

  const replay = document.getElementById("replay");
  if (replay) {
    replay.addEventListener("click", () => mountChat(T[document.documentElement.lang] || T.he));
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
