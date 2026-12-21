import assert from "node:assert/strict";
import { test } from "node:test";
import { screenDiagnosis } from "../src/visual-diagnosis.js";

const leaf = { disease_name: "Навчийн бор зэв", pathogen: "Puccinia triticina" };
const stripe = { disease_name: "Шар зэв", pathogen: "Puccinia glumarum (Puccinia striiformis)" };
const evidence = (rust_candidate, wheat_rust_pattern, overrides = {}) => ({
  decision: "candidate",
  rust_candidate,
  rust_sign: "pigmented_pustules",
  wheat_rust_pattern,
  layout_visible: true,
  observation: "Зургаас харагдах тархалтын хэв маягийг тэмдэглэв.",
  ...overrides,
});
const check = (prediction, visual_evidence, crop = "wheat") =>
  screenDiagnosis({ ...prediction, visual_evidence }, crop);

test("D519-1 regression: the prior overconfident answer without structured evidence is withheld", () => {
  const oldProductionAnswer = { ...stripe, confidence: 87, treatment: "Not surfaced" };
  assert.deepEqual(screenDiagnosis(oldProductionAnswer, "wheat"), { status: "needs_photo", rust: false });
});

test("D519-1 regression: a stripe label with independently reported scattered pattern is withheld", () => {
  assert.equal(check(stripe, evidence("stripe_rust","scattered")).status,"needs_photo");
});

test("matching D519-1 reference morphology yields a provisional leaf-rust label", () => {
  const result = check(leaf, evidence("leaf_rust","scattered"));
  assert.equal(result.status,"provisional");
  assert.equal(result.candidate,"leaf_rust");
});

test("matching D517-1 reference morphology yields a distinct provisional stripe-rust label", () => {
  const result = check(stripe, evidence("stripe_rust","parallel_stripes"),"");
  assert.equal(result.status,"provisional");
  assert.equal(result.candidate,"stripe_rust");
});

test("an unclear crop view, contradictory name, or missing observation cannot be compensated by score", () => {
  for (const v of [
    evidence("stripe_rust","parallel_stripes",{layout_visible:false}),
    evidence("stripe_rust","parallel_stripes",{layout_visible:"true"}),
    evidence("stripe_rust","parallel_stripes",{observation:" "}),
    evidence("stripe_rust","parallel_stripes",{decision:"needs_photo"}),
    evidence("leaf_rust","parallel_stripes"),
  ]) assert.equal(check({...stripe, confidence:100},v).status,"needs_photo");
  assert.equal(check({ disease_name:"Навчийн бор зэв",pathogen:"Puccinia striiformis"}, evidence("stripe_rust","parallel_stripes")).status,"needs_photo");
});

test("a generic suspicion or explicitly insufficient photo requests another photo", () => {
  assert.deepEqual(check({disease_name:"Зэв сэжигтэй"},evidence("uncertain","unclear")), {status:"needs_photo",rust:true});
  assert.deepEqual(check({},evidence("none","not_applicable",{decision:"needs_photo"}),"potato"), {status:"needs_photo",rust:false});
});

test("unrelated diagnoses and rust of an explicitly different crop retain the existing path", () => {
  assert.equal(screenDiagnosis({ disease_name:"Фузариоз" },"wheat").status,"unchanged");
  assert.equal(screenDiagnosis(stripe,"barley").status,"unchanged");
  assert.equal(screenDiagnosis({ disease_name:"Ишний зэв",pathogen:"Puccinia graminis" },"wheat").status,"unchanged");
  assert.equal(screenDiagnosis({ disease_name:"Зэв" },"wheat").status,"needs_photo");
  assert.equal(screenDiagnosis(null,"wheat").status,"unchanged");
});

test("powdery coating and missing visual rust signs never get a rust caption", () => {
  assert.deepEqual(check(stripe,evidence("stripe_rust","parallel_stripes",{rust_sign:"white_powder"})),{status:"needs_photo",rust:false});
  assert.deepEqual(check({disease_name:"Зэв сэжигтэй"},evidence("uncertain","unclear",{decision:"needs_photo",rust_sign:"unclear"})),{status:"needs_photo",rust:false});
  assert.equal(check({disease_name:"Үетний гуалах"},evidence("none","not_applicable",{rust_sign:"white_powder"})).status,"unchanged");
});

test("cucumber powdery mildew is reported at syndrome level, not as a species", () => {
  assert.deepEqual(screenDiagnosis({disease_name:"Гуалах (Үет гуалах)", pathogen:"Erysiphe communis"},"cucumber"),{status:"syndrome",candidate:"cucumber_powdery_mildew"});
  assert.equal(screenDiagnosis({disease_name:"Хуурамч гуалах"},"cucumber").status,"unchanged");
  assert.equal(screenDiagnosis({disease_name:"Үетний гуалах"},"wheat").status,"unchanged");
});

test("apple scab is not converted to brown rot on color alone", () => {
  const a = {decision:"candidate",apple_surface:"scab_like",observation:"Хуурай барзгар толбо."};
  assert.deepEqual(screenDiagnosis({disease_name:"Хүрэн илжрэл",pathogen:"Monilinia fructigena",visual_evidence:a},"apple"),{status:"needs_photo",rust:false});
  assert.equal(screenDiagnosis({disease_name:"Цахлай",visual_evidence:a},"apple").candidate,"apple_scab");
  assert.equal(screenDiagnosis({disease_name:"Хүрэн илжрэл",visual_evidence:{...a,apple_surface:"rot_with_cream_tufts"}},"apple").candidate,"apple_brown_rot");
  assert.equal(screenDiagnosis({disease_name:"Алимны хлороз"},"apple").status,"unchanged");
});
