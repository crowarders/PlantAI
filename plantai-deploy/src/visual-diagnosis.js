// Visual differentiation only; no disease probability is inferred from this check.
export const VISUAL_EVIDENCE_RULES = `
ЗУРГИЙН НОТОЛГОО:
- Өвчин нэрлэхийн өмнө зурагт бодитоор харагдсан шинжийг үнэл. Зураг бүдэг, шинж дутуу, эсвэл боломжит оношуудыг ялгахгүй бол visual_evidence.decision="needs_photo". Тааж нэрлэх, эмчилгээ ба тун өгөхгүй.
- Буудайн навчны бор зэв (Puccinia triticina): навч дээр жигд бус тархсан, тус тусдаа дугуйдуу улбар хүрэн төвгөр. Шар зэв (Puccinia striiformis): навчны судлыг дагасан, хэд хэдэн урт зэрэгцээ эгнээ. Өнгө дангаараа хангалтгүй. Хэдэн ойролцоо төвгөрийг урт эгнээ гэж бүү тооц. Залуу эсвэл хэсэгчлэн харагдсан навчнаас ялгах боломжгүй байж болно.
- Буудайн гуалах нь ихэвчлэн цагаан, гурил мэт өнгөрөөр харагдана. Цагаан өнгөр, хуурай шар толбо эсвэл гялбааг зэвийн өргөгдсөн өнгөт төвгөр гэж бүү үз. rust_sign нь зурагт харагдсан шинжээр pigmented_pustules (өнгө бүхий тод төвгөр), white_powder (цагаан нунтаглаг өнгөр), эсвэл unclear байна. Зэвийн тод төвгөр байхгүй бол rust_candidate=uncertain эсвэл none; цагаан өнгөрөөс дангаар нь зэв бүү сэжиглэ.
- Ишний зэв: иш эсвэл навчны углуурган дээр эдийг сэтэлсэн, улаан хүрэн, урт, сэмэрхий ирмэгтэй төвгөр бодитоор харагдвал wheat_rust_pattern="stem_ragged". Ижил ургамлын иш бүтнээрээ харагдах зураг болон тухайн төвгөрийн ойрын зураг хоёулаа нотолж байвал stem_rust_two_views=true, rust_candidate="stem_rust". Нэг зураг эсвэл цагаан өнгөр дангаараа хангалтгүй. Зураг л өгсөн бол микроскопоор харсан гэж бүү бич.
- Буудайн түрүүний харуу, түрүүний фузариозыг зөвхөн өнгө, сийрэг байдал эсвэл гэмтлээр нь бүү ялга. Үрийн оронд ил хар, нунтаглаг бөөгнөрөл тод харагдвал wheat_head_pattern="exposed_black_spore_mass". Зөвхөн нүцгэрсэн гол тэнхлэг хангалтгүй. Ногоон түрүүнд хэсэгчлэн цайсан түрүүхэй ба тэдгээр дээр ил харагдах ягаавтар эсвэл улбар туяатай өнгөр хоёул байвал wheat_head_pattern="bleached_spikelets_with_pink_or_orange_growth"; бүтэн түрүү болон яг гэмтсэн түрүүхэйн ойрын зураг хоёрт нийцэж байвал wheat_head_two_views=true. Баримтад хүрэхгүй бол wheat_head_pattern="unclear", decision="needs_photo". Хамаарахгүй бол wheat_head_pattern="not_applicable".
- Зураг бүрийг тусад нь ажигла. Хэрэв хоёр зураг хоорондоо зөрчилтэй бол wheat_rust_pattern="unclear". Тархалтын хэв маяг харагдаагүй бол layout_visible=false. Бодитоор харагдаагүй эгнээ, өнгө, хэмжээг бүү зохио.
- Буудайн бор эсвэл шар зэв гэж үзсэн бол rust_candidate-д leaf_rust эсвэл stripe_rust гэж тэмдэглэ. Зэв сэжигтэй боловч төрлийг ялгахгүй бол uncertain. Өөр онош бол none. Зурагнаас харсан шинжийг observation-д товч бич.
- Алимны цахлайд навчны олив ногооноос хар хүрэн болж бараантах толбо, эсвэл жимсний хуурай барзгар, заримдаа хагарсан толбо нийцнэ. Алимны хүрэн илжрэлд хүрэн ялзарсан талбай дээрх цайвар товруу, заримдаа цагирагласан байрлал илүү нийцнэ. Зөвхөн бор өнгөөр нь ялгахгүй. Хүрэн илжрэл сэжиглэвэл ижил жимсний өөр өнцгийн нэмэлт зураг хүс. Ялгах шинж хоёр өөр өнцөгт харагдсан үед л apple_rot_two_views=true. apple_surface: scab_like, rot_with_cream_tufts, unclear, эсвэл not_applicable. Ялгах шинж байхгүй бол нэмэлт зураг хүс.
- Усан үзмийн навчны цагаан өнгөр дангаараа гуалах, хуурамч гуалалтыг ялгахгүй. Хуурамч гуалахад навчны дээд талын тосорхог шар толбо ба яг тэр хэсгийн ар талын хөвсгөр цагаан өнгөр нийцнэ. Гуалахад жигд бус нунтаглаг саарал-цагаан өнгөр нийцнэ. Нэг талын зурагт таахгүй, нэг навчны дээд ба ар талыг тусад нь хүс. Зураг үнэхээр ижил навчны хоёр тал бол grape_both_sides=true. grape_pattern нь grape_downy_matching_sides, grape_powdery_pattern, эсвэл unclear байна.
- Сонгины харуу ба хүзүүвчийн илжрэлийг хар өнгөөр нь бүү ялга. Харуу: навч эсвэл махлаг хайрсан дээр нарийн, урт, хөө мэт хар судал тод харагдвал onion_pattern="smut_streaks". Харуу гэж нэрлэхийн тулд ижил сонгины бүтэн зураг болон тэр судлыг тод харуулсан ойрын зураг тусдаа байх хэрэгтэй. Үүнийг үнэхээр харж байвал onion_smut_two_views=true. Хүзүүвчийн илжрэл: ялзрал хүзүүнээс эхэлж хайрсны завсар тархсан нь тод бөгөөд саарал хөгц эсвэл бөөгнөрсөн хар мөхлөг харагдвал onion_pattern="neck_centered_rot". Зөвхөн харласан хүзүү, дан хар мөхлөг, эсвэл зургийн өнцгөөс болж гэмтэл хаанаас эхэлснийг ялгахгүй бол onion_pattern="unclear", decision="needs_photo". Сонгинод хамаарахгүй бол onion_pattern="not_applicable". Зурагт харагдаагүй шинж болон үүсгэгчийн зүйлийг баталж бичихгүй.
- Төмсний борлосон, унжсан, хатсан навч дангаараа фитофтор эсвэл цагирган илжрэлийг ялгахгүй. Ижил навчны дээд ба ар талын тусдаа зурагт жигд бус усархаг толбо болон яг тухайн толбоны ар талын захын цагаан өнгөр хоёулаа бодитоор харагдвал potato_pattern="late_blight_leaf_pair". Булцууны огтлолын дамжуулах эд дагасан шаргал хүрэн цагираг харагдвал potato_pattern="tuber_vascular_ring" гэж тэмдэглэ. Эргэлзээтэй эсвэл ганц навчны зураг бол potato_pattern="unclear", decision="needs_photo". Өөр таримал, өөр өвчний хувьд potato_pattern="not_applicable". Шинж тэмдгээс үүсгэгчийн зүйлийг батлахгүй.
- Дараах visual_evidence объектыг JSON-д заавал оруул. "decision" нь candidate эсвэл needs_photo; "wheat_rust_pattern" нь scattered, parallel_stripes, stem_ragged, unclear эсвэл not_applicable; "layout_visible" болон "stem_rust_two_views" нь JSON boolean; "rust_candidate" нь leaf_rust, stripe_rust, stem_rust, uncertain эсвэл none байна. Нэг л утга сонго.`;

