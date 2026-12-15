// Прокси между Telegram Mini App и Claude API.
// Ключ Anthropic хранится только здесь (секрет ANTHROPIC_API_KEY), в браузер он не попадает.
// Каждый запрос проверяется подписью Telegram (initData + секрет BOT_TOKEN)
// и списком разрешённых пользователей ALLOWED_USER_IDS.
// Версия одним файлом для вставки в редактор Cloudflare в браузере (без npm).
// Обращается к Claude API напрямую через fetch.

const SCHEMAS = {
  quiz: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            q: { type: "string" },
            options: { type: "array", items: { type: "string" } },
            explain: { type: "string" },
          },
          required: ["q", "options", "explain"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
  grade_write: {
    type: "object",
    properties: {
      score: { type: "integer" },
      level: { type: "string", enum: ["A1", "A2", "B1"] },
      corrected: { type: "string" },
      errors: {
        type: "array",
        items: {
          type: "object",
          properties: { wrong: { type: "string" }, right: { type: "string" }, why: { type: "string" } },
          required: ["wrong", "right", "why"],
          additionalProperties: false,
        },
      },
      good: { type: "string" },
      tip: { type: "string" },
    },
    required: ["score", "level", "corrected", "errors", "good", "tip"],
    additionalProperties: false,
  },
  dialog_turn: {
    type: "object",
    properties: { reply: { type: "string" }, ru: { type: "string" }, hint: { type: "string" } },
    required: ["reply", "ru", "hint"],
    additionalProperties: false,
  },
  grade_dialog: {
    type: "object",
    properties: {
      score: { type: "integer" },
      notes: {
        type: "array",
        items: {
          type: "object",
          properties: { you: { type: "string" }, better: { type: "string" }, why: { type: "string" } },
          required: ["you", "better", "why"],
          additionalProperties: false,
        },
      },
      good: { type: "string" },
      tip: { type: "string" },
    },
    required: ["score", "notes", "good", "tip"],
    additionalProperties: false,
  },
};

const SYSTEM =
  "Ты помощник в приложении для изучения новогреческого языка русскоязычным учеником (цель — экзамен A2 и экзамен по культуре Кипра). " +
  "Греческий текст пиши в современной орфографии с ударениями. Объяснения — по-русски, кратко. Отвечай строго в заданном JSON-формате.";

function cors(env) {
  return {
    "access-control-allow-origin": env.ALLOWED_ORIGIN || "https://klabukovrx.github.io",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
  };
}
function json(body, status, env) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...cors(env) } });
}

// Проверка initData по алгоритму Telegram: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
async function verifyInitData(initData, botToken) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const enc = new TextEncoder();
  const k1 = await crypto.subtle.importKey("raw", enc.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", k1, enc.encode(botToken));
  const k2 = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k2, enc.encode(dataCheckString)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > 7 * 86400) return null;
  try {
    return JSON.parse(params.get("user") || "null");
  } catch {
    return null;
  }
}

