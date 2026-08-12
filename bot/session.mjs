/**
 * ذاكرة المحادثة لكل رقم. بالذاكرة فقط + سجل نصي للمراجعة.
 * بتنتهي بعد 24 ساعة — نفس نافذة واتساب، وعشان ما تتضخم.
 */
import fs from "node:fs";
import { PATHS, ensureDir } from "./config.mjs";

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_TURNS = 24; // 12 تبادل — كافي لمحادثة مطعم وبيوقف تضخم التوكنز
const sessions = new Map();

export function getSession(from) {
  const s = sessions.get(from);
  if (s && Date.now() - s.updated < TTL_MS) return s;
  const fresh = { from, history: [], created: Date.now(), updated: Date.now(), escalated: false };
  sessions.set(from, fresh);
  return fresh;
}

export function push(session, role, parts) {
  session.history.push({ role, parts });
  if (session.history.length > MAX_TURNS) {
    session.history = session.history.slice(-MAX_TURNS);
    // ما بنبلش بدور "model" — Gemini بيرفض
    while (session.history.length && session.history[0].role !== "user") session.history.shift();
  }
  session.updated = Date.now();
}

export function reset(from) {
  sessions.delete(from);
}

export function log(from, direction, text) {
  ensureDir(PATHS.data);
  const line = `${new Date().toISOString()}\t${from}\t${direction}\t${String(text).replace(/\s+/g, " ").slice(0, 500)}\n`;
  fs.appendFileSync(PATHS.conversations, line, "utf8");
}

export const activeCount = () => sessions.size;
