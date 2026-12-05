/* Лавлахын тоо болон үнэгүй хязгаар нэг эх сурвалжаас гарч байгааг шалгана.
   Ажиллуулах: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { catalogCounts, catalogSummary, applyCatalogHtml, CATALOG_SUMMARY_TOKEN } from "../src/catalog.js";
import { DEFAULT_FREE_DAILY_LIMIT, freeDailyLimit } from "../src/quota.js";
import statsHandler from "../api/stats.js";

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), "utf8");

test("каталогийн тоо өгөгдлөөс гарч, README болон meta түүнтэй таарна", () => {
  const counts = catalogCounts();
  assert.ok(counts.diseases > 0 && counts.pests > 0 && counts.crops > 0);
  const summary = catalogSummary();
  assert.equal(summary, `${counts.diseases}+ өвчин • ${counts.pests}+ хортон шавж • ${counts.crops} таримал`);

  const readme = read("../README.md");
  assert.ok(readme.includes(summary), "README лавлахын мөрийг catalogSummary()-оос зөрсөн");
  assert.equal(readme.includes("85+"), false);
  assert.equal(readme.includes("16 таримал"), false);

  const html = read("../index.html");
  assert.ok(html.includes(CATALOG_SUMMARY_TOKEN));
  assert.equal(html.includes("85+"), false);
  assert.equal(html.includes("16 таримал"), false);
  const rendered = applyCatalogHtml(html);
  assert.ok(rendered.includes(catalogSummary(", ")));
  assert.equal(rendered.includes(CATALOG_SUMMARY_TOKEN), false);

  const ui = read("../src/PlantAI.jsx");
  assert.equal(ui.includes("16 таримал"), false);
  assert.equal(ui.includes("Өдөрт 3 оношлогоо"), false);
  assert.ok(ui.includes("catalogSummary()"));
  assert.ok(ui.includes("counts.crops"));
  assert.ok(ui.includes("freeDailyAiLimit"));
});

test("үнэгүй хязгаарын тогтмол 30, env хоосон/0 үед тогтмол, тоо байвал тэр", () => {
  assert.equal(DEFAULT_FREE_DAILY_LIMIT, 30);
  assert.equal(freeDailyLimit({}), 30);
  assert.equal(freeDailyLimit({ FREE_DAILY_AI_LIMIT: "" }), 30);
  assert.equal(freeDailyLimit({ FREE_DAILY_AI_LIMIT: "0" }), 30);
  assert.equal(freeDailyLimit({ FREE_DAILY_AI_LIMIT: "nope" }), 30);
  assert.equal(freeDailyLimit({ FREE_DAILY_AI_LIMIT: "3" }), 3);
  assert.equal(freeDailyLimit({ FREE_DAILY_AI_LIMIT: "30" }), 30);
});

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: undefined };
  res.setHeader = () => {};
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.end = () => res;
  return res;
}

test("GET /api/stats хэрэгжүүлж буй freeDailyLimit-ийг буцаана", async () => {
  const prev = process.env.FREE_DAILY_AI_LIMIT;
  try {
    delete process.env.FREE_DAILY_AI_LIMIT;
    const res = mockRes();
    await statsHandler({ method: "GET", headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.freeDailyLimit, 30);
    assert.equal(Number.isFinite(res.body.farmers), true);

    process.env.FREE_DAILY_AI_LIMIT = "11";
    const overridden = mockRes();
    await statsHandler({ method: "GET", headers: {} }, overridden);
    assert.equal(overridden.body.freeDailyLimit, 11);
  } finally {
    if (prev === undefined) delete process.env.FREE_DAILY_AI_LIMIT;
    else process.env.FREE_DAILY_AI_LIMIT = prev;
  }
});
