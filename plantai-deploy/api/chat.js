import { getSessionEmail, setCors } from "./_lib/auth.js";
import { readUsers, effectiveTier } from "./_lib/users.js";

/* Anthropic руу дамжуулах прокси.
   Өмнө нь ирсэн ямар ч body-г серверийн API key-ээр дамжуулдаг нээлттэй
   прокси байсан — одоо зөвхөн нэвтэрсэн хэрэглэгч, зөвхөн зөвшөөрөгдсөн
   загвар/талбараар, серверт шинээр бүтээсэн хүсэлт явуулна. */

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_PILOT_BRANCH = "test/rust-live-validation";
export const OPENAI_PILOT_MODEL = "gpt-4.1-mini";
export const OPENAI_PRODUCTION_DISEASE_MODEL = "gpt-6-luna";
export const OPENAI_DISEASE_BENCH_MODEL = "gpt-5.4-mini";
const DISEASE_PHOTO_PROMPT = "Зураг дээрх ургамлын гэмтлийг Монголоор ажиглаж,";

function openAIPreview() {
  return process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === OPENAI_PILOT_BRANCH;
}

function isDiseasePhoto(body) {
  const instructions = Array.isArray(body.system)
    ? body.system.map(block => block.text).join("\n")
    : body.system;
  return instructions?.startsWith(DISEASE_PHOTO_PROMPT) &&
    body.messages.some(m => Array.isArray(m.content) && m.content.some(block => block.type === "image"));
}

// Only the validated disease-photo workflow changes provider in Production.
// Text chat, soil, weed and insect features keep their existing provider.
function useOpenAIFor(body) {
  return openAIPreview() ||
    (process.env.VERCEL_ENV === "production" && isDiseasePhoto(body));
}


export const ALLOWED_MODELS = ["claude-sonnet-5"]; // src/PlantAI.jsx-д ашиглаж буй загвар
export const MAX_TOKENS_CAP = 3000;
const DEFAULT_MAX_TOKENS = 1500;
const MAX_MESSAGES = 24;      // чат сүүлийн 12 мессежийг л илгээдэг
const MAX_BLOCKS = 20;
const THINKING_TYPES = ["disabled", "adaptive"]; // claude-sonnet-5: budget_tokens → 400
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const DEFAULT_FREE_DAILY_LIMIT = 30;
const freeDailyLimit = () => Number(process.env.FREE_DAILY_AI_LIMIT) || DEFAULT_FREE_DAILY_LIMIT;

/* ─── Хүсэлтийн body-г allow-list-ээр дахин бүтээх ─── */

function cleanBlock(b) {
  if (!b || typeof b !== "object") return null;
  if (b.type === "text" && typeof b.text === "string") return { type: "text", text: b.text };
  if (b.type === "image") {
    const s = b.source;
    if (s?.type === "base64" && IMAGE_TYPES.includes(s.media_type) && typeof s.data === "string" && s.data)
      return { type: "image", source: { type: "base64", media_type: s.media_type, data: s.data } };
  }
  return null;
}

function cleanContent(content) {
  if (typeof content === "string") return content ? content : null;
  if (!Array.isArray(content) || content.length === 0 || content.length > MAX_BLOCKS) return null;
  const out = content.map(cleanBlock);
  return out.includes(null) ? null : out;
}

function cleanMessage(m) {
  if (!m || (m.role !== "user" && m.role !== "assistant")) return null;
  const content = cleanContent(m.content);
  return content ? { role: m.role, content } : null;
}

function cleanSystem(system) {
  if (typeof system === "string") return system;
  if (Array.isArray(system) && system.every((b) => b?.type === "text" && typeof b.text === "string"))
    return system.map((b) => ({ type: "text", text: b.text }));
  return null;
}

function clampTokens(n) {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 ? Math.min(v, MAX_TOKENS_CAP) : DEFAULT_MAX_TOKENS;
}

