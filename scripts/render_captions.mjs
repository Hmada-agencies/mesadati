/**
 * رسم الكابشنات العبرية/العربية كطبقات PNG شفافة عبر Chrome (Puppeteer).
 * الاستعمال: node scripts/render_captions.mjs <post-id>
 *
 * ليش Chrome ومش ffmpeg drawtext: فلتر drawtext بيكسّر اتجاه النص العبري والعربي (RTL).
 * Chrome بيتعامل مع الـ bidi صح 100% وبيعطينا تحكم كامل بالخط والظل والتمييز.
 */
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer";
import { VIDEO, BRAND, PATHS, postDir, readBrief, setStatus, ensureDir } from "./config.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function captionMarkup(caption, highlight) {
  let html = esc(caption);
  if (highlight) {
    const h = esc(highlight);
    const i = html.indexOf(h);
    if (i >= 0) html = html.slice(0, i) + `<em>${h}</em>` + html.slice(i + h.length);
  }
  return html;
}

const fontSizeFor = (text) => {
  const n = [...String(text)].length;
  if (n <= 12) return 112;
  if (n <= 24) return 92;
  if (n <= 40) return 74;
  if (n <= 60) return 62;
  return 52;
};

/** يضيف @font-face بس لو ملفات الخط موجودة فعلاً — وإلا Segoe UI (موجود بكل ويندوز). */
function fontFaceCss() {
  if (!fs.existsSync(PATHS.fonts)) return "";
  const files = fs.readdirSync(PATHS.fonts).filter((f) => /\.(ttf|otf|woff2?)$/i.test(f));
  return files
    .map((f) => {
      const url = "file:///" + path.join(PATHS.fonts, f).replace(/\\/g, "/");
      const weight = /black|heavy/i.test(f) ? 900 : /bold/i.test(f) ? 700 : 400;
      return `@font-face{font-family:'BrandHe';src:url('${url}');font-weight:${weight};font-display:block;}`;
    })
    .join("\n");
}

function pageHtml(scene, lang) {
  const rtl = lang === "he" || lang === "ar";
  const size = fontSizeFor(scene.caption || "");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaceCss()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${VIDEO.width}px;height:${VIDEO.height}px;background:transparent;overflow:hidden}
.stage{position:relative;width:100%;height:100%;display:flex;align-items:flex-end;justify-content:center;
  padding:0 72px 360px}
.box{max-width:936px;padding:34px 46px;border-radius:28px;
  background:rgba(27,23,18,.86);
  box-shadow:0 18px 60px rgba(0,0,0,.45);
  border-bottom:6px solid ${BRAND.brass};}
.txt{font-family:'BrandHe','Rubik','Assistant','Segoe UI',Arial,sans-serif;
  font-weight:800;font-size:${size}px;line-height:1.16;color:${BRAND.cream};
  text-align:center;direction:${rtl ? "rtl" : "ltr"};letter-spacing:-.5px;
  text-shadow:0 3px 14px rgba(0,0,0,.55);}
.txt em{font-style:normal;color:${BRAND.brassBright}}
</style></head><body>
<div class="stage"><div class="box"><div class="txt">${captionMarkup(scene.caption, scene.highlight)}</div></div></div>
</body></html>`;
}

/**
 * بيحوّل اللوجو لنسخة 192px شفافة للواترمارك.
 * بيشتغل مع PNG أو SVG — بينحمّل كـ data URI عشان يمرق من قيود file:// بالمتصفح.
 */
async function rasterizeLogo(browser) {
  if (fs.existsSync(PATHS.logoPng) || !fs.existsSync(PATHS.logoDark)) return;

  const ext = path.extname(PATHS.logoDark).toLowerCase();
  const mime = ext === ".svg" ? "image/svg+xml" : ext === ".jpg" ? "image/jpeg" : "image/png";
  const dataUri = `data:${mime};base64,${fs.readFileSync(PATHS.logoDark).toString("base64")}`;

  const page = await browser.newPage();
  await page.setViewport({ width: 192, height: 192, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">
     <img src="${dataUri}" style="width:192px;height:192px;object-fit:contain;display:block">
     </body></html>`,
    { waitUntil: "load" }
  );
  await page.evaluate(() => {
    const img = document.querySelector("img");
    return img.complete ? true : new Promise((r) => (img.onload = () => r(true)));
  });
  await page.screenshot({ path: PATHS.logoPng, omitBackground: true });
  await page.close();
  console.log(`  ✓ اللوجو → ${path.relative(PATHS.root, PATHS.logoPng)}`);
}

export async function renderCaptions(id) {
  const brief = readBrief(id);
  const outDir = ensureDir(path.join(postDir(id), "captions"));
  const browser = await puppeteer.launch({ headless: true, args: ["--font-render-hinting=none"] });

  try {
    await rasterizeLogo(browser);
    const page = await browser.newPage();
    await page.setViewport({ width: VIDEO.width, height: VIDEO.height, deviceScaleFactor: 1 });

    for (const scene of brief.scenes || []) {
      const out = path.join(outDir, `scene-${scene.n}.png`);
      if (!scene.caption) {
        if (fs.existsSync(out)) fs.unlinkSync(out);
        console.log(`  ↷ مشهد ${scene.n}: بدون كابشن`);
        continue;
      }
      await page.setContent(pageHtml(scene, brief.lang || "he"), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: out, omitBackground: true });
      console.log(`  ✓ مشهد ${scene.n} → ${path.relative(PATHS.root, out)}`);
    }
  } finally {
    await browser.close();
  }

  setStatus(id, "captions", true);
}

if (process.argv[1]?.endsWith("render_captions.mjs")) {
  const id = process.argv[2];
  if (!id) { console.error("الاستعمال: node scripts/render_captions.mjs <post-id>"); process.exit(1); }
  renderCaptions(id).catch((e) => { console.error("✗ " + e.message); process.exit(1); });
}