export const VISUAL_EVIDENCE_SCHEMA = '{"decision":"candidate","wheat_rust_pattern":"not_applicable","layout_visible":false,"rust_candidate":"none","rust_sign":"unclear","stem_rust_two_views":false,"wheat_head_pattern":"not_applicable","wheat_head_two_views":false,"apple_surface":"not_applicable","apple_rot_two_views":false,"grape_both_sides":false,"grape_pattern":"unclear","onion_pattern":"not_applicable","onion_smut_two_views":false,"potato_pattern":"not_applicable","observation":""}';

export function normalizeDiagnosticType(type, pathogen) {
  // UMN Extension, Clubroot: https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/yard-and-garden-problems/clubroot
  return /^plasmodiophora\s+brassicae\s*\.?$/i.test(String(pathogen ?? "").trim()) ? "protist" : type;
}

function namedWheatRust(prediction) {
  const name = [prediction.disease_name, prediction.pathogen].filter(x => typeof x === "string").join(" ").toLowerCase();
  const leaf = /leaf rust|brown rust|triticina|recondita|навч(?:ин|ны|ийн)\s+(?:бор\s+)?зэв|бор\s+зэв/.test(name);
  const stripe = /stripe rust|yellow rust|striiformis|glumarum|шар\s+зэв|судалт\s+зэв/.test(name);
  const stem = /stem\s+rust|black\s+rust|puccinia\s+graminis|ишний\s+зэв/.test(name);
  if ([leaf, stripe, stem].filter(Boolean).length > 1) return "uncertain";
  return leaf ? "leaf_rust" : stripe ? "stripe_rust" : stem ? "stem_rust" : null;
}