/* { body } эсвэл { error } буцаана */
export function buildAnthropicBody(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return { error: "Хүсэлтийн бүтэц буруу байна" };
  const { model, system, messages, max_tokens, thinking } = input;

  if (!ALLOWED_MODELS.includes(model))
    return { error: "Энэ AI загварыг ашиглах боломжгүй: " + String(model).slice(0, 60) };

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES)
    return { error: "messages буруу байна" };
  const cleanMessages = messages.map(cleanMessage);
  if (cleanMessages.includes(null)) return { error: "messages буруу байна (зөвхөн текст, зураг)" };

  const body = { model, max_tokens: clampTokens(max_tokens), messages: cleanMessages };

  if (system !== undefined) {
    const s = cleanSystem(system);
    if (s === null) return { error: "system буруу байна" };
    body.system = s;
  }
  if (thinking !== undefined) {
    if (!thinking || !THINKING_TYPES.includes(thinking.type)) return { error: "thinking буруу байна" };
    body.thinking = { type: thinking.type };
  }
  return { body };
}

// Adapt the existing allow-listed app payload. The browser cannot choose the
// provider's model, enable tools, send arbitrary URLs, or set request storage.
function buildOpenAIBody(body) {
  const instructions = Array.isArray(body.system)
    ? body.system.map(block => block.text).join("\n")
    : body.system;
  const hasImage = body.messages.some(m => Array.isArray(m.content) && m.content.some(b => b.type === "image"));
  // Production photo model is fixed independently of the Preview flag.
  const productionPhoto = process.env.VERCEL_ENV === "production" && isDiseasePhoto(body);
  const diseasePhoto = openAIPreview() && process.env.PLANTAI_BENCH_VISION === "gpt-5.4-mini" && isDiseasePhoto(body);
  const input = body.messages.map(m => {
    if (typeof m.content === "string") return { role: m.role, content: m.content };
    if (m.role === "assistant") {
      if (m.content.some(b => b.type !== "text")) return null;
      const content = m.content.map(b => b.text).join("\n");
      return content ? { role: "assistant", content } : null;
    }
    return { role: "user", content: m.content.map(b => b.type === "text"
      ? { type: "input_text", text: b.text }
      : { type: "input_image", image_url: "data:" + b.source.media_type + ";base64," + b.source.data, detail: "high" }) };
  });
  if (input.includes(null)) return null;
  return {
    model: productionPhoto ? OPENAI_PRODUCTION_DISEASE_MODEL
      : diseasePhoto ? OPENAI_DISEASE_BENCH_MODEL : OPENAI_PILOT_MODEL,
    max_output_tokens: body.max_tokens,
    store: false,
    instructions: hasImage ? (instructions ? instructions + "\n" : "") + "Return exactly one JSON object." : instructions,
    input,
    ...(hasImage ? { text: { format: { type: "json_object" } } } : {}),
  };
}

const pilotError = (res, code = "ai_provider_unavailable", detail = "") => res.status(503).json({
  code,
  error: detail || (code === "ai_key_missing"
    ? "Оношилгооны үйлчилгээний тохиргоо дутуу байна. Админд мэдэгдэнэ үү."
    : "OpenAI түр хариу өгөхгүй байна. Дараа дахин оролдоно уу."),
});

