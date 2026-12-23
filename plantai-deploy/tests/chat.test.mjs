/* api/chat.js-ийн unit тест — жинхэнэ Anthropic дуудлагагүй (fetch-ийг орлуулна).
   Ажиллуулах: npm test */
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import handler, { _internals, MAX_TOKENS_CAP, OPENAI_PILOT_MODEL, OPENAI_DISEASE_BENCH_MODEL } from "../api/chat.js";
import { signJWT } from "../api/_lib/auth.js";

const SECRET = "test-jwt-secret";
const realFetch = globalThis.fetch;
let calls;
let upstream; // дараагийн fetch-ийн хариу

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: undefined, ended: false };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; res.ended = true; return res; };
  res.end = () => { res.ended = true; return res; };
  return res;
}

async function call({ method = "POST", headers = {}, body } = {}) {
  const req = { method, headers: { origin: "https://plant-ai-five.vercel.app", ...headers }, body };
  const res = mockRes();
  await handler(req, res);
  return res;
}

const bearer = async (email = "farmer@example.mn", ttl) =>
  ({ authorization: "Bearer " + (await signJWT({ email }, SECRET, ttl)) });

const goodBody = () => ({
  model: "claude-sonnet-5",
  max_tokens: 1500,
  thinking: { type: "disabled" },
  system: "Чи агрономч AI.",
  messages: [{ role: "user", content: "Улаан буудай шарлаж байна" }],
});

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
  process.env.JWT_SECRET = SECRET;
  delete process.env.FREE_DAILY_AI_LIMIT;
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL_GIT_COMMIT_REF;
  delete process.env.OPENAI_API_KEY;
  delete process.env.PLANTAI_BENCH_VISION;
  _internals.reset();
  _internals.lookupTier = async () => "free";
  calls = [];
  upstream = { status: 200, body: { id: "msg_1", content: [{ type: "text", text: "Сайн уу" }] } };
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    const b = typeof upstream.body === "string" ? upstream.body : JSON.stringify(upstream.body);
    return new Response(b, { status: upstream.status, headers: { "content-type": "application/json" } });
  };
});

function setPilot(key = "test-openai-key") {
  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_GIT_COMMIT_REF = "test/rust-live-validation";
  if (key) process.env.OPENAI_API_KEY = key;
}

const photo = (data = "AAAA") => ({ type:"image", source:{type:"base64",media_type:"image/jpeg",data} });
const completed = (text) => ({ status:"completed", output:[
  { type:"reasoning", summary:[] },
  { type:"message", role:"assistant", content:[{ type:"output_text", text }] },
],usage:{input_tokens:500,output_tokens:105,total_tokens:605} });

test("OpenAI Preview translates two images and returns the app's JSON content shape", async () => {
  setPilot();
  const text = '{"disease_name":"Буудайн бор зэв","visual_evidence":{"decision":"candidate"}}';
  upstream.body = completed(text);
  const res = await call({ headers:await bearer(), body:{ ...goodBody(), max_tokens:9000, tools:[{type:"web_search"}],
    messages:[{role:"user",content:[photo(),photo("BBBB"),{type:"text",text:"Хоёр зургийг харьцуул."}]}],
  } });
  assert.equal(res.statusCode,200);
  assert.deepEqual(res.body,{content:[{type:"text",text}],provider:"openai",model:OPENAI_PILOT_MODEL,
    usage:{input_tokens:500,output_tokens:105,total_tokens:605}});
  assert.equal(calls.length,1);
  const {url,opts,body}=calls[0];
  assert.equal(url,"https://api.openai.com/v1/responses");
  assert.equal(opts.headers.Authorization,"Bearer test-openai-key");
  assert.equal(opts.headers["x-api-key"],undefined);
  assert.equal(body.model,OPENAI_PILOT_MODEL);
  assert.equal(body.max_output_tokens,MAX_TOKENS_CAP);
  assert.equal(body.store,false);
  assert.equal(body.tools,undefined);
  assert.deepEqual(body.text,{format:{type:"json_object"}});
  assert.deepEqual(body.input[0].content,[
    {type:"input_image",image_url:"data:image/jpeg;base64,AAAA",detail:"high"},
    {type:"input_image",image_url:"data:image/jpeg;base64,BBBB",detail:"high"},
    {type:"input_text",text:"Хоёр зургийг харьцуул."},
  ]);
});