// ===================== Напоминания в Telegram =====================
// Приложение после каждой тренировки присылает сюда короткую сводку (серия, последний день занятий),
// она хранится в KV (привязка REMIND). Раз в час срабатывает Cron Trigger и,
// если у ученика наступил выбранный час, а сегодня он ещё не занимался, бот пишет ему.
const APP_URL = "https://klabukovrx.github.io/greek-smtn/";
const PHRASES = [
  ["Σιγά σιγά γίνεται η αγουρίδα μέλι.", "Потихоньку и кислый виноград становится мёдом."],
  ["Αρχή ήμισυ παντός.", "Начало — половина дела."],
  ["Η επανάληψη είναι μητέρα της μάθησης.", "Повторение — мать учения."],
  ["Λίγο λίγο, κάθε μέρα.", "Понемногу, но каждый день."],
  ["Κάλλιο αργά παρά ποτέ.", "Лучше поздно, чем никогда."],
  ["Όποιος δεν τολμά, δεν κερδίζει.", "Кто не рискует, тот не выигрывает."],
  ["Με υπομονή και επιμονή.", "Терпением и упорством."],
];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function plDays(n) { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? "день" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? "дня" : "дней"; }
function validTz(tz) { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "Asia/Nicosia"; } }
function localNow(tz) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: validTz(tz), year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
}
const dayDiff = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
function phrase(day) { const [el, ru] = PHRASES[Number(day.replaceAll("-", "")) % PHRASES.length]; return `\n\n🇬🇷 ${el}\n— ${ru}`; }
function reminderText(s, day, late) {
  const gap = s.last ? dayDiff(s.last, day) : null;
  if (gap === 0) {
    if (late || s.doneDay === day) return null;
    return `🔥 Серия: ${s.streak} ${plDays(s.streak)} подряд — сегодня ты уже занимался, отлично!\nОсталось закрыть задание дня (+50 XP):\n${s.left || "• пара коротких тренировок"}`;
  }
  if (gap >= 1 && s.streak > 0 && gap - 1 <= (s.freezes || 0)) {
    if (late) return `⏳ Остался час! Серия ${s.streak} ${plDays(s.streak)} сгорит в полночь.\nОдной разминки на 3 минуты хватит, чтобы её спасти.`;
    return `🔥 Серия ${s.streak} ${plDays(s.streak)} подряд ждёт продолжения.${gap > 1 ? "\n❄️ Вчера её спасла заморозка — сегодня твоя очередь." : ""}\nВсего 3 вопроса — меньше минуты. И сундук дня 🎁 ждёт.` + phrase(day);
  }
  if (late) return null;
  if (gap && gap > 1) return `👋 Тебя не было ${gap} ${plDays(gap)}. Ничего страшного — начни новую серию сегодня.\nРекорд серии: ${s.best} ${plDays(s.best)}. Хватит 3 минут.` + phrase(day);
  return `📚 Пора позаниматься греческим! 3 минуты в день — и серия начнётся.` + phrase(day);
}
async function tgSend(env, chatId, text) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, reply_markup: { inline_keyboard: [[{ text: "🔥 Открыть тренировку", web_app: { url: APP_URL } }]] } }),
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(r.status === 403 ? "Бот не может написать: откройте чат с ботом и нажмите «Запустить»" : `Telegram: ${d.description || r.status}`);
  }
}
// ----- Лига друзей: недельный рейтинг по очкам -----
const LG_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LG_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const LG_MAX = 30;
const addDays = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const weekOf = (day) => addDays(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
const ptsIn = (m, wk) => (m.week === wk ? m.pts || 0 : m.prevWeek === wk ? m.prevPts || 0 : 0);
const medal = (i) => ["🥇", "🥈", "🥉"][i] || `${i + 1}.`;
async function board(env, code, wk, meId) {
  const g = await env.REMIND.get("g:" + code, "json");
  if (!g) return null;
  const rows = [];
  for (const id of g.members) {
    const m = await env.REMIND.get("u:" + id, "json");
    if (!m) continue;
    rows.push({ id, name: m.name || "Друг", pts: ptsIn(m, wk), streak: m.streak || 0, today: !!m.last && m.last === localNow(m.tz).day, me: id === meId });
  }
  rows.sort((a, b) => b.pts - a.pts || b.streak - a.streak);
  return { code, members: rows.map(({ id, ...r }) => r) };
}
async function leagueLine(env, s, day) {
  if (!s.league) return "";
  const b = await board(env, s.league, weekOf(day), s.chat);
  if (!b || b.members.length < 2) return "";
  const i = b.members.findIndex((m) => m.me), lead = b.members[0];
  if (i === 0) {
    const second = b.members[1];
    return `\n\n🏁 Ты лидер недели: ${lead.pts} очков. ${second.name} отстаёт на ${lead.pts - second.pts} — не расслабляйся!`;
  }
  return `\n\n🏁 Гонка недели: ты ${i + 1}-й из ${b.members.length}. ${lead.name} впереди — ${lead.pts} очков против твоих ${b.members[i].pts}.`;
}
async function newCode(env) {
  for (let t = 0; t < 8; t++) {
    const r = crypto.getRandomValues(new Uint8Array(6));
    const code = [...r].map((x) => LG_ABC[x % LG_ABC.length]).join("");
    if (!(await env.REMIND.get("g:" + code))) return code;
  }
  throw new Error("Не удалось создать код");
}
async function leaveLeague(env, rec) {
  if (!rec.league) return;
  const g = await env.REMIND.get("g:" + rec.league, "json");
  if (g) {
    g.members = g.members.filter((x) => x !== rec.chat);
    if (g.members.length) await env.REMIND.put("g:" + rec.league, JSON.stringify(g));
    else await env.REMIND.delete("g:" + rec.league);
  }
  rec.league = "";
}
async function notifyOvertaken(env, rec, oldPts) {
  if (!rec.league || rec.pts <= oldPts) return;
  const g = await env.REMIND.get("g:" + rec.league, "json");
  if (!g) return;
  for (const id of g.members) {
    if (id === rec.chat) continue;
    const m = await env.REMIND.get("u:" + id, "json");
    if (!m || m.week !== rec.week || !m.pts || m.hour < 0) continue;
    if (!(oldPts <= m.pts && rec.pts > m.pts)) continue;
    const day = localNow(m.tz).day;
    const n = m.ovtDay === day ? m.ovtN || 0 : 0;
    if (n >= 2) continue;
    m.ovtDay = day; m.ovtN = n + 1;
    await env.REMIND.put("u:" + id, JSON.stringify(m));
    try { await tgSend(env, id, `⚡ ${rec.name} обогнал(а) тебя в недельной гонке: ${rec.pts} против твоих ${m.pts}.\nОтветишь? Хватит пары тренировок.`); } catch (e) { console.log("ovt fail", e.message); }
  }
}
async function handleSocial(kind, body, user, env) {
  if (!env.REMIND) return json({ error: "Не настроено хранилище: у воркера нет KV-привязки REMIND" }, 501, env);
  const s = body.state || {};
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  const key = "u:" + user.id;
  const prev = (await env.REMIND.get(key, "json")) || {};
  const rec = { ...prev, chat: user.id, name: [user.first_name, user.last_name ? user.last_name[0] + "." : ""].filter(Boolean).join(" ").slice(0, 32) || "Друг" };
  if (body.state) {
    Object.assign(rec, {
      tz: validTz(typeof s.tz === "string" ? s.tz.slice(0, 64) : ""),
      hour: int(s.hour, -1, 23, 20),
      last: DAY_RE.test(s.last || "") ? s.last : "",
      doneDay: DAY_RE.test(s.doneDay || "") ? s.doneDay : "",
      streak: int(s.streak, 0, 100000, 0),
      best: int(s.best, 0, 100000, 0),
      freezes: int(s.freezes, 0, 2, 0),
      left: typeof s.left === "string" ? s.left.slice(0, 300) : "",
    });
    const wk = DAY_RE.test(s.week || "") ? s.week : weekOf(localNow(rec.tz).day);
    const pts = int(s.pts, 0, 1000000, 0);
    if (prev.week && prev.week !== wk) { rec.prevWeek = prev.week; rec.prevPts = prev.pts || 0; }
    rec.week = wk; rec.pts = pts;
  }
  const oldPts = prev.week === rec.week ? prev.pts || 0 : 0;
  if (kind === "league_create") {
    await leaveLeague(env, rec);
    rec.league = await newCode(env);
    await env.REMIND.put("g:" + rec.league, JSON.stringify({ members: [user.id], at: Date.now() }));
  } else if (kind === "league_join") {
    const code = String(body.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!LG_RE.test(code)) return json({ error: "Код — 6 латинских букв и цифр" }, 400, env);
    const g = await env.REMIND.get("g:" + code, "json");
    if (!g) return json({ error: "Лига с таким кодом не найдена" }, 404, env);
    if (rec.league !== code) {
      if (g.members.length >= LG_MAX) return json({ error: "В лиге уже максимум участников" }, 409, env);
      await leaveLeague(env, rec);
      g.members.push(user.id);
      await env.REMIND.put("g:" + code, JSON.stringify(g));
      rec.league = code;
    }
  } else if (kind === "league_leave") {
    await leaveLeague(env, rec);
  }
  await env.REMIND.put(key, JSON.stringify(rec));
  if (kind === "remind") await notifyOvertaken(env, rec, oldPts);
  if (kind === "remind_test") {
    const { day } = localNow(rec.tz);
    const head = rec.hour < 0 ? "🔕 Напоминания выключены." : `✅ Напоминания включены: каждый день в ${rec.hour}:00, если ты ещё не занимался, и в 23:00 — если серия под угрозой.`;
    const sample = rec.hour < 0 ? "" : "\n\nВот так будет выглядеть напоминание:\n\n" + (reminderText(rec, day, false) || `🔥 Серия ${rec.streak} ${plDays(rec.streak)} — сегодня всё сделано, напоминать не буду.`) + (await leagueLine(env, rec, day));
    try { await tgSend(env, user.id, head + sample); } catch (e) { return json({ error: e.message }, 502, env); }
  }
  const league = rec.league ? await board(env, rec.league, rec.week || weekOf(localNow(rec.tz).day), user.id) : null;
  return json({ ok: true, league }, 200, env);
}
async function weeklySummary(env, s, day) {
  const last = addDays(weekOf(day), -7);
  const b = await board(env, s.league, last, s.chat);
  if (!b || b.members.length < 2 || !b.members.some((m) => m.pts > 0)) return null;
  const i = b.members.findIndex((m) => m.me);
  const list = b.members.slice(0, 10).map((m, k) => `${medal(k)} ${m.me ? "Ты" : m.name} — ${m.pts}`).join("\n");
  const verdict = i === 0 ? "🏆 Ты победил на прошлой неделе! Защитишь титул?" : "Новая неделя — счёт обнулён. Отыграешься?";
  return `🏁 Итоги недели в лиге:\n\n${list}\n\n${verdict}`;
}
async function runReminders(env) {
  if (!env.REMIND || !env.BOT_TOKEN) return;
  let cursor;
  do {
    const page = await env.REMIND.list({ prefix: "u:", cursor });
    for (const k of page.keys) {
      const s = await env.REMIND.get(k.name, "json");
      if (!s || s.hour < 0) continue;
      const { day, hour } = localNow(s.tz);
      if (s.league && hour === 10 && new Date(day + "T12:00:00Z").getUTCDay() === 1 && s.sentWeek !== day) {
        s.sentWeek = day;
        await env.REMIND.put(k.name, JSON.stringify(s));
        const t = await weeklySummary(env, s, day);
        if (t) { try { await tgSend(env, s.chat, t); } catch (e) { console.log("week fail", e.message); } }
      }
      const late = hour === 23 && s.hour < 23;
      if (hour !== s.hour && !late) continue;
      const field = late ? "sentLate" : "sentMain";
      if (s[field] === day) continue;
      const text = reminderText(s, day, late);
      s[field] = day;
      await env.REMIND.put(k.name, JSON.stringify(s));
      if (text) { try { await tgSend(env, s.chat, text + (late ? "" : await leagueLine(env, s, day))); } catch (e) { console.log("remind fail", e.message); } }
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runReminders(env));
  },

  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
    if (request.method !== "POST") return json({ error: "Используйте POST" }, 405, env);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Некорректный JSON" }, 400, env);
    }
    const { kind, prompt, initData } = body || {};
    // Напоминания и лига доступны любому пользователю бота (подпись Telegram проверяется), ИИ — только ALLOWED_USER_IDS.
    if (["remind", "remind_test", "league", "league_create", "league_join", "league_leave"].includes(kind)) {
      const u = await verifyInitData(initData, env.BOT_TOKEN);
      if (!u || !u.id) return json({ error: "Откройте приложение из Telegram" }, 401, env);
      return handleSocial(kind, body, u, env);
    }
    const schema = SCHEMAS[kind];
    if (!schema) return json({ error: "Неизвестный тип запроса" }, 400, env);
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000) return json({ error: "Пустой или слишком длинный запрос" }, 400, env);

    const user = await verifyInitData(initData, env.BOT_TOKEN);
    if (!user || !user.id) return json({ error: "Откройте приложение из Telegram (подпись не прошла проверку)" }, 401, env);
    const allowed = String(env.ALLOWED_USER_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!allowed.includes(String(user.id))) {
      return json({ error: `Доступ закрыт. Ваш Telegram ID: ${user.id} — добавьте его в ALLOWED_USER_IDS` }, 403, env);
    }

    let response;
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY || "",
          "anthropic-version": "2026-10-21",
          "anthropic-beta": "server-side-fallback-2026-07-01",
        },
        body: JSON.stringify({
          model: env.MODEL || "claude-opus-5-5",
          max_tokens: 16000,
          system: SYSTEM,
          messages: [{ role: "user", content: prompt }],
          output_config: { effort: env.EFFORT || "low", format: { type: "json_schema", schema } },
          fallbacks: "default",
        }),
      });
      if (r.status === 429) return json({ error: "Слишком много запросов, попробуйте через минуту" }, 429, env);
      if (r.status === 401) return json({ error: "Неверный ANTHROPIC_API_KEY на сервере" }, 502, env);
      if (!r.ok) return json({ error: `Ошибка Claude API (${r.status})` }, 502, env);
      response = await r.json();
    } catch {
      return json({ error: "Ошибка сети при обращении к Claude API" }, 502, env);
    }

    if (response.stop_reason === "refusal") return json({ error: "Модель отказалась отвечать на этот запрос" }, 422, env);
    if (response.stop_reason === "max_tokens") return json({ error: "Ответ получился слишком длинным" }, 502, env);
    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    try {
      return json(JSON.parse(text), 200, env);
    } catch {
      return json({ error: "Модель вернула некорректный JSON" }, 502, env);
    }
  },
};