function safeOpenAIFailure(status, error) {
  const code = error?.code;
  if (code === "api_key_spend_limit_exceeded") return ["key_budget", "OpenAI API түлхүүрийн зарцуулалтын хязгаарт хүрлээ."];
  if (code === "project_spend_limit_exceeded") return ["project_budget", "OpenAI төслийн зарцуулалтын хязгаарт хүрлээ."];
  if (code === "organization_spend_limit_exceeded") return ["organization_budget", "OpenAI байгууллагын зарцуулалтын хязгаарт хүрлээ."];
  if (code === "organization_usage_limit_exceeded") return ["organization_usage", "OpenAI байгууллагын ашиглалтын хязгаарт хүрлээ."];
  if (code === "billing_hard_limit_reached" || code === "insufficient_quota" || error?.type === "insufficient_quota") {
    return ["quota", "OpenAI API-ийн ашиглах эрхийн үлдэгдэл эсвэл төлбөрийн хязгаар хүрэлцэхгүй байна."];
  }
  if (status === 401) return ["authentication", "OpenAI энэ API түлхүүрийг зөвшөөрсөнгүй."];
  if (status === 403 || status === 404) return ["access", "OpenAI загварт хандах эрхийг шалгана уу."];
  if (status === 429 && (code === "rate_limit_exceeded" || error?.type === "requests" || error?.type === "tokens")) {
    return ["rate_limit", "OpenAI-ийн хүсэлтийн давтамжийн хязгаарт хүрлээ."];
  }
  if (status === 429) return ["limit_unknown", "OpenAI хүсэлтийг хязгаарлалаа (429). API төслийн төлбөр, ашиглалтын хязгаарыг шалгана уу."];
  if (status === 400 || status === 422) return ["request", "OpenAI оношлогооны хүсэлтийн форматыг хүлээн авсангүй."];
  return ["unavailable", ""];
}

function readOpenAIResult(data, wantsJSON, model = OPENAI_PILOT_MODEL) {
  if (data?.status !== "completed" || !Array.isArray(data.output)) return null;
  const blocks = data.output.flatMap(item =>
    item?.type === "message" && item.role === "assistant" && Array.isArray(item.content) ? item.content : []);
  if (blocks.some(b => b?.type === "refusal")) return null;
  const text = blocks.filter(b => b?.type === "output_text" && typeof b.text === "string").map(b => b.text).join("").trim();
  if (!text) return null;
  if (wantsJSON) {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    } catch { return null; }
  }
  const usage = {};
  for (const key of ["input_tokens", "output_tokens", "total_tokens"]) {
    if (Number.isSafeInteger(data.usage?.[key]) && data.usage[key] >= 0) usage[key] = data.usage[key];
  }
  return { content: [{ type: "text", text }], provider: "openai", model, usage };
}

/* ─── Үнэгүй багцын өдрийн хязгаар ───
   Санах ойд (serverless instance тус бүрт) тоолно: users.json-д хүсэлт бүрт
   бичих, Blob-ын үйлдлийн квот зарцуулахаас зайлсхийсэн. Cold start болон
   олон instance үед тоолуур тэглэгдэх тул "best-effort" хамгаалалт.
   Багцыг (free/premium/vip) зөвхөн хязгаарт хүрсэн үед users.json-оос уншина. */

const usage = new Map();      // email → өнөөдрийн хүсэлтийн тоо
const tierCache = new Map();  // email → { tier, at }
let usageDay = "";
const TIER_TTL_MS = 10 * 60 * 1000;

// Монголын цагаар (UTC+8) өдөр солигдоно
const ubDay = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);

async function defaultLookupTier(email) {
  const users = await readUsers();
  return effectiveTier(users[email]);
}

/* Тестэд солих боломжтой хамаарал */
export const _internals = {
  lookupTier: defaultLookupTier,
  reset() { usage.clear(); tierCache.clear(); usageDay = ""; },
};

async function tierFor(email) {
  const hit = tierCache.get(email);
  if (hit && Date.now() - hit.at < TIER_TTL_MS) return hit.tier;
  const tier = await _internals.lookupTier(email);
  tierCache.set(email, { tier, at: Date.now() });
  return tier;
}

async function takeQuota(email) {
  const today = ubDay();
  if (today !== usageDay) { usage.clear(); tierCache.clear(); usageDay = today; }
  const limit = freeDailyLimit();
  if ((usage.get(email) || 0) >= limit && (await tierFor(email)) === "free") return { ok: false, limit };
  usage.set(email, (usage.get(email) || 0) + 1);
  return { ok: true };
}

// Anthropic алдаа буцаавал (төлбөр гараагүй) тоолуурыг буцаана
function refundQuota(email) {
  const n = usage.get(email) || 0;
  if (n > 0) usage.set(email, n - 1);
}

