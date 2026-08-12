/**
 * إعادة تشغيل محادثة البوت — العنصر المميّز بالصفحة.
 *
 * النص **حقيقي**: التقط من bot/chat.mjs على bot/clients/demo.json.
 * ما بينكتب هون ولا بينحسّن — هو الإثبات. التعديل بس بـ content.js.
 *
 * مع prefers-reduced-motion بتنعرض المحادثة كاملة فوراً بدون أنيميشن.
 */

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let run = 0; // بيلغي أي تشغيل سابق لما المستخدم يبدّل اللغة أو يعيد التشغيل

function bubble(m, t) {
  const el = document.createElement("div");
  el.className = "bubble bubble--" + (m.from === "bot" ? "bot" : "user");

  const text = document.createElement("span");
  text.textContent = m.text;
  el.append(text);

  const time = document.createElement("span");
  time.className = "bubble__t";
  time.textContent = m.t;
  el.append(time);

  if (m.flag === "escalate") {
    const flag = document.createElement("span");
    flag.className = "bubble__flag";
    flag.textContent = "↗ " + t.demo.escalateLabel;
    el.append(document.createElement("br"), flag);
  }
  return el;
}

function typing() {
  const el = document.createElement("div");
  el.className = "typing";
  el.append(...[0, 1, 2].map(() => document.createElement("span")));
  return el;
}

/** تمليل نصي كامل لقارئ الشاشة — ما بيعتمد على الأنيميشن إطلاقاً. */
function transcript(t) {
  const box = document.getElementById("chat-transcript");
  if (!box) return;
  box.innerHTML = "";
  const h = document.createElement("p");
  h.textContent = t.demo.a11yIntro;
  box.append(h);
  const list = document.createElement("dl");
  for (const m of t.demo.chat) {
    const dt = document.createElement("dt");
    dt.textContent = m.from === "bot" ? t.demo.botLabel : t.demo.userLabel;
    const dd = document.createElement("dd");
    dd.textContent = `${m.t} · ${m.text}`;
    list.append(dt, dd);
  }
  box.append(list);
}

export async function mountChat(t) {
  const body = document.getElementById("chat-body");
  if (!body) return;

  const me = ++run;
  body.innerHTML = "";
  transcript(t);

  // القارئ الآلي بياخد التمليل، والأنيميشن بصري بحت
  body.setAttribute("aria-hidden", "true");

  if (reduced()) {
    for (const m of t.demo.chat) body.append(bubble(m, t));
    return;
  }

  // ما نبلّش قبل ما القسم يوصل الشاشة — وإلا المحادثة بتخلص قبل ما يشوفها
  await inView(body);
  if (me !== run) return;

  await wait(250);
  for (const m of t.demo.chat) {
    if (me !== run) return;

    if (m.from === "bot") {
      const dots = typing();
      body.append(dots);
      await wait(560);
      if (me !== run) return;
      dots.remove();
    }

    body.append(bubble(m, t));
    await wait(m.from === "bot" ? 520 : 340);
  }
}

/** بيرجّع وعد بينحل أول ما العنصر يبين بالشاشة (أو فوراً لو أصلاً باين). */
function inView(el) {
  return new Promise((resolve) => {
    if (!("IntersectionObserver" in window)) return resolve();
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          resolve();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
  });
}
