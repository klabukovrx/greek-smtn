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

export default {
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