test("text-only adviser uses normal text output and preserves role order", async () => {
  setPilot();
  upstream.body = completed("Сайн уу!");
  const messages = [{role:"user",content:"Сайн уу"},{role:"assistant",content:"Тавтай морил"},{role:"user",content:"Юу анхаарах вэ?"}];
  const res = await call({ headers:await bearer(),body:{...goodBody(),messages} });
  assert.equal(res.statusCode,200);
  assert.equal(res.body.content[0].text,"Сайн уу!");
  assert.deepEqual(calls[0].body.input,messages);
  assert.equal(calls[0].body.text,undefined);
});

test("missing OpenAI key does not fall back or affect unrelated deployments", async () => {
  setPilot("");
  const headers=await bearer();
  const r=await call({headers,body:goodBody()});
  assert.equal(r.statusCode,503);
  assert.equal(r.body.code,"ai_key_missing");
  assert.equal(calls.length,0);
  assert.equal((await call({body:goodBody()})).statusCode,401);
  process.env.OPENAI_API_KEY="test-openai-key";
  process.env.VERCEL_GIT_COMMIT_REF="other-preview";
  assert.equal((await call({headers,body:goodBody()})).statusCode,200);
  setPilot();
  process.env.VERCEL_ENV="production";
  assert.equal((await call({headers,body:goodBody()})).statusCode,200);
  assert.ok(calls.every(c=>c.url==="https://api.anthropic.com/v1/messages"));
});

test("OpenAI quota errors, refusals and malformed results are never diagnoses or retried", async () => {
  setPilot();
  const headers=await bearer(), body={...goodBody(),messages:[{role:"user",content:[photo()]}]};
  upstream={status:429,body:{error:{code:"insufficient_quota",message:"provider-only detail"}}};
  const unavailable=await call({headers,body});
  assert.equal(unavailable.body.code,"ai_provider_unavailable");
  assert.match(unavailable.body.error,/үлдэгдэл/);
  assert.ok(!JSON.stringify(unavailable.body).includes("provider-only detail"));
  assert.equal(calls.length,1);
  for (const response of [
    completed("not JSON"),completed("[]"),{...completed("{}"),status:"incomplete"},
    {status:"completed",output:[{type:"message",role:"assistant",content:[{type:"refusal",refusal:"unavailable"}]}]},
  ]) {
    upstream={status:200,body:response};
    const failed=await call({headers,body});
    assert.equal(failed.statusCode,503);
    assert.equal(failed.body.code,"ai_invalid_response");
    assert.equal(failed.body.content,undefined);
  }
  assert.equal(calls.length,5);
});

test("upstream OpenAI authentication errors do not sign out PlantAI users", async () => {
  setPilot();
  upstream={status:401,body:{error:{code:"invalid_api_key",message:"provider diagnostic not for the client"}}};
  const r=await call({headers:await bearer(),body:goodBody()});
  assert.equal(r.statusCode,503);
  assert.match(r.body.error,/түлхүүр/);
  assert.ok(!JSON.stringify(r.body).includes("provider diagnostic"));
  assert.equal(calls.length,1);
});

