// Visual differentiation only; no disease probability is inferred from this check.
export const VISUAL_EVIDENCE_RULES = `
ЗУРГИЙН НОТОЛГОО:
- Өвчин нэрлэхийн өмнө зурагт бодитоор харагдсан шинжийг үнэл. Зураг бүдэг, шинж дутуу, эсвэл боломжит оношуудыг ялгахгүй бол visual_evidence.decision="needs_photo". Тааж нэрлэх, эмчилгээ ба тун өгөхгүй.
- Буудайн навчны бор зэв (Puccinia triticina): навч дээр жигд бус тархсан, тус тусдаа дугуйдуу улбар хүрэн төвгөр. Шар зэв (Puccinia striiformis): навчны судлыг дагасан, хэд хэдэн урт зэрэгцээ эгнээ. Өнгө дангаараа хангалтгүй. Хэдэн ойролцоо төвгөрийг урт эгнээ гэж бүү тооц. Залуу эсвэл хэсэгчлэн харагдсан навчнаас ялгах боломжгүй байж болно.
- Буудайн гуалах нь ихэвчлэн цагаан, гурил мэт өнгөрөөр харагдана. Цагаан өнгөр, хуурай шар толбо эсвэл гялбааг зэвийн өргөгдсөн өнгөт төвгөр гэж бүү үз. rust_sign нь зурагт харагдсан шинжээр pigmented_pustules (өнгө бүхий тод төвгөр), white_powder (цагаан нунтаглаг өнгөр), эсвэл unclear байна. Зэвийн тод төвгөр байхгүй бол rust_candidate=uncertain эсвэл none; цагаан өнгөрөөс дангаар нь зэв бүү сэжиглэ.
- Зураг бүрийг тусад нь ажигла. Хэрэв хоёр зураг хоорондоо зөрчилтэй бол wheat_rust_pattern="unclear". Тархалтын хэв маяг харагдаагүй бол layout_visible=false. Бодитоор харагдаагүй эгнээ, өнгө, хэмжээг бүү зохио.
- Буудайн бор эсвэл шар зэв гэж үзсэн бол rust_candidate-д leaf_rust эсвэл stripe_rust гэж тэмдэглэ. Зэв сэжигтэй боловч төрлийг ялгахгүй бол uncertain. Өөр онош бол none. Зурагнаас харсан шинжийг observation-д товч бич.
- Дараах visual_evidence объектыг JSON-д заавал оруул. "decision" нь candidate эсвэл needs_photo; "wheat_rust_pattern" нь scattered, parallel_stripes, unclear эсвэл not_applicable; "layout_visible" нь JSON boolean; "rust_candidate" нь leaf_rust, stripe_rust, uncertain эсвэл none байна. Нэг л утга сонго.`;

export const VISUAL_EVIDENCE_SCHEMA = '{"decision":"candidate","wheat_rust_pattern":"not_applicable","layout_visible":false,"rust_candidate":"none","rust_sign":"unclear","observation":""}';

function namedWheatRust(prediction) {
  const name = [prediction.disease_name, prediction.pathogen].filter(x => typeof x === "string").join(" ").toLowerCase();
  const leaf = /leaf rust|brown rust|triticina|recondita|навч(?:ин|ны|ийн)\s+(?:бор\s+)?зэв|бор\s+зэв/.test(name);
  const stripe = /stripe rust|yellow rust|striiformis|glumarum|шар\s+зэв|судалт\s+зэв/.test(name);
  if (leaf && stripe) return "uncertain";
  return leaf ? "leaf_rust" : stripe ? "stripe_rust" : null;
}

export function screenDiagnosis(prediction, crop) {
  const evidence = prediction?.visual_evidence;
  const named = namedWheatRust(prediction ?? {});
  const declared = evidence?.rust_candidate;
  const rustCrop = !crop || crop === "wheat";
  const text = String(prediction?.disease_name ?? "").toLowerCase();
  const unspecifiedWheatRust = crop === "wheat" && /зэв|rust/.test(text) && !/ишний\s+зэв|stem rust/.test(text);
  const rust = rustCrop && (named || unspecifiedWheatRust || ["leaf_rust", "stripe_rust", "uncertain"].includes(declared));
  const hasRustSign = evidence?.rust_sign === "pigmented_pustules";
  if (evidence?.decision === "needs_photo") return { status: "needs_photo", rust: Boolean(rust && hasRustSign) };
  // Several fungi cause visually similar powdery mildew on cucumber.
  // A photos-only scan identifies the syndrome, not the fungal species.
  if (crop === "cucumber" && /гуал|powdery mildew/.test(text) &&
      !/хуурмаг|хуурамч|downy|pseudoperonospora/.test(text)) {
    return { status: "syndrome", candidate: "cucumber_powdery_mildew" };
  }
  if (!rust) return { status: "unchanged" };
  if (!hasRustSign) return { status: "needs_photo", rust: false };
  const expectedPattern = named === "leaf_rust" ? "scattered" : named === "stripe_rust" ? "parallel_stripes" : null;
  if (!expectedPattern || named !== declared || evidence?.decision !== "candidate" ||
      evidence.layout_visible !== true || evidence.wheat_rust_pattern !== expectedPattern ||
      typeof evidence.observation !== "string" || !evidence.observation.trim()) {
    return { status: "needs_photo", rust: true };
  }
  return { status: "provisional", candidate: named, observation: evidence.observation.trim() };
}
