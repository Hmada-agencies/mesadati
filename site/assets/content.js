/**
 * كل نصوص الموقع بالتلات لغات — مصدر الحقيقة الوحيد.
 * لتعديل أي نص أو الرقم: عدّل هون بس. index.html بيقرا بالمفاتيح عبر data-i18n.
 *
 * محادثات الديمو نصوص **حقيقية** التقطناها من البوت (bot/chat.mjs) على
 * bot/clients/demo.json. ممنوع تعديلها لتصير أحلى — هي الإثبات.
 */

export const CONTACT = {
  phone: "+972539610399",
  waNumber: "972539610399",
  waText: {
    he: "היי, ראיתי את האתר — אשמח לייעוץ על המסעדה שלי.",
    ar: "مرحبا، شفت الموقع — بحب استشارة عن مطعمي.",
    en: "Hi, I saw your site — I'd like a consultation about my restaurant.",
  },
};

export const waLink = (lang) =>
  `https://wa.me/${CONTACT.waNumber}?text=${encodeURIComponent(CONTACT.waText[lang] || CONTACT.waText.he)}`;

/** محادثة عبرية حقيقية — البوت رد فيها فعلياً، بما فيها رفض اختراع سعر. */
const CHAT_HE = [
  { from: "user", t: "20:12", text: "היי, פתוחים עכשיו?" },
  { from: "bot", t: "20:12", text: "היי! כן, אנחנו פתוחים היום עד השעה 23:00." },
  { from: "user", t: "20:13", text: "יש מקום ל-4 מחר ב-20:00?" },
  { from: "bot", t: "20:13", text: "כן, יש מקום! על איזה שם לרשום את ההזמנה?" },
  { from: "user", t: "20:13", text: "משה" },
  { from: "bot", t: "20:14", text: "ההזמנה אושרה! שמורים לכם 4 מקומות על שם משה למחר, 13/08, בשעה 20:00." },
  { from: "user", t: "20:15", text: "כמה עולה הסטייק אנטריקוט?" },
  { from: "bot", t: "20:15", text: "אין לי מידע על סטייק אנטריקוט בתפריט שלנו, אני מעביר את הפנייה לצוות המסעדה שיחזור אליך בהקדם.", flag: "escalate" },
];

/** محادثة عربية حقيقية — نفس البوت، نفس الملف. */
const CHAT_AR = [
  { from: "user", t: "20:12", text: "مرحبا، بتوصلوا لبيت حنينا؟" },
  { from: "bot", t: "20:12", text: "مرحباً، نعم نوصل لبيت حنينا. رسوم التوصيل 25 شيكل ووقت التوصيل حوالي 50 دقيقة (الحد الأدنى للطلب 60 شيكل)." },
  { from: "user", t: "20:13", text: "في مكان لـ 3 اشخاص بكرا الساعة 8 المسا؟" },
  { from: "bot", t: "20:13", text: "أكيد، ممكن أعرف بأي اسم أسجل الحجز؟" },
  { from: "user", t: "20:14", text: "محمد" },
  { from: "bot", t: "20:14", text: "تم تأكيد حجزك باسم محمد لـ 3 أشخاص لتاريخ غد الخميس 13/08/2026 الساعة 20:00. أهلاً وسهلاً بكم!" },
];

/** محادثة إنجليزية حقيقية — نفس البوت، نفس الملف. الإنجليزي مدعوم بـ bot/prompts/system.md. */
const CHAT_EN = [
  { from: "user", t: "20:12", text: "Hi, are you open now?" },
  { from: "bot", t: "20:12", text: "Hi! Yes, we are open today until 23:00." },
  { from: "user", t: "20:13", text: "Do you have a table for 4 tomorrow at 8pm?" },
  { from: "bot", t: "20:13", text: "Yes, we have availability for 4 people tomorrow at 20:00. May I have your name to complete the reservation?" },
  { from: "user", t: "20:13", text: "John" },
  { from: "bot", t: "20:14", text: "Your table for 4 under the name John is confirmed for tomorrow, August 13th, at 20:00!" },
  { from: "user", t: "20:15", text: "How much is the ribeye steak?" },
  { from: "bot", t: "20:15", text: "I don't have information about a ribeye steak on our menu, so I am connecting you to our team to help you with that. Someone will get back to you shortly!", flag: "escalate" },
];