test("OpenAI 429 distinguishes spend limits, quota and rate; does not guess for unknown cases", async () => {
  setPilot();
  const headers=await bearer();
  for (const [error, expected] of [
    [{code:"project_spend_limit_exceeded",type:"insufficient_quota"},/төслийн зарцуулалтын/],
    [{code:"api_key_spend_limit_exceeded"},/түлхүүрийн зарцуулалтын/],
    [{code:"organization_usage_limit_exceeded"},/байгууллагын ашиглалтын/],
    [{type:"insufficient_quota"},/үлдэгдэл/],
    [{code:"rate_limit_exceeded"},/давтамжийн/],
    [{},/429/],
  ]) {
    upstream={status:429,body:{error:{...error,message:"not a client message"}}};
    const r=await call({headers,body:goodBody()});
    assert.equal(r.statusCode,503);
    assert.match(r.body.error,expected);
    assert.ok(!JSON.stringify(r.body).includes("not a client message"));
  }
  assert.equal(calls.length,6);
});
afterEach(() => { globalThis.fetch = realFetch; });

test("OPTIONS preflight: 200, origin-г буцаана, credentials зөвшөөрнө", async () => {
  const res = await call({ method: "OPTIONS" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["access-control-allow-origin"], "https://plant-ai-five.vercel.app");
  assert.equal(res.headers["access-control-allow-credentials"], "true");
  assert.equal(calls.length, 0);
});

test("GET → 405", async () => {
  const res = await call({ method: "GET" });
  assert.equal(res.statusCode, 405);
});

test("нэвтрэлтгүй → 401, Anthropic дуудагдахгүй", async () => {
  const res = await call({ body: goodBody() });
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, "auth_required");
  assert.equal(calls.length, 0);
});

test("өөр нууц үгээр гарын үсэг зурсан токен → 401", async () => {
  const forged = await signJWT({ email: "x@y.mn" }, "wrong-secret");
  const res = await call({ headers: { authorization: "Bearer " + forged }, body: goodBody() });
  assert.equal(res.statusCode, 401);
  assert.equal(calls.length, 0);
});

test("хугацаа нь дууссан токен → 401", async () => {
  const res = await call({ headers: await bearer("farmer@example.mn", -10), body: goodBody() });
  assert.equal(res.statusCode, 401);
  assert.equal(calls.length, 0);
});

test("зөвшөөрөгдөөгүй загвар → 400, Anthropic дуудагдахгүй", async () => {
  const res = await call({ headers: await bearer(), body: { ...goodBody(), model: "claude-fable-5-2" } });
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, "bad_request");
  assert.equal(calls.length, 0);
});

test("budget_tokens-тэй thinking, URL зураг, tool_use блок → 400", async () => {
  const h = await bearer();
  const bad = [
    { ...goodBody(), thinking: { type: "enabled", budget_tokens: 50000 } },
    { ...goodBody(), messages: [{ role: "user", content: [{ type: "image", source: { type: "url", url: "https://evil.example/x.png" } }] }] },
    { ...goodBody(), messages: [{ role: "user", content: [{ type: "tool_use", id: "t", name: "x", input: {} }] }] },
    { ...goodBody(), messages: [] },
    { ...goodBody(), messages: [{ role: "system", content: "hi" }] },
  ];
  for (const body of bad) {
    const res = await call({ headers: h, body });
    assert.equal(res.statusCode, 400, JSON.stringify(body).slice(0, 120));
  }
  assert.equal(calls.length, 0);
});

test("200: цэвэрлэсэн body-г л дамжуулж, хариуг буцаана (Bearer)", async () => {
  const img = { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "AAAA" }, cache_control: { type: "ephemeral" } };
  const res = await call({
    headers: await bearer(),
    body: {
      ...goodBody(),
      max_tokens: 100000,
      stream: true,
      temperature: 1,
      tools: [{ name: "x", input_schema: { type: "object" } }],
      metadata: { user_id: "x" },
      messages: [{ role: "user", content: [img, { type: "text", text: "Энэ юу вэ?", extra: 1 }] }],
    },
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, upstream.body);
  assert.equal(calls.length, 1);

  const { url, opts, body } = calls[0];
  assert.equal(url, "https://api.anthropic.com/v1/messages");
  assert.equal(opts.headers["x-api-key"], "test-anthropic-key");
  assert.deepEqual(Object.keys(body).sort(), ["max_tokens", "messages", "model", "system", "thinking"]);
  assert.equal(body.model, "claude-sonnet-5");
  assert.equal(body.max_tokens, MAX_TOKENS_CAP);
  assert.deepEqual(body.thinking, { type: "disabled" });
  assert.deepEqual(body.messages, [{ role: "user", content: [
    { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "AAAA" } },
    { type: "text", text: "Энэ юу вэ?" },
  ] }]);
});

