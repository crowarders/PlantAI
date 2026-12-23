import assert from "node:assert/strict";
import { test } from "node:test";
import { screenDiagnosis, normalizeDiagnosticType, buildPhotoDiagnosis, canRecordAgronomistReview,
  setAgronomistReview, shouldShowAgronomistGuidance, WHEAT_LOOSE_SMUT_GUIDANCE } from "../src/visual-diagnosis.js";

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
  assert.equal(screenDiagnosis({ disease_name:"Ишний зэв",pathogen:"Puccinia graminis" },"wheat").status,"needs_photo");
  assert.equal(screenDiagnosis({ disease_name:"Зэв" },"wheat").status,"needs_photo");
  assert.equal(screenDiagnosis(null,"wheat").status,"unchanged");
});

test("wheat powdery mildew cannot pass as stem rust from one image", () => {
  const falseAnswer={disease_name:"Буудай ишний зэв",pathogen:"Puccinia graminis",confidence:75};
  assert.deepEqual(screenDiagnosis(falseAnswer,"wheat"),{status:"needs_photo",rust:false,followUp:"wheat_stem_views"});
  const stemEvidence=evidence("stem_rust","stem_ragged",{stem_rust_two_views:true,observation:"Ишин дээр улаан хүрэн сэмэрхий төвгөр."});
  assert.equal(check(falseAnswer,stemEvidence).status,"needs_photo");
  assert.equal(screenDiagnosis({...falseAnswer,visual_evidence:{...stemEvidence,rust_sign:"white_powder"}},"wheat",{distinctPhotos:2}).status,"needs_photo");
  assert.equal(screenDiagnosis({...falseAnswer,visual_evidence:stemEvidence},"wheat",{distinctPhotos:2}).candidate,"wheat_stem_rust");
  assert.equal(screenDiagnosis({disease_name:"Гуалах",pathogen:"Blumeria graminis"},"wheat").status,"unchanged");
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
  const rot={disease_name:"Хүрэн илжрэл",visual_evidence:{...a,apple_surface:"rot_with_cream_tufts",apple_rot_two_views:true}};
  assert.equal(screenDiagnosis(rot,"apple").status,"needs_photo");
  assert.equal(screenDiagnosis(rot,"apple",{distinctPhotos:2}).candidate,"apple_brown_rot");
  assert.equal(screenDiagnosis({...rot,visual_evidence:{...rot.visual_evidence,apple_rot_two_views:false}},"apple",{distinctPhotos:2}).status,"needs_photo");
  assert.equal(screenDiagnosis({disease_name:"Алимны хлороз"},"apple").status,"unchanged");
});

test("grape powdery and downy mildew do not get named from a single leaf face",()=>{
  const a={disease_name:"Гуалих",pathogen:"Uncinula necator",visual_evidence:{decision:"candidate",grape_both_sides:true,grape_pattern:"grape_powdery_pattern",observation:"Нунтаглаг өнгөр."}};
  assert.deepEqual(screenDiagnosis(a,"grape"),{status:"needs_photo",rust:false,followUp:"grape_leaf_sides"});
  assert.equal(screenDiagnosis(a,"grape",{distinctPhotos:2}).candidate,"grape_powdery");
  assert.equal(screenDiagnosis({...a,disease_name:"Хуурамч гуалих",pathogen:"Plasmopara viticola"},"grape",{distinctPhotos:2}).status,"needs_photo");
});

test("black marks on the bulb neck do not pass as onion smut", () => {
  const smut = {disease_name:"Харуу (сонгины хар харуу)",pathogen:"Urocystis cepulae"};
  const insufficient = {status:"needs_photo",rust:false,followUp:"onion_neck_and_leaf"};
  assert.deepEqual(screenDiagnosis(smut, "onion"), insufficient);
  assert.deepEqual(check(smut,{decision:"candidate",onion_pattern:"neck_centered_rot",observation:"Хүзүүнээс эхэлсэн илжрэл."},"onion"),insufficient);
  assert.deepEqual(check(smut,{decision:"candidate",onion_pattern:"smut_streaks",observation:" "},"onion"),insufficient);
});

