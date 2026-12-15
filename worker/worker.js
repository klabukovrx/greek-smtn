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
async function handleRemind(kind, state, user, env) {
  if (!env.REMIND) return json({ error: "Напоминания не настроены: у воркера нет KV-привязки REMIND" }, 501, env);
  const s = state || {};
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  const key = "u:" + user.id;
  const prev = (await env.REMIND.get(key, "json")) || {};
  const rec = {
    chat: user.id,
    tz: validTz(typeof s.tz === "string" ? s.tz.slice(0, 64) : ""),
    hour: int(s.hour, -1, 23, 20),
    last: DAY_RE.test(s.last || "") ? s.last : "",
    doneDay: DAY_RE.test(s.doneDay || "") ? s.doneDay : "",
    streak: int(s.streak, 0, 100000, 0),
    freezes: int(s.freezes, 0, 2, 0),
    best: int(s.best, 0, 100000, 0),
    left: typeof s.left === "string" ? s.left.slice(0, 300) : "",
    sentMain: prev.sentMain || "",
    sentLate: prev.sentLate || "",
  };
  await env.REMIND.put(key, JSON.stringify(rec));
  if (kind === "remind_test") {
    const { day } = localNow(rec.tz);
    const head = rec.hour < 0 ? "🔕 Напоминания выключены." : `✅ Напоминания включены: каждый день в ${rec.hour}:00, если ты ещё не занимался, и в 23:00 — если серия под угрозой.`;
    const body = rec.hour < 0 ? "" : "\n\nВот так будет выглядеть напоминание:\n\n" + (reminderText(rec, day, false) || `🔥 Серия ${rec.streak} ${plDays(rec.streak)} — сегодня всё сделано, напоминать не буду.`);
    try { await tgSend(env, user.id, head + body); } catch (e) { return json({ error: e.message }, 502, env); }
  }
  return json({ ok: true }, 200, env);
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
      const late = hour === 23 && s.hour < 23;
      if (hour !== s.hour && !late) continue;
      const field = late ? "sentLate" : "sentMain";
      if (s[field] === day) continue;
      const text = reminderText(s, day, late);
      s[field] = day;
      await env.REMIND.put(k.name, JSON.stringify(s));
      if (text) { try { await tgSend(env, s.chat, text); } catch (e) { console.log("remind fail", e.message); } }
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
    if (kind === "remind" || kind === "remind_test") {
      const u = await verifyInitData(initData, env.BOT_TOKEN);
      const ok = String(env.ALLOWED_USER_IDS || "").split(",").map((x) => x.trim()).filter(Boolean);
      if (!u || !u.id || !ok.includes(String(u.id))) return json({ error: "Нет доступа" }, 403, env);
      return handleRemind(kind, body.state, u, env);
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
