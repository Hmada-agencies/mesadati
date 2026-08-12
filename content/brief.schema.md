# brief.json — العقد الموحّد بين كل الحلقات

كل بوست = مجلد `content/queue/<id>/` جواه `brief.json`. هاد الملف هو **المدخل والمخرج
المشترك** بين الـ agents والسكربتات. أي حلقة بتقرا منه وبتضيف عليه، وما بتكسر يلي قبلها.

```jsonc
{
  "id": "2026-08-10-bot-answers-2340",   // = اسم المجلد
  "date": "2026-08-10",
  "pillar": "proof",                      // proof | pain | value | bts
  "lang": "he",                           // he | ar  (لغة الفيديو)
  "topic": "הבוט עונה ב-23:40",

  "hook": "השעה 23:40. לקוח שואל \"פתוחים?\". אף אחד לא עונה.",

  "scenes": [
    {
      "n": 1,
      "duration": 2.5,                    // ثواني
      "caption": "השעה 23:40",            // النص يلي بينطبع على الشاشة
      "highlight": "23:40",               // كلمة/رقم بينتلوّن بـ #E3B463 (اختياري)
      "visual": "generated",              // generated | screen | static
      "image_prompt": "...",              // مطلوب لما visual=generated
      "animate": true,                    // ← كليب AI مدفوع. غيابه = حركة مجانية بـ ffmpeg
      "motion_prompt": "slow push in"     // مطلوب بس لما animate=true
    },
    {
      "n": 3,
      "duration": 14,
      "caption": "3 שניות. אוטומטי.",
      "visual": "screen",                 // ← بتحط الفيديو يدوي بـ raw/scene-3.mp4
      "source_note": "تسجيل شاشة واتساب: سؤال الزبون ورد البوت"
    }
  ],

  "caption_post": "...",                  // كابشن المنشور (نص طويل)
  "hashtags": ["#מסעדות", "#מסעדנים"],
  "cta": "כתוב לי \"בוט\" בדיאם — אשלח לך הדגמה על המסעדה שלך.",
  "music_mood": "upbeat minimal",

  "_status": {                            // بتتعبّى تلقائياً من السكربتات
    "images": false,
    "video": false,
    "captions": false,
    "final": false
  }
}
```

## قواعد إلزامية

1. **مجموع `duration` = 22-35 ثانية.** خارج المدى → `run_day` بيوقف ويطلب تعديل.
2. **`visual: "screen"` = فيديو حقيقي منك.** السكربت بيدوّر على `raw/scene-<n>.mp4`،
   وإذا مش موجود بيوقف بخطأ واضح. **الديمو الحقيقي ما بينولّد.**
3. **`caption` ما بينكتب جوّا الصورة المولّدة** — بينرسم كطبقة PNG منفصلة.
   عشان هيك `image_prompt` لازم يحتوي `no text, no letters`.
3ب. **`animate: true` لمشهد واحد بالبوست كحد أقصى** — المشهد البطل.
   باقي المشاهد المولّدة بتاخد حركة كاميرا مجانية (zoompan) بـ ffmpeg. بمشهد 3 ثواني
   الفرق البصري مش بينشاف، والفرق بالتكلفة **×5** ($0.125 مقابل $0).
4. **آخر مشهد دائماً الـ CTA** بنفس الصيغة الموحّدة من `strategy.md`.
5. `id` لازم يكون `YYYY-MM-DD-slug` بحروف إنجليزية صغيرة وشرطات — بينستعمل كاسم مجلد.

## المسارات داخل مجلد البوست

```
content/queue/<id>/
  brief.json
  raw/scene-3.mp4        ← تسجيلات الشاشة (منك، يدوي)
  images/scene-1.png     ← gen_images.mjs
  video/scene-1.mp4      ← img2video.mjs
  captions/scene-1.png   ← render_captions.mjs (شفاف، 1080×1920)
  tmp/scene-1.mp4        ← مشاهد موحّدة قبل الدمج
  final.mp4              ← make_reel.mjs  (1080×1920, 30fps, H.264)
```
