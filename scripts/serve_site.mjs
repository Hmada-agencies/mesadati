/**
 * سيرفر محلي لمعاينة الموقع:  npm run site
 *
 * ضروري لأن الموقع بيستعمل ES modules — فتحه بـ file:// بيفشل بسبب CORS.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { PATHS } from "./config.mjs";

const ROOT = path.join(PATHS.root, "site");
const PORT = Number(process.env.SITE_PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

http
  .createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    let file = path.join(ROOT, url === "/" ? "index.html" : url);

    // منع الخروج برّا مجلد site
    if (!file.startsWith(ROOT)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(ROOT, "index.html");
    }

    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => {
    console.log(`\n🌐 الموقع شغال:  http://localhost:${PORT}`);
    console.log(`   عبري:     http://localhost:${PORT}/`);
    console.log(`   عربي:     http://localhost:${PORT}/?lang=ar`);
    console.log(`   إنجليزي:  http://localhost:${PORT}/?lang=en`);
    console.log(`\n   Ctrl+C للإيقاف\n`);
  });