export const T = {
  he: {
    _dir: "rtl",
    _name: "עברית",
    meta: {
      title: "Mesadati — שיווק דיגיטלי למסעדות",
      description:
        "בוט וואטסאפ שעונה ללקוחות 24/7 ומקבל הזמנות, אתר למסעדה, מעקב לקוחות וסרטונים. ייעוץ ראשון בחינם.",
    },
    nav: { problem: "הבעיה", demo: "הדגמה", services: "שירותים", how: "איך זה עובד", faq: "שאלות", cta: "ייעוץ חינם" },
    hero: {
      eyebrow: "שיווק דיגיטלי למסעדות",
      h1a: "לא חסרים לך לקוחות.",
      h1b: "אתה מאבד את אלה שכבר כותבים לך.",
      sub: "הודעה שנשארת בלי מענה חצי שעה הולכת למסעדה הבאה ברשימה. אנחנו סוגרים את הפער: בוט שעונה 24/7, אתר, מעקב לקוחות וסרטונים.",
      cta1: "לייעוץ חינם בוואטסאפ",
      cta2: "לראות את הבוט עונה",
      note: "ייעוץ מלא, בלי עלות ובלי התחייבות.",
      badge: "3 הודעות שלא נענו",
      msgs: ["פתוחים עכשיו?", "יש מקום ל-4 מחר?", "יש אופציה טבעונית?"],
    },
    pain: {
      eyebrow: "מה קורה היום",
      title: "שלוש דליפות שקורות בכל יום",
      items: [
        { h: "הודעה שלא נענתה", p: "הלקוח שולח לשלוש מסעדות. מי שעונה ראשון מקבל את ההזמנה." },
        { h: "לקוח שהזמין פעם אחת", p: "הוא היה מרוצה. הוא פשוט לא נזכר בכם שוב.", p2: "אנחנו מגדילים את הסיכוי שהוא יחזור." },
        { h: "אין לאן להפנות", p: "בלי אתר, כל שאלה על תפריט או שעות חוזרת אליכם כהודעה." },
      ],
    },
    demo: {
      eyebrow: "הדגמה",
      title: "זה הבוט. תשפטו בעצמכם.",
      sub: "שיחה אמיתית מול הבוט, על מסעדה לדוגמה. שימו לב לשאלה האחרונה.",
      replay: "הפעל מחדש",
      caption:
        "הבוט לא המציא מחיר. שאלה שאין עליה תשובה בקובץ המסעדה עוברת לצוות — זה הכלל הראשון שלו, ובגללו הוא לא יביך אתכם מול לקוח.",
      chat: CHAT_HE,
      restName: "מסעדת הדגמה",
      avatar: "מ",
      escalateLabel: "הועבר לצוות המסעדה",
      a11yIntro: "תמליל השיחה:",
      userLabel: "לקוח",
      botLabel: "הבוט",
    },
    services: {
      eyebrow: "מה אנחנו עושים",
      title: "ארבעה חלקים. מערכת אחת.",
      items: [
        {
          h: "בוט וואטסאפ",
          p: "עונה ללקוחות תוך שניות, מסביב לשעון, ומקבל הזמנות מקום. עברית, ערבית ואנגלית באותה שיחה.",
          ticks: ["שעות, תפריט, משלוחים", "הזמנת מקום עם אישור", "מעביר אליכם מה שהוא לא יודע"],
        },
        {
          h: "אתר למסעדה",
          p: "כתובת אחת שעונה על כל מה שחוזר אליכם בהודעות.",
          ticks: ["תפריט, שעות ומיקום", "כפתור הזמנה ישיר לוואטסאפ", "נגיש לפי התקן הישראלי"],
        },
        {
          h: "מעקב לקוחות",
          p: "מי שהזמין פעם אחת נשמר במערכת. לא נעלם.",
          ticks: ["רשימת לקוחות מסודרת", "מי הזמין ומתי", "פנייה חוזרת רק באישור הלקוח"],
        },
        {
          h: "סרטונים למסעדה",
          p: "סרטונים אנכיים מוכנים לרשתות ולקמפיין ממומן.",
          ticks: ["כתוביות בעברית", "פורמט אנכי מלא", "מוכן להעלאה"],
        },
      ],
    },
    how: {
      eyebrow: "התהליך",
      title: "שלושה צעדים",
      steps: [
        { h: "שיחה של 20 דקות", p: "מספרים לנו על המסעדה ומה הכי חוזר בהודעות. בלי עלות." },
        { h: "אנחנו מקימים", p: "תפריט, שעות ואזורי משלוח נכנסים למערכת. מכם לא נדרש שום דבר טכני." },
        { h: "אתם עונים רק למי שכבר רוצה", p: "השאר קורה לבד, גם ב-23:40." },
      ],
    },
    offer: {
      eyebrow: "ההצעה",
      title: "3 המסעדות הראשונות — הבוט בחינם",
      p: "אנחנו בונים תיק עבודות. בתמורה לבוט בחינם נבקש אישור להשתמש בשם המסעדה כדוגמה, ומשפט המלצה קצר — רק אם תהיו מרוצים.",
      bullets: ["בלי התחייבות", "אפשר להפסיק בכל רגע", "הנתונים שלכם נשארים שלכם"],
      cta: "לתפוס מקום",
    },
    faq: {
      eyebrow: "לפני שתשאלו",
      title: "שאלות שחוזרות",
      items: [
        {
          q: "כמה זה עולה?",
          a: "הייעוץ חינם. הבוט חינם ל-3 המסעדות הראשונות. אחרי זה המחיר נקבע לפי מה שצריך — ונדבר על זה רק אחרי שתראו שזה עובד.",
        },
        {
          q: "כמה זמן זה לוקח?",
          a: "שיחה של 20 דקות, ואחריה כמה ימי הקמה. מכם צריך תפריט עם מחירים, שעות פתיחה ואזורי משלוח.",
        },
        {
          q: "מה קורה אם הבוט טועה?",
          a: "הוא לא ממציא. שאלה שאין עליה תשובה בקובץ המסעדה עוברת אליכם. שאלות על אלרגנים וכשרות עוברות אליכם תמיד, גם כשהתשובה נראית ברורה.",
        },
        {
          q: "זה מחליף עובד?",
          a: "לא. הוא עונה על מה שחוזר על עצמו, כדי שתענו רק על מה שבאמת דורש אתכם.",
        },
        {
          q: "אנחנו לא בירושלים.",
          a: "זה בסדר. ההקמה והליווי עובדים מרחוק.",
        },
      ],
    },
    contact: {
      eyebrow: "צעד אחרון",
      title: "בואו נדבר על המסעדה שלכם",
      sub: "נסתכל על מה שיש לכם היום ונגיד לכם מה כדאי לשנות — גם אם לא תעבדו איתנו.",
      wa: "לכתוב בוואטסאפ",
      tel: "להתקשר",
      hours: "זמינים בוואטסאפ 24 שעות ביממה",
    },
    footer: {
      disclaimer: "ההדגמות באתר מבוססות על מסעדה לדוגמה, לא על לקוח.",
      rights: "כל הזכויות שמורות",
      terms: "תנאי שימוש",
      privacy: "מדיניות פרטיות",
      accessibility: "הצהרת נגישות",
      langLabel: "שפה",
    },
    skip: "דלג לתוכן",
  },

  ar: {
    _dir: "rtl",
    _name: "العربية",
    meta: {
      title: "Mesadati — تسويق رقمي للمطاعم",
      description:
        "بوت واتساب بيرد على زباينك 24/7 وبياخد حجوزات، موقع للمطعم، متابعة زباين وفيديوهات. الاستشارة الأولى مجاناً.",
    },
    nav: { problem: "المشكلة", demo: "ديمو", services: "الخدمات", how: "كيف بيشتغل", faq: "أسئلة", cta: "استشارة مجانية" },
    hero: {
      eyebrow: "تسويق رقمي للمطاعم",
      h1a: "مش ناقصك زباين.",
      h1b: "انت بتخسر يلي أصلاً بيكتبولك.",
      sub: "الرسالة يلي بتضل بدون رد نص ساعة بتروح على المطعم اللي بعدك. احنا بنسدّ الفجوة: بوت بيرد 24/7، موقع، متابعة زباين، وفيديوهات.",
      cta1: "استشارة مجانية بالواتساب",
      cta2: "شوف البوت وهو بيرد",
      note: "استشارة كاملة، بدون تكلفة وبدون التزام.",
      badge: "3 رسائل ما انردت",
      msgs: ["فاتحين هلق؟", "في مكان لـ 4 بكرا؟", "في أكل نباتي؟"],
    },
    pain: {
      eyebrow: "شو بيصير اليوم",
      title: "تلات تسريبات بتصير كل يوم",
      items: [
        { h: "رسالة ما انردت", p: "الزبون بيبعت لتلات مطاعم. يلي بيرد أول بياخد الطلب." },
        { h: "زبون طلب مرة وحدة", p: "كان مبسوط. بس ما تذكّركم مرة تانية.", p2: "احنا بنرفعلك احتمالية عودة الزبون." },
        { h: "ما في وين تحوّلهم", p: "بدون موقع، كل سؤال عن المنيو أو الساعات بيرجعلك كرسالة." },
      ],
    },
    demo: {
      eyebrow: "ديمو",
      title: "هاد البوت. احكم بنفسك.",
      sub: "محادثة حقيقية مع البوت، على مطعم تجريبي.",
      replay: "شغّل من جديد",
      caption:
        "البوت ما اخترع ولا معلومة. أي سؤال ما إله جواب بملف المطعم بيحوّله للمطعم مباشرة — هاي قاعدته الأولى، وبسببها ما بيحرجك قدام زبون.",
      chat: CHAT_AR,
      restName: "مطعم الديمو",
      avatar: "م",
      escalateLabel: "انحوّل للمطعم مباشرة",
      a11yIntro: "نص المحادثة:",
      userLabel: "زبون",
      botLabel: "البوت",
    },
    services: {
      eyebrow: "شو بنعمل",
      title: "أربع أجزاء. نظام واحد.",
      items: [
        {
          h: "بوت واتساب",
          p: "بيرد على الزباين خلال ثواني، على مدار الساعة، وبياخد حجوزات. عربي وعبري وإنجليزي بنفس المحادثة.",
          ticks: ["ساعات، منيو، توصيل", "حجز طاولة مع تأكيد", "بيحوّلك للمطعم لما ما بيعرف"],
        },
        {
          h: "موقع للمطعم",
          p: "عنوان واحد بيجاوب على كل يلي بيرجعلك برسائل.",
          ticks: ["منيو، ساعات، موقع", "زر حجز مباشر للواتساب", "متوافق مع معايير الوصولية"],
        },
        {
          h: "متابعة الزباين",
          p: "يلي طلب مرة وحدة بينحفظ بالنظام. ما بيضيع.",
          ticks: ["قائمة زباين مرتبة", "مين طلب وإيمتى", "تواصل مجدداً بموافقة الزبون فقط"],
        },
        {
          h: "فيديوهات للمطعم",
          p: "فيديوهات عمودية جاهزة للنشر وللإعلانات المدفوعة.",
          ticks: ["كابشنات بالعبري", "فورمات عمودي كامل", "جاهز للرفع"],
        },
      ],
    },
    how: {
      eyebrow: "الطريقة",
      title: "تلات خطوات",
      steps: [
        { h: "مكالمة 20 دقيقة", p: "بتحكيلنا عن المطعم وشو أكثر إشي بيتكرر بالرسائل. بدون تكلفة." },
        { h: "احنا بنركّب", p: "المنيو والساعات ومناطق التوصيل بتدخل عالنظام. ما بدنا منك ولا إشي تقني." },
        { h: "بترد بس على يلي فعلاً بدّه", p: "الباقي بيصير لحاله، حتى الساعة 23:40." },
      ],
    },
    offer: {
      eyebrow: "العرض",
      title: "أول 3 مطاعم — البوت مجاناً",
      p: "احنا عم نبني ملف أعمال. مقابل البوت المجاني بنطلب إذن نستعمل اسم المطعم كمثال، وجملة توصية قصيرة — بس إذا كنت راضي.",
      bullets: ["بدون التزام", "بتقدر توقف بأي لحظة", "بياناتك بتضل إلك"],
      cta: "احجز مكانك",
    },
    faq: {
      eyebrow: "قبل ما تسأل",
      title: "أسئلة بتتكرر",
      items: [
        {
          q: "قديش بيكلّف؟",
          a: "الاستشارة مجانية. والبوت مجاني لأول 3 مطاعم. بعدها السعر بينحدد حسب اللي بتحتاجه — ومنحكي فيه بس بعد ما تشوف إنه بيشتغل.",
        },
        {
          q: "قديش بياخد وقت؟",
          a: "مكالمة 20 دقيقة، وبعدها كم يوم تركيب. منك بدنا المنيو بالأسعار وساعات العمل ومناطق التوصيل.",
        },
        {
          q: "شو بصير إذا البوت غلط؟",
          a: "هو ما بيخترع. أي سؤال ما إله جواب بملف المطعم بيحوّله للمطعم مباشرة. أسئلة الحساسية والكشير والحلال بتتحوّل للمطعم دائماً، حتى لو الجواب مبين واضح.",
        },
        {
          q: "بيستبدل موظف؟",
          a: "لأ. بيرد على يلي بيتكرر، عشان انت ترد بس على يلي فعلاً بدّه إياك.",
        },
        {
          q: "احنا مش بالقدس.",
          a: "ما في مشكلة. التركيب والمتابعة بيشتغلوا عن بُعد.",
        },
      ],
    },
    contact: {
      eyebrow: "آخر خطوة",
      title: "خلينا نحكي عن مطعمك",
      sub: "منشوف شو عندك اليوم ومنقلك شو بينفع تغيّر — حتى لو ما اشتغلت معنا.",
      wa: "احكي بالواتساب",
      tel: "اتصل",
      hours: "متاحين بالواتساب 24 ساعة",
    },
    footer: {
      disclaimer: "الديموهات بالموقع مبنية على مطعم تجريبي، مش على زبون.",
      rights: "كل الحقوق محفوظة",
      terms: "شروط الاستخدام",
      privacy: "سياسة الخصوصية",
      accessibility: "بيان الوصولية",
      langLabel: "اللغة",
    },
    skip: "تخطَّ إلى المحتوى",
  },

  en: {
    _dir: "ltr",
    _name: "English",
    meta: {
      title: "Mesadati — Digital marketing for restaurants",
      description:
        "A WhatsApp bot that answers your customers 24/7 and takes reservations, plus a website, customer tracking and video. First consultation free.",
    },
    nav: { problem: "The problem", demo: "Demo", services: "Services", how: "How it works", faq: "FAQ", cta: "Free consultation" },
    hero: {
      eyebrow: "Digital marketing for restaurants",
      h1a: "You're not short on customers.",
      h1b: "You're losing the ones already writing to you.",
      sub: "A message left unanswered for thirty minutes goes to the next restaurant on the list. We close that gap: a bot that answers 24/7, a website, customer tracking and video.",
      cta1: "Free consultation on WhatsApp",
      cta2: "Watch the bot answer",
      note: "A full consultation, no cost and no commitment.",
      badge: "3 messages unanswered",
      msgs: ["Are you open now?", "Table for 4 tomorrow?", "Any vegan options?"],
    },
    pain: {
      eyebrow: "What happens today",
      title: "Three leaks, every single day",
      items: [
        { h: "A message goes unanswered", p: "The customer messaged three restaurants. Whoever answers first gets the booking." },
        { h: "A one-time customer", p: "They were happy. They just never thought of you again.", p2: "We raise the odds they come back." },
        { h: "Nowhere to point them", p: "With no website, every question about the menu or hours comes back as a message." },
      ],
    },
    demo: {
      eyebrow: "Demo",
      title: "This is the bot. Judge for yourself.",
      sub: "A real conversation with the bot, for a sample restaurant. Watch the last question.",
      replay: "Replay",
      caption:
        "The bot invented nothing. Any question the restaurant's file doesn't answer goes to the team — that's its first rule, and it's why it won't embarrass you in front of a customer.",
      chat: CHAT_EN,
      restName: "Sample Restaurant",
      avatar: "S",
      escalateLabel: "Handed to the restaurant",
      a11yIntro: "Conversation transcript:",
      userLabel: "Customer",
      botLabel: "The bot",
    },
    services: {
      eyebrow: "What we do",
      title: "Four parts. One system.",
      items: [
        {
          h: "WhatsApp bot",
          p: "Answers customers in seconds, around the clock, and takes table reservations. Hebrew, Arabic and English in the same conversation.",
          ticks: ["Hours, menu, delivery", "Reservations with confirmation", "Hands you anything it doesn't know"],
        },
        {
          h: "Restaurant website",
          p: "One address that answers everything that keeps coming back to you as messages.",
          ticks: ["Menu, hours and location", "Reservation button straight to WhatsApp", "Accessible to the Israeli standard"],
        },
        {
          h: "Customer tracking",
          p: "Anyone who ordered once is kept on file. They don't disappear.",
          ticks: ["An organised customer list", "Who ordered and when", "Follow-up only with the customer's consent"],
        },
        {
          h: "Video for restaurants",
          p: "Vertical videos ready for social and for paid campaigns.",
          ticks: ["Hebrew captions", "Full vertical format", "Ready to upload"],
        },
      ],
    },
    how: {
      eyebrow: "The process",
      title: "Three steps",
      steps: [
        { h: "A 20-minute call", p: "Tell us about the restaurant and what people ask most. No cost." },
        { h: "We set it up", p: "Menu, hours and delivery areas go into the system. Nothing technical is asked of you." },
        { h: "You answer only those who already want to book", p: "The rest runs on its own, including at 23:40." },
      ],
    },
    offer: {
      eyebrow: "The offer",
      title: "First 3 restaurants — the bot is free",
      p: "We're building a portfolio. In exchange for the free bot we ask permission to use the restaurant's name as an example, and one short line of feedback — only if you're happy.",
      bullets: ["No commitment", "Stop at any time", "Your data stays yours"],
      cta: "Take a spot",
    },
    faq: {
      eyebrow: "Before you ask",
      title: "Questions that come up",
      items: [
        {
          q: "What does it cost?",
          a: "The consultation is free. The bot is free for the first 3 restaurants. After that the price depends on what you need — and we only discuss it once you've seen it work.",
        },
        {
          q: "How long does it take?",
          a: "A 20-minute call, then a few days to set up. From you we need the menu with prices, opening hours and delivery areas.",
        },
        {
          q: "What if the bot gets it wrong?",
          a: "It doesn't invent. Any question the restaurant's file doesn't answer is handed to you. Allergen, kosher and halal questions are always handed over, even when the answer looks obvious.",
        },
        {
          q: "Does it replace a member of staff?",
          a: "No. It answers what repeats, so you only answer what actually needs you.",
        },
        {
          q: "We're not in Jerusalem.",
          a: "That's fine. Setup and support work remotely.",
        },
      ],
    },
    contact: {
      eyebrow: "Last step",
      title: "Let's talk about your restaurant",
      sub: "We'll look at what you have today and tell you what's worth changing — even if you don't work with us.",
      wa: "Message on WhatsApp",
      tel: "Call",
      hours: "Available on WhatsApp 24 hours a day",
    },
    footer: {
      disclaimer: "Demonstrations on this site are based on a sample restaurant, not on a client.",
      rights: "All rights reserved",
      terms: "Terms of use",
      privacy: "Privacy policy",
      accessibility: "Accessibility statement",
      langLabel: "Language",
    },
    skip: "Skip to content",
  },
};