test("200: вэбийн pa_session cookie-оор, string body-той ажиллана", async () => {
  const token = await signJWT({ email: "web@example.mn" }, SECRET);
  const res = await call({ headers: { cookie: "pa_session=" + token }, body: JSON.stringify(goodBody()) });
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.max_tokens, 1500);
});

test("Anthropic 401 (серверийн key буруу) → 502, хэрэглэгчийг гаргахгүй", async () => {
  upstream = { status: 401, body: { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } } };
  const orig = console.error; console.error = () => {};
  try {
    const res = await call({ headers: await bearer(), body: goodBody() });
    assert.equal(res.statusCode, 502);
  } finally { console.error = orig; }
});

test("Anthropic 529 алдааг статус, body-тойгоор нь дамжуулна", async () => {
  upstream = { status: 529, body: { type: "error", error: { type: "overloaded_error", message: "Overloaded" } } };
  const res = await call({ headers: await bearer(), body: goodBody() });
  assert.equal(res.statusCode, 529);
  assert.equal(res.body.error.message, "Overloaded");
});

test("Anthropic credit exhaustion is sanitized and does not consume user quota", async () => {
  process.env.FREE_DAILY_AI_LIMIT = "1";
  const headers = await bearer();
  upstream = { status: 400, body: {
    type: "error",
    error: { type: "invalid_request_error", message: "Your credit balance is too low to access the API." },
    request_id: "req_example",
  } };
  const res = await call({ headers, body: goodBody() });
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.body, {
    code: "ai_credits_unavailable",
    error: "AI үйлчилгээ түр боломжгүй байна. Дараа дахин оролдох эсвэл админд мэдэгдэнэ үү.",
  });
  upstream = { status: 200, body: { content: [] } };
  assert.equal((await call({ headers, body: goodBody() })).statusCode, 200);
});

test("үнэгүй багц: өдрийн хязгаарт хүрвэл 429, багцыг зөвхөн тэр үед шалгана", async () => {
  process.env.FREE_DAILY_AI_LIMIT = "3";
  let lookups = 0;
  _internals.lookupTier = async () => { lookups++; return "free"; };
  const h = await bearer("free@example.mn");
  for (let i = 0; i < 3; i++) assert.equal((await call({ headers: h, body: goodBody() })).statusCode, 200);
  assert.equal(lookups, 0);
  const res = await call({ headers: h, body: goodBody() });
  assert.equal(res.statusCode, 429);
  assert.equal(res.body.code, "daily_limit");
  assert.equal(calls.length, 3);
  assert.equal(lookups, 1);
  // өөр хэрэглэгчид нөлөөлөхгүй
  assert.equal((await call({ headers: await bearer("other@example.mn"), body: goodBody() })).statusCode, 200);
});

test("Premium/VIP хэрэглэгч хязгаараас давж ашиглана", async () => {
  process.env.FREE_DAILY_AI_LIMIT = "2";
  _internals.lookupTier = async () => "vip";
  const h = await bearer("vip@example.mn");
  for (let i = 0; i < 5; i++) assert.equal((await call({ headers: h, body: goodBody() })).statusCode, 200);
  assert.equal(calls.length, 5);
});