export function screenDiagnosis(prediction, crop, { distinctPhotos = 1 } = {}) {
  const evidence = prediction?.visual_evidence;
  const named = namedWheatRust(prediction ?? {});
  const declared = evidence?.rust_candidate;
  const rustCrop = !crop || crop === "wheat";
  const text = String(prediction?.disease_name ?? "").toLowerCase();
  const unspecifiedWheatRust = crop === "wheat" && /зэв|rust/.test(text);
  const rust = rustCrop && (named || unspecifiedWheatRust || ["leaf_rust", "stripe_rust", "stem_rust", "uncertain"].includes(declared));
  const hasRustSign = evidence?.rust_sign === "pigmented_pustules";
  if (rustCrop && (named === "stem_rust" || declared === "stem_rust")) {
    const observation = typeof evidence?.observation === "string" ? evidence.observation.trim() : "";
    if (distinctPhotos < 2 || named !== "stem_rust" || declared !== "stem_rust" ||
        !hasRustSign || evidence.decision !== "candidate" || evidence.stem_rust_two_views !== true ||
        evidence.layout_visible !== true || evidence.wheat_rust_pattern !== "stem_ragged" || !observation) {
      return { status:"needs_photo", rust:false, followUp:"wheat_stem_views" };
    }
    return { status:"syndrome", candidate:"wheat_stem_rust", observation };
  }
  if (rustCrop) {
    const terms = (text + " " + String(prediction?.pathogen ?? "")).toLowerCase();
    const looseSmut = /loose.sm[uü]t|ustilago\s+tritici|сул\s+харуу|тоост\s+харуу|тоосон\s+харуу|тоосорхог\s+харуу|түрүүний\s+харуу/.test(terms);
    const headBlight = /fusarium head blight|fusarium ear blight|scab of wheat|түрүү(?:ний|н)\s+фузариоз|фузариоз.*түрүү/.test(terms);
    if (looseSmut || headBlight) {
      const observation = typeof evidence?.observation === "string" ? evidence.observation.trim() : "";
      const expected = looseSmut ? "exposed_black_spore_mass" : "bleached_spikelets_with_pink_or_orange_growth";
      if (looseSmut === headBlight || evidence?.decision !== "candidate" ||
          evidence.wheat_head_pattern !== expected || !observation ||
          (headBlight && (distinctPhotos < 2 || evidence.wheat_head_two_views !== true))) {
        return {status:"needs_photo",rust:false,followUp:"wheat_head_views"};
      }
      return {status:"syndrome",candidate:looseSmut?"wheat_loose_smut":"wheat_head_blight",observation};
    }
  }
  if (crop === "potato") {
    const terms = (text + " " + String(prediction?.pathogen ?? "")).toLowerCase();
    const late = /фитофтор|phytophthora\s+infestans|late blight|хожуу\s+хяр/.test(terms);
    const ring = /цагираг\S*\s+илжрэл|ring rot|sepedonic/.test(terms);
    if (late || ring || (evidence?.decision === "needs_photo" && evidence.potato_pattern === "unclear")) {
      const pattern = late !== ring ? (late ? "late_blight_leaf_pair" : "tuber_vascular_ring") : null;
      const observation = typeof evidence?.observation === "string" ? evidence.observation.trim() : "";
      if (!pattern || evidence?.decision !== "candidate" || evidence.potato_pattern !== pattern || !observation ||
          (late && distinctPhotos < 2)) {
        return {status:"needs_photo",rust:false,followUp:"potato_leaf_and_tuber"};
      }
      return {status:"syndrome",candidate:late?"potato_late_blight":"potato_ring_rot",observation};
    }
  }
  if (crop === "onion") {
    const terms = (text + " " + String(prediction?.pathogen ?? "")).toLowerCase();
    const smut = /харуу|smut|urocystis/.test(terms);
    const neckRot = /хүзүү(?:вч)?(?:ийн|ний)?\s+илжрэл|neck rot|botrytis (?:allii|aclada)/.test(terms);
    if (smut || neckRot || (evidence?.decision === "needs_photo" && evidence.onion_pattern === "unclear")) {
      const pattern = smut !== neckRot ? (smut ? "smut_streaks" : "neck_centered_rot") : null;
      const observation = typeof evidence?.observation === "string" ? evidence.observation.trim() : "";
      if (!pattern || evidence?.decision !== "candidate" || evidence.onion_pattern !== pattern || !observation ||
          (smut && (distinctPhotos < 2 || evidence.onion_smut_two_views !== true))) {
        return {status:"needs_photo",rust:false,followUp:"onion_neck_and_leaf"};
      }
      return {status:"syndrome",candidate:smut ? "onion_smut" : "onion_neck_rot",observation};
    }
  }
  if (crop === "grape" && /гуал|mildew|plasmopara|erysiphe|uncinula/.test(text+" "+String(prediction?.pathogen??"").toLowerCase())) {
    const downy=/хуурмаг|хуурамч|downy|plasmopara/.test(text+" "+String(prediction?.pathogen??"").toLowerCase());
    const pattern=downy?"grape_downy_matching_sides":"grape_powdery_pattern";
    if (distinctPhotos<2 || evidence?.decision!=="candidate" || evidence.grape_both_sides!==true ||
        evidence.grape_pattern!==pattern || typeof evidence.observation!=="string" || !evidence.observation.trim()) {
      return {status:"needs_photo",rust:false,followUp:"grape_leaf_sides"};
    }
    return {status:"syndrome",candidate:downy?"grape_downy":"grape_powdery",observation:evidence.observation.trim()};
  }
  if (evidence?.decision === "needs_photo") return { status: "needs_photo", rust: Boolean(rust && hasRustSign) };
  // Several fungi cause visually similar powdery mildew on cucumber.
  // A photos-only scan identifies the syndrome, not the fungal species.
  if (crop === "cucumber" && /гуал|powdery mildew/.test(text) &&
      !/хуурмаг|хуурамч|downy|pseudoperonospora/.test(text)) {
    return { status: "syndrome", candidate: "cucumber_powdery_mildew" };
  }
  if (crop === "apple") {
    const appleTerms = (text+" "+String(prediction?.pathogen??"")).toLowerCase();
    const scab = /цахлай|apple scab|venturia inaequalis/.test(appleTerms);
    const rot = /хүрэн\s+илжрэл|brown rot|monilinia/.test(appleTerms);
    if (scab || rot) {
      const mark = scab&&!rot?"scab_like":rot&&!scab?"rot_with_cream_tufts":null;
      if (rot && (distinctPhotos<2 || evidence?.apple_rot_two_views!==true)) return {status:"needs_photo",rust:false};
      if (!mark || evidence?.decision!=="candidate" || evidence.apple_surface!==mark ||
          typeof evidence.observation!=="string" || !evidence.observation.trim()) {
        return {status:"needs_photo",rust:false};
      }
      return {status:"syndrome",candidate:scab?"apple_scab":"apple_brown_rot",observation:evidence.observation.trim()};
    }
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