test("distinct neck rot and onion smut patterns support only provisional syndrome labels", () => {
  const visibleNeckRot = {decision:"candidate",onion_pattern:"neck_centered_rot",observation:"Хүзүү болон хайрсны завсар ялзарч, саарал өнгөртсөн."};
  const visibleSmut = {decision:"candidate",onion_pattern:"smut_streaks",onion_smut_two_views:true,observation:"Навчин дээр хөө мэт урт нарийн хар судал."};
  assert.equal(check({disease_name:"Хүзүүвчийн илжрэл"},visibleNeckRot,"onion").candidate,"onion_neck_rot");
  const smut = {disease_name:"Харуу",visual_evidence:visibleSmut};
  assert.equal(screenDiagnosis(smut,"onion").status,"needs_photo");
  assert.equal(screenDiagnosis(smut,"onion",{distinctPhotos:2}).candidate,"onion_smut");
  assert.equal(screenDiagnosis({...smut,visual_evidence:{...visibleSmut,onion_smut_two_views:false}},"onion",{distinctPhotos:2}).status,"needs_photo");
  assert.equal(check({disease_name:"Хүзүүвчийн илжрэл эсвэл харуу"},visibleNeckRot,"onion").status,"needs_photo");
  assert.equal(check({disease_name:"Зэв"},{},"onion").status,"unchanged");
});

test("Brassica clubroot is displayed as a protist, not a fungus", () => {
  assert.equal(normalizeDiagnosticType("fungal","Plasmodiophora brassicae"), "protist");
  assert.equal(normalizeDiagnosticType("fungal","Botrytis allii"), "fungal");
});

test("the potato ring rot leaf-photo failure cannot be labeled late blight from one image", () => {
  const original = {disease_name:"Фитофтор (төмсний хожуу хярын өвчин)",pathogen:"Phytophthora infestans",confidence:78};
  const claimedPair = {...original,visual_evidence:{decision:"candidate",potato_pattern:"late_blight_leaf_pair",observation:"Толбоны арын захад цагаан өнгөр."}};
  assert.deepEqual(screenDiagnosis(original,"potato"),{status:"needs_photo",rust:false,followUp:"potato_leaf_and_tuber"});
  assert.equal(screenDiagnosis(claimedPair,"potato",{distinctPhotos:1}).status,"needs_photo");
  assert.equal(screenDiagnosis(claimedPair,"potato",{distinctPhotos:2}).candidate,"potato_late_blight");
});

test("potato ring rot needs a vascular-ring sign, not a generic wilting leaf", () => {
  const ring = {disease_name:"Цагирган илжрэл",pathogen:"Clavibacter sepedonicus"};
  assert.equal(screenDiagnosis(ring,"potato").status,"needs_photo");
  const r = check(ring,{decision:"candidate",potato_pattern:"tuber_vascular_ring",observation:"Дамжуулах эд дагуу шаргал хүрэн цагираг."},"potato");
  assert.equal(r.candidate,"potato_ring_rot");
  assert.equal(screenDiagnosis({disease_name:"Альтернариоз"},"potato").status,"unchanged");
});

test("known loose-smut fixture's confident head-blight answer cannot appear from one photo", () => {
  const original = {disease_name:"Түрүүний фузариоз",pathogen:"Fusarium spp.",confidence:80,treatment:"Unverified dose"};
  const required = {status:"needs_photo",rust:false,followUp:"wheat_head_views"};
  assert.deepEqual(screenDiagnosis(original,"wheat"),required);
  const report = {decision:"candidate",wheat_head_pattern:"bleached_spikelets_with_pink_or_orange_growth",
    wheat_head_two_views:true,observation:"Хэсэгчилж цайсан түрүүхэйн дээр ягаавтар өнгөр."};
  assert.deepEqual(check(original,report),required);
  assert.deepEqual(screenDiagnosis({...original,visual_evidence:{...report,wheat_head_pattern:"exposed_black_spore_mass"}},"wheat",{distinctPhotos:2}),required);
  assert.equal(screenDiagnosis({...original,visual_evidence:report},"wheat",{distinctPhotos:2}).candidate,"wheat_head_blight");
});

test("only exposed spore masses support a provisional wheat loose-smut label", () => {
  const smut = {disease_name:"Тоост харуу"};
  const report = {decision:"candidate",wheat_head_pattern:"exposed_black_spore_mass",observation:"Үрийн оронд хар нунтаглаг бөөгнөрөл."};
  assert.equal(check(smut,report).candidate,"wheat_loose_smut");
  assert.equal(check(smut,{...report,wheat_head_pattern:"unclear"}).status,"needs_photo");
  assert.equal(check({disease_name:"Түрүүний харуу"},{...report,wheat_head_pattern:"unclear"}).status,"needs_photo");
  assert.equal(check({disease_name:"Битүү харуу",pathogen:"Tilletia caries"},report).status,"unchanged");
  assert.equal(screenDiagnosis({disease_name:"Фузариоз",pathogen:"Fusarium spp."},"wheat").status,"unchanged");
});

