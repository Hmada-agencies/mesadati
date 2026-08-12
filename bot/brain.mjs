/** عقل البوت: Gemini + function calling، مربوط ببيانات المطعم وقواعده الصارمة. */
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI, Type } from "@google/genai";
import { PATHS, BRAIN_MODEL, TZ, localNow, requireEnv } from "./config.mjs";
import { push } from "./session.mjs";
import * as reservations from "./reservations.mjs";
import { sendText } from "./whatsapp.mjs";

let ai;
const client = () => (ai ??= new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY", "من https://aistudio.google.com/apikey") }));

const SYSTEM_RULES = fs.readFileSync(path.join(PATHS.prompts, "system.md"), "utf8");

const tools = [
  {
    functionDeclarations: [
      {
        name: "create_reservation",
        description:
          "Book a table. Only call when name, people, date and time are all known. " +
          "Date must be YYYY-MM-DD and time HH:MM, resolved from CURRENT_DATETIME.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Customer name as they gave it" },
            people: { type: Type.INTEGER, description: "Number of diners" },
            date: { type: Type.STRING, description: "YYYY-MM-DD" },
            time: { type: Type.STRING, description: "HH:MM, 24-hour" },
            phone: { type: Type.STRING, description: "Phone if the customer gave a different one" },
            notes: { type: Type.STRING, description: "Special requests, e.g. birthday, high chair" },
          },
          required: ["name", "people", "date", "time"],
        },
      },
      {
        name: "escalate_to_human",
        description:
          "Hand the conversation to the restaurant team. Call whenever the answer is not " +
          "in RESTAURANT_DATA, for any allergen/kosher/halal question, complaints, refunds, " +
          "large groups, or when the customer asks for a person.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            reason: { type: Type.STRING, description: "Short reason, in Hebrew" },
            summary: { type: Type.STRING, description: "One-line summary of what the customer needs, in Hebrew" },
          },
          required: ["reason"],
        },
      },
    ],
  },
];

function systemInstruction(restaurant) {
  const now = localNow();
  const data = { ...restaurant };
  delete data._placeholder;
  delete data._note;
  return [
    SYSTEM_RULES,
    `\n# CURRENT_DATETIME\nDate: ${now.date} (${now.weekday})  Time: ${now.time}  Timezone: ${TZ}`,
    `\n# RESTAURANT_DATA\n\`\`\`json\n${JSON.stringify(data, null, 1)}\n\`\`\``,
  ].join("\n");
}

async function runTool(name, args, ctx) {
  const { restaurant, from } = ctx;

  if (name === "create_reservation") {
    const check = reservations.validate(restaurant, args);
    if (!check.ok) return { success: false, error: check.error };
    reservations.save(restaurant, from, args);
    const notified = await reservations.notifyOwner(restaurant, { ...args, phone: args.phone || from });
    ctx.reserved = true;
    return {
      success: true,
      confirmed: { name: args.name, people: args.people, date: args.date, time: args.time },
      owner_notified: notified.sent,
    };
  }

  if (name === "escalate_to_human") {
    ctx.escalated = true;
    const to = (restaurant.escalation_phone || restaurant.reservations?.notify_phone || "").replace(/[^\d]/g, "");
    if (to) {
      const msg = `🔔 לקוח צריך אותך\nמספר: ${from}\nסיבה: ${args.reason}${args.summary ? `\n${args.summary}` : ""}`;
      try { await sendText(to, msg); } catch (e) { console.warn("  ⚠ ما وصل إشعار التحويل:", e.message); }
    } else {
      console.warn("  ⚠ ما في escalation_phone بملف المطعم — التحويل انسجل بس ما انبلغ حدا.");
    }
    return { success: true, acknowledged: true };
  }

  return { success: false, error: `أداة غير معروفة: ${name}` };
}

/**
 * بيولّد رد على رسالة زبون.
 * بيرجع { text, escalated, reserved, toolCalls }
 */
export async function reply(session, restaurant, userText) {
  push(session, "user", [{ text: userText }]);

  const ctx = { restaurant, from: session.from, escalated: false, reserved: false };
  const toolCalls = [];
  let text = "";

  // حلقة الأدوات: نموذج → أداة → نموذج. 3 دورات كحد أقصى (كافية لحجز كامل)
  for (let round = 0; round < 3; round++) {
    const res = await client().models.generateContent({
      model: BRAIN_MODEL,
      contents: session.history,
      config: { systemInstruction: systemInstruction(restaurant), tools, temperature: 0.3 },
    });

    const parts = res?.candidates?.[0]?.content?.parts || [];
    const calls = parts.filter((p) => p.functionCall).map((p) => p.functionCall);
    text = parts.filter((p) => p.text).map((p) => p.text).join("").trim();

    if (!calls.length) {
      if (text) push(session, "model", [{ text }]);
      break;
    }

    push(session, "model", parts);
    const responses = [];
    for (const call of calls) {
      const args = call.args || {};
      toolCalls.push({ name: call.name, args });
      console.log(`  ⚙ ${call.name}(${JSON.stringify(args)})`);
      const result = await runTool(call.name, args, ctx);
      responses.push({ functionResponse: { name: call.name, response: result } });
    }
    push(session, "user", responses);
  }

  if (!text) text = "סליחה, לא הצלחתי לענות כרגע. מישהו מהמסעדה יחזור אליך.";
  session.escalated = session.escalated || ctx.escalated;
  return { text, escalated: ctx.escalated, reserved: ctx.reserved, toolCalls };
}