/* ─── Handler ─── */

export default async function handler(req, res) {
  setCors(req, res, "POST");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const secret = process.env.JWT_SECRET;
  if (!secret) return res.status(500).json({ error: "Сервер тохиргоо дутуу (JWT_SECRET)" });

  const email = await getSessionEmail(req, secret);
  if (!email) return res.status(401).json({ error: "Нэвтрээгүй байна. Дахин нэвтэрнэ үү.", code: "auth_required" });
  let input = req.body;
  if (typeof input === "string") {
    try { input = JSON.parse(input); } catch { input = null; }
  }
  const { body, error } = buildAnthropicBody(input);
  if (error) return res.status(400).json({ error, code: "bad_request" });
  const useOpenAI = useOpenAIFor(body);
  const apiKey = useOpenAI ? process.env.OPENAI_API_KEY : process.env.ANTHROPIC_API_KEY;
  if (!apiKey?.trim()) return useOpenAI ? pilotError(res, "ai_key_missing")
    : res.status(500).json({ error: "API key тохируулаагүй байна" });
  const pilotBody = useOpenAI ? buildOpenAIBody(body) : null;
  if (useOpenAI && !pilotBody) return res.status(400).json({ error: "messages буруу байна", code: "bad_request" });

  const quota = await takeQuota(email);
  if (!quota.ok) {
    return res.status(429).json({
      // "(30)" гэж бичвэл чатын дугаарласан жагсаалтын формат "30)"-г хувааж харуулдаг
      error: "Өнөөдрийн үнэгүй " + quota.limit + " AI хүсэлт дууслаа. " +
        "Маргааш дахин оролдох эсвэл Premium багц аваарай.",
      code: "daily_limit",
    });
  }

  let response;
  if (useOpenAI) {
    try {
      response = await fetch(OPENAI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
        body: JSON.stringify(pilotBody),
        signal: AbortSignal.timeout(55000),
      });
      if (!response.ok) {
        refundQuota(email);
        const failure = await response.json().catch(() => null);
        const [kind, detail] = safeOpenAIFailure(response.status, failure?.error);
        // Do not log raw messages: these can contain credential or input fragments.
        console.warn("PlantAI OpenAI error", response.status, kind);
        return pilotError(res, "ai_provider_unavailable", detail);
      }
      const result = readOpenAIResult(await response.json(), !!pilotBody.text, pilotBody.model);
      // A completed but unusable response can still be billed; no hidden retry.
      return result ? res.status(200).json(result) : pilotError(res, "ai_invalid_response");
    } catch {
      if (!response) refundQuota(email);
      console.warn("PlantAI OpenAI transport or response decoding error");
      return pilotError(res);
    }
  }

  try {
    response = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    refundQuota(email);
    return res.status(502).json({ error: "AI серверт холбогдож чадсангүй: " + e.message });
  }

  if (!response.ok) refundQuota(email);
  const text = await response.text();

  // Серверийн API key-ийн алдааг 401 хэвээр дамжуулбал апп хэрэглэгчийг гаргачихна
  if (response.status === 401 || response.status === 403) {
    console.error("Anthropic auth error", response.status, text.slice(0, 300));
    return res.status(502).json({ error: "AI үйлчилгээний тохиргооны алдаа. Админд мэдэгдэнэ үү." });
  }

  let data;
  try { data = JSON.parse(text); } catch {
    return res.status(502).json({ error: "AI серверээс буруу хариу ирлээ (" + response.status + ")" });
  }
  if (response.status === 400 && data?.error?.type === "invalid_request_error" &&
      /^your credit balance is too low\b/i.test(String(data.error.message ?? ""))) {
    return res.status(503).json({
      code: "ai_credits_unavailable",
      error: "AI үйлчилгээ түр боломжгүй байна. Дараа дахин оролдох эсвэл админд мэдэгдэнэ үү.",
    });
  }
  return res.status(response.status).json(data);
}