test("Anthropic алдаа буцаасан хүсэлт хязгаарт тоологдохгүй", async () => {
  process.env.FREE_DAILY_AI_LIMIT = "1";
  const h = await bearer("retry@example.mn");
  upstream = { status: 529, body: { type: "error", error: { type: "overloaded_error", message: "x" } } };
  assert.equal((await call({ headers: h, body: goodBody() })).statusCode, 529);
  upstream = { status: 200, body: { content: [] } };
  assert.equal((await call({ headers: h, body: goodBody() })).statusCode, 200);
  assert.equal((await call({ headers: h, body: goodBody() })).statusCode, 429);
});

test("the comparison model is fixed and used only for Preview's plant-disease image workflow", async () => {
  setPilot();
  upstream.body = completed('{"visual_evidence":{"decision":"needs_photo"}}');
  const system = "Зураг дээрх ургамлын гэмтлийг Монголоор ажиглаж, зөвхөн нэг JSON объект буцаа.";
  const messages = [{role:"user",content:[photo(),{type:"text",text:"Хэсэг: Навч."}]}];
  const normal = await call({headers:await bearer(),body:{...goodBody(),system,messages}});
  assert.equal(normal.body.model,OPENAI_PILOT_MODEL);
  process.env.PLANTAI_BENCH_VISION="gpt-5.4-mini";
  const comparison = await call({headers:await bearer(),body:{...goodBody(),system,messages}});
  assert.equal(comparison.statusCode,200);
  assert.equal(calls[1].body.model,OPENAI_DISEASE_BENCH_MODEL);
  assert.equal(comparison.body.model,OPENAI_DISEASE_BENCH_MODEL);
  assert.equal(calls[1].body.store,false);
  const regular = await call({headers:await bearer(),body:{...goodBody(),system:"Ургамлын хортон шавжийг тань.",messages}});
  assert.equal(regular.body.model,OPENAI_PILOT_MODEL);
  process.env.VERCEL_ENV="production";
  await call({headers:await bearer(),body:{...goodBody(),system,messages}});
  assert.equal(calls[3].url,"https://api.openai.com/v1/responses");
  assert.equal(calls[3].body.model,"gpt-6-luna");
  assert.equal(calls[3].body.store,false);
  const actualProdText = await call({headers:await bearer(),body:goodBody()});
  assert.equal(actualProdText.statusCode,200);
  assert.equal(calls[4].url,"https://api.anthropic.com/v1/messages");
  await call({headers:await bearer(),body:{...goodBody(),system:"Ургамлын хортон шавжийг тань.",messages}});
  assert.equal(calls[5].url,"https://api.anthropic.com/v1/messages");
  delete process.env.OPENAI_API_KEY;
  const missing = await call({headers:await bearer(),body:{...goodBody(),system,messages}});
  assert.equal(missing.statusCode,503);
  assert.equal(missing.body.code,"ai_key_missing");
  assert.equal(calls.length,6); // Never fall back to another provider for a production photo.
  assert.equal((await call({headers:await bearer(),body:goodBody()})).statusCode,200);
  assert.equal(calls[6].url,"https://api.anthropic.com/v1/messages");
});

test("Production photo uses GPT-6 Luna with no comparison flag", async () => {
  setPilot();
  process.env.VERCEL_ENV="production";
  delete process.env.PLANTAI_BENCH_VISION;
  upstream.body=completed('{"visual_evidence":{"decision":"needs_photo"}}');
  const system="Зураг дээрх ургамлын гэмтлийг Монголоор ажиглаж, зөвхөн нэг JSON объект буцаа.";
  const messages=[{role:"user",content:[photo(),{type:"text",text:"Хэсэг: Навч."}]}];
  const result=await call({headers:await bearer(),body:{...goodBody(),system,messages}});
  assert.equal(result.statusCode,200);
  assert.equal(result.body.provider,"openai");
  assert.equal(result.body.model,"gpt-6-luna");
  assert.equal(calls.length,1);
  assert.equal(calls[0].body.model,"gpt-6-luna");
});