test("user-selected head photo cannot yield an eyespot diagnosis even if the model hallucinates seeing the stem base",()=>{
  const answer = {disease_name:"Үндэсний хузуувчийн илжрэл",pathogen:"Pseudocercosporella herpotrichoides",confidence:75,treatment:"random dose"};
  for(const part of ["head","stem_base","whole","unclear"]){
    const result = buildPhotoDiagnosis({...answer,visual_evidence:{decision:"candidate",photo_part:part,observation:"Ишний угт толбо."}},"wheat",{part:"head"});
    assert.equal(result.needsPhoto,true);
    assert.equal(result.treatment,"");
    assert.equal(result.confidence,0);
  }
});

test("a plausible supported photo label is only provisional and cannot inherit a model's percentage or treatment",()=>{
  const p = {disease_name:"Цахлай",pathogen:"Venturia inaequalis",confidence:100,severity:"critical",treatment:"Unverified dose",
    details:"Invented detail",description:"Invented description",visual_evidence:{decision:"candidate",photo_part:"fruit",
      apple_surface:"scab_like",observation:"Жимсэн дээр хуурай барзгар толбо."}};
  const a = buildPhotoDiagnosis(p,"apple",{part:"fruit"});
  assert.equal(a.disease_name,"Алимны цахлай сэжигтэй");
  assert.equal(a.provisional,true);
  assert.equal(a.description,p.visual_evidence.observation);
  assert.equal(a.confidence,0);
  assert.equal(a.severity,null);
  assert.equal(a.pathogen,"");
  assert.equal(a.treatment,"");
  assert.equal(a.details,"");
  assert.equal(buildPhotoDiagnosis(p,"apple",{part:"root"}).needsPhoto,true);
});

test("missing evidence and healthy-looking images cannot become a definite diagnosis",()=>{
  assert.equal(buildPhotoDiagnosis({disease_name:"Фузариоз",confidence:100},"wheat").needsPhoto,true);
  assert.equal(buildPhotoDiagnosis({disease_name:"Эрүүл",visual_evidence:{decision:"no_visible_symptoms",photo_part:"leaf",observation:"Шинж харагдахгүй."}},"wheat").needsPhoto,true);
  assert.equal(buildPhotoDiagnosis(null,"wheat"),null);
});

test("confirmed wheat part and structured visible signs can suggest a disease without a guessed label",()=>{
  const b={disease_name:"",pathogen:"",visual_evidence:{
    decision:"candidate",photo_part:"leaf",observation:"Тус тусдаа тархсан улбар хүрэн төвгөр.",
    layout_visible:true,rust_sign:"pigmented_pustules",wheat_rust_pattern:"scattered",rust_candidate:"none"
  }};
  const byPart=(p)=>buildPhotoDiagnosis(p,"wheat",{part:"leaf"});
  assert.equal(byPart(b).disease_name,"Буудайн навчны бор зэв сэжигтэй");
  assert.equal(byPart({...b,disease_name:"Шар зэв"}).needsPhoto,true);
  assert.equal(byPart({...b,visual_evidence:{...b.visual_evidence,rust_sign:"white_powder"}}).needsPhoto,true);
  assert.equal(byPart({...b,visual_evidence:{...b.visual_evidence,decision:"needs_photo"}}).needsPhoto,true);
  assert.equal(byPart({...b,visual_evidence:{...b.visual_evidence,rust_candidate:"stripe_rust"}}).needsPhoto,true);
  assert.equal(buildPhotoDiagnosis(b,"wheat",{part:"unclear"}).needsPhoto,true);
  const smut={...b,visual_evidence:{decision:"candidate",photo_part:"head",observation:"Үрийн оронд ил хар нунтаглаг бөөгнөрөл.",wheat_head_pattern:"exposed_black_spore_mass",rust_candidate:"none"}};
  assert.equal(buildPhotoDiagnosis(smut,"wheat",{part:"head"}).disease_name,"Буудайн тоост харуу сэжигтэй");
  assert.equal(buildPhotoDiagnosis(smut,"wheat").disease_name,"Буудайн тоост харуу сэжигтэй");
  assert.equal(buildPhotoDiagnosis(smut,"wheat",{part:"leaf"}).needsPhoto,true);
});

test("dark material inside retained glumes explains uncertainty instead of returning loose smut",()=>{
  const prediction={disease_name:"Тоост харуу",pathogen:"Ustilago tritici",treatment:"Unverified dose",
    visual_evidence:{decision:"needs_photo",photo_part:"head",wheat_head_pattern:"dark_material_inside_glumes",
      observation:"Хэвээр байгаа хайрсны завсар хар хэсэг байна."}};
  for(const decision of ["needs_photo","candidate"]){
    const p={...prediction,visual_evidence:{...prediction.visual_evidence,decision}};
    const result=buildPhotoDiagnosis(p,"wheat");
    assert.equal(result.disease_name,"Түрүүний хайрсны завсар харласан байна");
    assert.equal(result.followUp,"wheat_glume_detail");
    assert.equal(result.needsPhoto,true);
    assert.equal(result.treatment,"");
    assert.match(result.why,/тоост харууны сонгодог шинж биш/);
    assert.match(result.nextPhoto,/Ижил зургийг дахин оруулах шаардлагагүй/);
  }
  const other=buildPhotoDiagnosis(prediction,"barley");
  assert.notEqual(other.followUp,"wheat_glume_detail");
  const unclear=buildPhotoDiagnosis({...prediction,visual_evidence:{...prediction.visual_evidence,wheat_head_pattern:"unclear"}},"wheat");
  assert.equal(unclear.followUp,"wheat_head_views");
  assert.equal(unclear.description,prediction.visual_evidence.observation);
});

test("photo follow-ups explain the reason and offer an actionable next step",()=>{
  const sample={disease_name:"",visual_evidence:{decision:"needs_photo",photo_part:"leaf",
    observation:"Навч дээр тархсан цайвар толбо."}};
  const generic=buildPhotoDiagnosis(sample,"wheat");
  assert.equal(generic.description,sample.visual_evidence.observation);
  assert.match(generic.why,/ялгах шинж/);
  assert.match(generic.nextPhoto,/гэмтсэн хэсгийг/i);
  const mismatch=buildPhotoDiagnosis(sample,"wheat",{part:"head"});
  assert.equal(mismatch.followUp,"part_mismatch");
  assert.equal(mismatch.description,"");
  assert.match(mismatch.nextPhoto,/одоогийн зургаараа/);
  const clear=buildPhotoDiagnosis({...sample,visual_evidence:{...sample.visual_evidence,decision:"no_visible_symptoms"}},"wheat");
  assert.match(clear.why,/эрүүл гэсэн баталгаа биш/);
  assert.equal(clear.description,"");
});

test("only supported wheat loose smut can unlock saved guidance after a user-reported external review",()=>{
  const fromAI={disease_name:"Тоост харуу",pathogen:"Ustilago tritici",
    treatment:"Unverified advice",guidanceKey:WHEAT_LOOSE_SMUT_GUIDANCE,
    agronomistReview:{source:"user_reported",recordedAt:"2026-12-23T00:00:00.000Z"},
    visual_evidence:{decision:"candidate",photo_part:"head",wheat_head_pattern:"exposed_black_spore_mass",
      rust_candidate:"none",observation:"Үрийн оронд ил хар нунтаглаг бөөгнөрөл."}};
  const selected=buildPhotoDiagnosis(fromAI,"wheat",{part:"head"});
  assert.equal(canRecordAgronomistReview(selected),true);
  assert.equal(shouldShowAgronomistGuidance(selected),false);
  assert.equal(selected.treatment,"");
  assert.equal(canRecordAgronomistReview(buildPhotoDiagnosis(fromAI,"barley",{part:"head"})),false);
  const blurred=buildPhotoDiagnosis({...fromAI,visual_evidence:{...fromAI.visual_evidence,decision:"needs_photo"}},"wheat",{part:"head"});
  assert.equal(canRecordAgronomistReview(blurred),false);
  assert.equal(setAgronomistReview(blurred,true),blurred);
  const review=setAgronomistReview(selected,true,new Date("2026-12-23T00:00:00Z"));
  assert.equal(shouldShowAgronomistGuidance(review),true);
  assert.equal(review.provisional,true);
  assert.equal(review.disease_name,selected.disease_name);
  assert.equal(shouldShowAgronomistGuidance(JSON.parse(JSON.stringify(review))),true);
  assert.equal(shouldShowAgronomistGuidance(setAgronomistReview(review,false)),false);
  assert.equal(shouldShowAgronomistGuidance({...review,agronomistReview:{source:"model",recordedAt:"2026-12-23"}}),false);
});
