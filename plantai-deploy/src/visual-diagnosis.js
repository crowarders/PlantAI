// Visual differentiation only; no disease probability is inferred from this check.
export const VISUAL_EVIDENCE_RULES = `
ЗУРГИЙН НОТОЛГОО:
- Эхлээд үндсэн зурагт ажиглагдсан гэмтэл яг аль хэсэгт байгааг photo_part-д тэмдэглэ. Зөвшөөрөгдөх утгууд: leaf (навч), head (түрүү эсвэл үр), stem (иш), stem_base (ишний уг), root (үндэс), fruit (жимс), tuber (булцуу), bulb (сонгины булцуу), whole (бүтэн ургамал, хэсэг ялгарахгүй), unclear. Бүтэн ургамлын дотор тод харагдах гэмтсэн хэсгийг whole биш тухайн хэсгээр нь тэмдэглэ. Хэрэглэгчийн сонгосон хэсгийг зөвхөн санамж гэж үз; зурагт харагдахгүй хэсгийг харсан гэж бүү бич. Өвчин нэрлэхэд хүрэлцэхүйц ялгах шинжийг observation-д бич. Хэрэглэгчийн сонголт, зураг хоёр зөрвөл эсвэл өвчнийг ялгах тодорхой шинж байхгүй бол decision="needs_photo".
- Хувь, талбайн хүндийн үнэлгээ, эмчилгээ, бэлдмэл, тун бүү гарга. Харагдах гэмтэлгүй бол decision="no_visible_symptoms" гэж тэмдэглэ; эрүүл гэдгийг баталсан мэт бүү тайлбарла.
- Өвчин нэрлэхийн өмнө зурагт бодитоор харагдсан шинжийг үнэл. Зураг бүдэг, шинж дутуу, эсвэл боломжит оношуудыг ялгахгүй бол visual_evidence.decision="needs_photo". Тааж нэрлэх, эмчилгээ ба тун өгөхгүй.
- Буудайн навчны бор зэв (Puccinia triticina): навч дээр жигд бус тархсан, тус тусдаа дугуйдуу улбар хүрэн төвгөр. Шар зэв (Puccinia striiformis): навчны судлыг дагасан, хэд хэдэн урт зэрэгцээ эгнээ. Өнгө дангаараа хангалтгүй. Хэдэн ойролцоо төвгөрийг урт эгнээ гэж бүү тооц. Залуу эсвэл хэсэгчлэн харагдсан навчнаас ялгах боломжгүй байж болно.
- Буудайн гуалах нь ихэвчлэн цагаан, гурил мэт өнгөрөөр харагдана. Цагаан өнгөр, хуурай шар толбо эсвэл гялбааг зэвийн өргөгдсөн өнгөт төвгөр гэж бүү үз. rust_sign нь зурагт харагдсан шинжээр pigmented_pustules (өнгө бүхий тод төвгөр), white_powder (цагаан нунтаглаг өнгөр), эсвэл unclear байна. Зэвийн тод төвгөр байхгүй бол rust_candidate=uncertain эсвэл none; цагаан өнгөрөөс дангаар нь зэв бүү сэжиглэ.
- Ишний зэв: иш эсвэл навчны углуурган дээр эдийг сэтэлсэн, улаан хүрэн, урт, сэмэрхий ирмэгтэй төвгөр бодитоор харагдвал wheat_rust_pattern="stem_ragged". Ижил ургамлын иш бүтнээрээ харагдах зураг болон тухайн төвгөрийн ойрын зураг хоёулаа нотолж байвал stem_rust_two_views=true, rust_candidate="stem_rust". Нэг зураг эсвэл цагаан өнгөр дангаараа хангалтгүй. Зураг л өгсөн бол микроскопоор харсан гэж бүү бич.
- Буудайн тоост харуу (loose smut): түрүүхэйн хэвийн бүтэц, үрийн оронд ил хар, нунтаглаг бөөгнөрөл тод харагдвал wheat_head_pattern="exposed_black_spore_mass", rust_candidate="none". Ялгах шинж нэг зурагт тод бол decision="candidate"; хоёр дахь зураг заавал хэрэггүй. Зөвхөн нүцгэрсэн гол тэнхлэг хангалтгүй.
- Хар бөөгнөрөл нь хэвээр байгаа хайрсны завсар, тус тусын түрүүхэй дотор байвал wheat_head_pattern="dark_material_inside_glumes". Үүнийг ил нунтаглаг бөөгнөрөлтэй андуурч тоост харуу гэж бүү нэрлэ. Хатуу эсвэл давжаа харууг зөвхөн ийм зурагнаас ялгаж батлахгүй. Энэ тохиолдолд decision="needs_photo" байсан ч ажиглалтаа observation-д бич. Зөвхөн гадарга дээрх хар өнгөр, бүдэг толбо, эсвэл харанхуй сүүдэр энэ шинж биш.
- Буудайн түрүүний фузариоз: ногоон түрүүнд хэсэгчлэн цайсан түрүүхэй ба тэдгээр дээр ил харагдах ягаавтар эсвэл улбар туяатай өнгөр хоёул байвал wheat_head_pattern="bleached_spikelets_with_pink_or_orange_growth"; бүтэн түрүү болон яг гэмтсэн түрүүхэйн ойрын зураг хоёрт нийцэж байвал wheat_head_two_views=true. Аль ч ялгах шинж хангалтгүй бол wheat_head_pattern="unclear", decision="needs_photo". Хамаарахгүй бол wheat_head_pattern="not_applicable".
- Зураг бүрийг тусад нь ажигла. Хэрэв хоёр зураг хоорондоо зөрчилтэй бол wheat_rust_pattern="unclear". Тархалтын хэв маяг харагдаагүй бол layout_visible=false. Бодитоор харагдаагүй эгнээ, өнгө, хэмжээг бүү зохио.
- Буудайн бор эсвэл шар зэв гэж үзсэн бол rust_candidate-д leaf_rust эсвэл stripe_rust гэж тэмдэглэ. Зэв сэжигтэй боловч төрлийг ялгахгүй бол uncertain. Өөр онош бол none. Зурагнаас харсан шинжийг observation-д товч бич.
- Алимны цахлайд навчны олив ногооноос хар хүрэн болж бараантах толбо, эсвэл жимсний хуурай барзгар, заримдаа хагарсан толбо нийцнэ. Алимны хүрэн илжрэлд хүрэн ялзарсан талбай дээрх цайвар товруу, заримдаа цагирагласан байрлал илүү нийцнэ. Зөвхөн бор өнгөөр нь ялгахгүй. Хүрэн илжрэл сэжиглэвэл ижил жимсний өөр өнцгийн нэмэлт зураг хүс. Ялгах шинж хоёр өөр өнцөгт харагдсан үед л apple_rot_two_views=true. apple_surface: scab_like, rot_with_cream_tufts, unclear, эсвэл not_applicable. Ялгах шинж байхгүй бол нэмэлт зураг хүс.
- Алимны жимсэн дээр цахлай, хүрэн илжрэлийг нэг өнцгөөс бүү нэрлэ. Ижил жимсний бүтэн болон гэмтсэн хэсгийн өөр зурагт ялгах шинж нийцвэл apple_fruit_two_views=true.
- Луувангийн цагаан ялзралын хөвөн мэт цагаан ургалт, хар хатуу склероци; саарал ялзралын саарал тоосорхог хөгцөрхөг ургалт хоёрыг өнгөөр дангаар ялгахгүй. Тусдаа хоёр өөр зурагт нийцвэл carrot_mold_two_views=true бөгөөд carrot_mold_pattern нь white_cotton_black_sclerotia эсвэл gray_sporulation; тодорхойгүй бол unclear.
- Лоолийн жимсний оройн илжрэл: ишний эсрэг буюу цэцгийн үзүүрийн хавтгай хонхойсон хар хүрэн хэсэг. Альтернариозын жимсний гэмтэл ишний үзүүрээс эхэлж болох тул байршлыг хоёуланг нь харуулсан тусдаа зураггүй үед таахгүй. tomato_fruit_pattern нь blossom_end_sunken эсвэл stem_end_lesion, эсвэл unclear; хоёуланг харсан бол tomato_fruit_two_views=true.
- Байцааны Olpidium brassicae-ийн хар хөлийн үүсгэгчийг энгийн зурагнаас батлахгүй; ижил шинжтэй бусад үрслэгийн өвчнөөс лабораториор ялгана. Phoma blackleg-ийг Olpidium гэж бүү солих.
- Усан үзмийн навчны цагаан өнгөр дангаараа гуалах, хуурамч гуалалтыг ялгахгүй. Хуурамч гуалахад навчны дээд талын тосорхог шар толбо ба яг тэр хэсгийн ар талын хөвсгөр цагаан өнгөр нийцнэ. Гуалахад жигд бус нунтаглаг саарал-цагаан өнгөр нийцнэ. Нэг талын зурагт таахгүй, нэг навчны дээд ба ар талыг тусад нь хүс. Зураг үнэхээр ижил навчны хоёр тал бол grape_both_sides=true. grape_pattern нь grape_downy_matching_sides, grape_powdery_pattern, эсвэл unclear байна.
- Арвайн торон ба хүрээт толбожилт: толбоны дотор уртааш болон хөндлөн огтлолцсон бараан зураас тод байвал barley_leaf_pattern="intersecting_net", цайвар саарал голтой тод хүрэн захтай толбо байвал "pale_center_dark_margin". Ижил навчийг бүтнээр нь болон тусдаа зурагтаар толбоны ойрын хэсгийг харуулж, ялгах шинж хоёуланд нь нийцсэн үед л barley_two_views=true. Хоёр өөр хэв маяг давхцсан бол unclear, barley_two_views=false, decision="needs_photo". Нэг зурагт торлог мэт харагдах нь дангаараа аль нэгийг нэрлэхэд хүрэлцэхгүй.
- Төмсний булцууны цагираг эсвэл нуман үхжил нь дангаараа энгийн цахлай биш. potato_surface_pattern="rings_or_arcs" үед вирус зэрэг шалтгааныг лабораториор ялгах; тус тусдаа жигд бус үйсэн мэт барзгар хонхор/товгор тод харагдвал "irregular_corky_lesions"; эргэлзвэл unclear.
- Рапсын жинхэнэ, хуурамч хөгцийг зөвхөн цагаан өнгөрөөр ялгахгүй. Хуурамч хөгц: ижил навчны дээд талын шаргал толботой яг тохирсон доод талын цайвар хөгц хоёр зурагт тод байвал rapeseed_mildew_pattern="downy_matching_sides"; жинхэнэ хөгц: навчны хоёр гадаргуу эсвэл навч ба ишний цагаан нунтаглаг өнгөр хоёр өөр зурагт тод нийцвэл rapeseed_mildew_pattern="powdery_surface_growth". Хоёр өөр зурагт үнэхээр ялгах шинж харагдсан бол rapeseed_mildew_two_views=true. Дан нэг зураг, өнгө, шарлалт дангаараа хангалтгүй; rapeseed_mildew_pattern="unclear", decision="needs_photo". Хамаарахгүй бол not_applicable.
- Сонгины харуу ба хүзүүвчийн илжрэлийг хар өнгөөр нь бүү ялга. Харуу: навч эсвэл махлаг хайрсан дээр нарийн, урт, хөө мэт хар судал тод харагдвал onion_pattern="smut_streaks". Харуу гэж нэрлэхийн тулд ижил сонгины бүтэн зураг болон тэр судлыг тод харуулсан ойрын зураг тусдаа байх хэрэгтэй. Үүнийг үнэхээр харж байвал onion_smut_two_views=true. Хүзүүвчийн илжрэл: ялзрал хүзүүнээс эхэлж хайрсны завсар тархсан нь тод бөгөөд саарал хөгц эсвэл бөөгнөрсөн хар мөхлөг харагдвал onion_pattern="neck_centered_rot". Зөвхөн харласан хүзүү, дан хар мөхлөг, эсвэл зургийн өнцгөөс болж гэмтэл хаанаас эхэлснийг ялгахгүй бол onion_pattern="unclear", decision="needs_photo". Сонгинод хамаарахгүй бол onion_pattern="not_applicable". Зурагт харагдаагүй шинж болон үүсгэгчийн зүйлийг баталж бичихгүй.
- Төмсний борлосон, унжсан, хатсан навч дангаараа фитофтор эсвэл цагирган илжрэлийг ялгахгүй. Ижил навчны дээд ба ар талын тусдаа зурагт жигд бус усархаг толбо болон яг тухайн толбоны ар талын захын цагаан өнгөр хоёулаа бодитоор харагдвал potato_pattern="late_blight_leaf_pair". Булцууны огтлолын дамжуулах эд дагасан шаргал хүрэн цагираг харагдвал potato_pattern="tuber_vascular_ring" гэж тэмдэглэ. Эргэлзээтэй эсвэл ганц навчны зураг бол potato_pattern="unclear", decision="needs_photo". Өөр таримал, өөр өвчний хувьд potato_pattern="not_applicable". Шинж тэмдгээс үүсгэгчийн зүйлийг батлахгүй.
- Дараах visual_evidence объектыг JSON-д заавал оруул. "decision" нь candidate, no_visible_symptoms эсвэл needs_photo; "wheat_rust_pattern" нь scattered, parallel_stripes, stem_ragged, unclear эсвэл not_applicable; "layout_visible" болон "stem_rust_two_views" нь JSON boolean; "rust_candidate" нь leaf_rust, stripe_rust, stem_rust, uncertain эсвэл none байна. Нэг л утга сонго.`;

export const VISUAL_EVIDENCE_SCHEMA = '{"decision":"needs_photo","photo_part":"unclear","wheat_rust_pattern":"not_applicable","layout_visible":false,"rust_candidate":"none","rust_sign":"unclear","stem_rust_two_views":false,"wheat_head_pattern":"not_applicable","wheat_head_two_views":false,"apple_surface":"not_applicable","apple_rot_two_views":false,"apple_fruit_two_views":false,"carrot_mold_pattern":"not_applicable","carrot_mold_two_views":false,"tomato_fruit_pattern":"not_applicable","tomato_fruit_two_views":false,"grape_both_sides":false,"grape_pattern":"unclear","onion_pattern":"not_applicable","onion_smut_two_views":false,"potato_pattern":"not_applicable","barley_leaf_pattern":"not_applicable","barley_two_views":false,"potato_surface_pattern":"not_applicable","rapeseed_mildew_pattern":"not_applicable","rapeseed_mildew_two_views":false,"observation":""}';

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
    const looseSmut = /loose.sm[uü]t|ustilago\s+tritici|сул\s+харуу|тоост\s+харуу|тоосон\s+харуу|тоосорхог\s+харуу/.test(terms);
    const unspecifiedHeadSmut = /түрүүний\s+харуу/.test(terms) && !/tilletia|хатуу\s+харуу|давжаа\s+харуу|битүү\s+харуу/.test(terms);
    const headBlight = /fusarium head blight|fusarium ear blight|scab of wheat|түрүү(?:ний|н)\s+фузариоз|фузариоз.*түрүү/.test(terms);
    if (unspecifiedHeadSmut && !looseSmut && !headBlight) {
      return {status:"needs_photo",rust:false,followUp:"wheat_head_views"};
    }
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
    const commonScab = /энгийн\s+цахлай|common scab|streptomyces scab/.test(terms);
    if (evidence?.photo_part === "tuber" && evidence?.potato_surface_pattern === "rings_or_arcs") return {status:"needs_photo",rust:false,followUp:"potato_surface_ring"};
    if (commonScab && (evidence?.photo_part !== "tuber" || evidence.potato_surface_pattern !== "irregular_corky_lesions" || evidence.decision !== "candidate")) return {status:"needs_photo",rust:false,followUp:"potato_surface_ring"};
    if (late || ring) {
      const pattern = late !== ring ? (late ? "late_blight_leaf_pair" : "tuber_vascular_ring") : null;
      const observation = typeof evidence?.observation === "string" ? evidence.observation.trim() : "";
      if (!pattern || evidence?.decision !== "candidate" || evidence.potato_pattern !== pattern || !observation ||
          (late && distinctPhotos < 2)) {
        return {status:"needs_photo",rust:false,followUp:ring&&evidence?.photo_part==="tuber"?"potato_tuber_detail":"potato_leaf_and_tuber"};
      }
      return {status:"syndrome",candidate:late?"potato_late_blight":"potato_ring_rot",observation};
    }
  }
  if (crop === "onion") {
    const terms = (text + " " + String(prediction?.pathogen ?? "")).toLowerCase();
    const smut = /харуу|smut|urocystis/.test(terms);
    const neckRot = /хүзүү(?:вч)?(?:ийн|ний)?\s+илжрэл|neck rot|botrytis (?:allii|aclada)/.test(terms);
    if (smut || neckRot || ["smut_streaks","neck_centered_rot"].includes(evidence?.onion_pattern)) {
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
  if (crop === "cabbage" && /olpidium|хар\s+хөл|black[ -]?leg/.test(text+" "+String(prediction?.pathogen??"").toLowerCase())) {
    return {status:"needs_photo",rust:false,followUp:"cabbage_collar_lab"};
  }
  if (crop === "carrot") {
    const terms=text+" "+String(prediction?.pathogen??"").toLowerCase();
    const white=/цагаан\s+ялзрал|white mold|sclerotinia/.test(terms);
    const gray=/саарал\s+ялзрал|gr[ae]y mold|botrytis/.test(terms);
    if (white || gray || (evidence?.decision==="needs_photo" && /хөвсгөр|хөгц|өнгөөр|өнгөр/.test(String(evidence?.observation??"")))) {
      const mark=white!==gray?(white?"white_cotton_black_sclerotia":"gray_sporulation"):null;
      if (!mark || distinctPhotos<2 || evidence?.decision!=="candidate" || evidence.carrot_mold_two_views!==true||evidence.carrot_mold_pattern!==mark||typeof evidence.observation!=="string"||!evidence.observation.trim()) return {status:"needs_photo",rust:false,followUp:"carrot_mold_views"};
      return {status:"syndrome",candidate:white?"carrot_white_mold":"carrot_gray_mold",observation:evidence.observation.trim()};
    }
  }
  if (crop === "tomato" && evidence?.photo_part==="fruit") {
    const terms=text+" "+String(prediction?.pathogen??"").toLowerCase();
    const blossom=/оройн\s+илжрэл|blossom.end.rot/.test(terms);
    const early=/альтернариоз|alternaria|early blight/.test(terms);
    if (blossom||early || (evidence.decision==="needs_photo" && /толбо|харласан|хонхой/.test(String(evidence.observation??"")))) {
      const mark=blossom!==early?(blossom?"blossom_end_sunken":"stem_end_lesion"):null;
      if (!mark || distinctPhotos<2 || evidence.decision!=="candidate"||evidence.tomato_fruit_two_views!==true || evidence.tomato_fruit_pattern!==mark || typeof evidence.observation!=="string"||!evidence.observation.trim()) return {status:"needs_photo",rust:false,followUp:"tomato_fruit_ends"};
      return {status:"syndrome",candidate:blossom?"tomato_blossom_end":"tomato_early_blight",observation:evidence.observation.trim()};
    }
  }
  if (crop === "barley") {
    const terms=text+" "+String(prediction?.pathogen??"").toLowerCase();
    const net=/торон\s+толбожилт|net blotch|pyrenophora teres/.test(terms);
    const scald=/хүрээт\s+толбожилт|scald|rhynchosporium/.test(terms);
    if (net || scald) {
      const mark=net!==scald?(net?"intersecting_net":"pale_center_dark_margin"):null;
      if (!mark || distinctPhotos < 2 || evidence?.photo_part!=="leaf" || evidence.decision!=="candidate" || evidence.barley_two_views!==true || evidence.barley_leaf_pattern!==mark || typeof evidence.observation!=="string" || !evidence.observation.trim())
        return {status:"needs_photo",rust:false,followUp:"barley_leaf_detail"};
      return {status:"syndrome",candidate:net?"barley_net_blotch":"barley_scald",observation:evidence.observation.trim()};
    }
  }
  if (crop === "rapeseed") {
    const terms = text + " " + String(prediction?.pathogen ?? "").toLowerCase();
    const downy = /хуурмаг|хуурамч|downy mildew|hyaloperonospora|peronospora/.test(terms);
    const powdery = /жинхэнэ\s+хөгц|powdery mildew|erysiphe/.test(terms);
    const pattern = evidence?.rapeseed_mildew_pattern;
    if (downy || powdery || ["downy_matching_sides","powdery_surface_growth","unclear"].includes(pattern)) {
      const expected = downy !== powdery ? (downy ? "downy_matching_sides" : "powdery_surface_growth") : null;
      if (!expected || distinctPhotos < 2 || evidence?.decision !== "candidate" ||
          evidence.rapeseed_mildew_two_views !== true || pattern !== expected ||
          typeof evidence.observation !== "string" || !evidence.observation.trim()) {
        return {status:"needs_photo",rust:false,followUp:"rapeseed_mildew_views"};
      }
      return {status:"syndrome",candidate:downy?"rapeseed_downy":"rapeseed_powdery",observation:evidence.observation.trim()};
    }
  }
  if (rustCrop && hasRustSign && evidence?.wheat_rust_pattern === "stem_ragged" && ["stem","stem_base"].includes(evidence.photo_part)) {
    return {status:"needs_photo",rust:false,followUp:"wheat_stem_views"};
  }
  if (crop==="apple" && evidence?.photo_part==="fruit" && evidence.decision==="needs_photo" && /толбо|илжрэл|товруу|гэмт/.test(String(evidence.observation??""))) return {status:"needs_photo",rust:false,followUp:"apple_fruit_views"};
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
      if(scab && evidence?.photo_part==="fruit" && (distinctPhotos<2 || evidence.apple_fruit_two_views!==true)) return {status:"needs_photo",rust:false,followUp:"apple_fruit_views"};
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


export const PHOTO_PARTS = Object.freeze({
  leaf:"Навч", head:"Түрүү эсвэл үр", stem:"Иш", stem_base:"Ишний уг",
  root:"Үндэс", fruit:"Жимс", tuber:"Булцуу (төмс)", bulb:"Сонгины булцуу",
  whole:"Бүтэн ургамал", unclear:"Сайн мэдэхгүй"
});

const photoLabels = Object.freeze({
  carrot_white_mold:"Луувангийн цагаан ялзрал",carrot_gray_mold:"Луувангийн саарал ялзрал",tomato_blossom_end:"Лоолийн оройн илжрэл",tomato_early_blight:"Лоолийн альтернариоз",
  leaf_rust:"Буудайн навчны бор зэв", stripe_rust:"Буудайн шар зэв",
  wheat_stem_rust:"Буудайн ишний зэв", wheat_loose_smut:"Буудайн тоост харуу",
  wheat_head_blight:"Буудайн түрүүний фузариоз", barley_net_blotch:"Арвайн торон толбожилт", barley_scald:"Арвайн хүрээт толбожилт", rapeseed_downy:"Рапсын хуурамч хөгц", rapeseed_powdery:"Рапсын жинхэнэ хөгц", cucumber_powdery_mildew:"Хэмхийн гуалах",
  apple_scab:"Алимны цахлай", apple_brown_rot:"Алимны хүрэн илжрэл",
  grape_downy:"Усан үзмийн хуурамч гуалах", grape_powdery:"Усан үзмийн гуалах",
  onion_smut:"Сонгины харуу", onion_neck_rot:"Сонгины хүзүүвчийн илжрэл",
  potato_late_blight:"Төмсний фитофтор", potato_ring_rot:"Төмсний цагирган илжрэл"
});

const photoResult = (data) => ({pathogen:"",severity:null,confidence:0,treatment:"",prevention:"",details:"",...data});
const photoGuidance = Object.freeze({
  default:["Өвчнүүдийг ялгах шинж энэ зурагт хангалттай тод харагдахгүй байна.","Гэмтсэн хэсгийг өдрийн гэрэлд ойроос аваад нэмээрэй."],
  part_unclear:["Гэмтэл ургамлын аль хэсэгт байгааг энэ зургаас ялгаж чадсангүй.","Навч, иш эсвэл түрүү зэрэг гэмтсэн хэсгийг бүтнээр нь харуулсан зураг нэмээрэй."],
  part_mismatch:["Сонгосон хэсэг зурагт харагдаж буй хэсэгтэй тохирохгүй байна.","Зурагт байгаа хэсгийг сонгоод одоогийн зургаараа дахин шалгаарай."],
  no_visible_symptoms:["Энэ зурагт гэмтлийн тод шинж харагдсангүй. Энэ нь ургамал эрүүл гэсэн баталгаа биш.","Гэмтэл өөр хэсэгт байвал зөвхөн тэр хэсгийг ойроос авч нэмээрэй."],
  rust:["Зэвийн төрөл ялгахад толбоны байрлал, эгнээ тод харагдах хэрэгтэй.","Ижил навчийг үзүүрээс уг хүртэл цэвэр гэрэлд харуулсан зураг нэмээрэй."],
  wheat_head_views:["Түрүүний өнгө дангаараа өвчнийг ялгахад хүрэлцэхгүй байна.","Ижил түрүүний гэмтсэн хэсгийг ойроос аваарай. Бүтэн түрүү зурагт байхгүй бол тэр өнцгийг бас нэмээрэй."],
  wheat_glume_detail:["Харласан хэсэг хэвээр байгаа хайрсны дотор байна. Энэ нь тоост харууны сонгодог шинж биш. Хатуу харуу зэрэг өөр шалтгаан байж болох ч энэ зургаар батлахгүй.","Гэмтсэн үрийн ойрын зураг байгаа бол нэмээрэй. Ижил зургийг дахин оруулах шаардлагагүй."],
  wheat_stem_views:["Ишний зэвийг ялгахын тулд гэмтэл иш эсвэл навчны углуурганд, ямар хэлбэртэй байгааг харах хэрэгтэй.","Ижил ишийг бүтнээр нь, дараа нь гэмтсэн хэсгийг ойроос аваарай."],
  cabbage_collar_lab:["Үрслэгийн ишний уг харлах нь олон үүсгэгчтэй. Olpidium болон бусад үүсгэгчийг зөвхөн зургаар батлахгүй.","Үндэс, ишний угийг бүтнээр ойроос харуулж, дээжийг ургамал хамгааллын мэргэжлийн лабораторид шинжлүүлнэ үү."],
  carrot_mold_views:["Цагаан ба саарал хөгцний өнгө төстэй тул өнгөөр дангаар ялгахгүй.","Ижил үндэсний бүтэн болон хөгцний ойрын зураг авч, үүсгэгчийг шаардлагатай бол лабораториор баталгаажуулна уу."],
  tomato_fruit_ends:["Жимсний хар хонхор толбыг зөвхөн харагдсан өнгөөр ялгахгүй. Ишний ба цэцгийн үзүүрийг ялгах шаардлагатай.","Ижил жимсний ишний үзүүр болон эсрэг цэцгийн үзүүрийн зураг нэмээрэй."],
  apple_fruit_views:["Хуурай барзгар хэсэг нь цахлай болон бусад гэмтэлтэй төстэй. Нэг өнцгөөс батлахгүй.","Ижил жимсийг бүтнээр нь болон гэмтлийг ойроос харуулсан өөр зураг нэмээрэй."],
  barley_leaf_detail:["Торон болон хүрээт толбыг бор өнгөөр дангаар ялгахгүй.","Ижил навчны толбоны төв ба хүрээний ойрын зураг, мөн бүтэн навчны тусдаа зураг нэмээрэй."],
  potato_surface_ring:["Булцууны цагираг эсвэл нумархуу гэмтлийг цахлай, вирус гэж зөвхөн зургаар батлахгүй.","Булцууны бүтэн болон гэмтлийн ойрын зураг, шаардлагатай бол огтлол, лабораторийн шинжилгээ хэрэгтэй."],
  potato_tuber_detail:["Булцууны өнгө хувирал цагирган илжрэлийг дангаар батлахгүй.","Булцууны хөндлөн огтлолыг тод харуулж, лабораториор баталгаажуулна уу."],
  rapeseed_mildew_views:["Цайвар өнгөр дангаараа рапсын жинхэнэ ба хуурамч хөгцийг ялгахад хүрэлцэхгүй.","Ижил навчны дээд, доод талыг ойроос харуулж, ишинд өнгөр байгаа эсэхийг шалгана уу."],
  grape_leaf_sides:["Навчны зөвхөн нэг талаас гуалах, хуурамч гуалалтыг найдвартай ялгахгүй.","Ижил навчны харагдаагүй талыг ойроос аваад нэмээрэй."],
  onion_neck_and_leaf:["Харласан өнгө дангаараа харуу, хүзүүвчийн илжрэлийг ялгахгүй.","Сонгины хүзүү эсвэл навч дээр гэмтэл яг хаана байгааг харуулсан ойрын зураг нэмээрэй."],
  potato_leaf_and_tuber:["Навч борлох, унжих шинж дангаараа фитофтор, цагирган илжрэлийг ялгахгүй.","Толбо байгаа бол ижил навчны ар талыг нэмээрэй. Булцуу өвчилсөн бол огтлолын зураг илүү тустай."]
});
const followUpPhoto = (reason) => {
  const [why,nextPhoto] = photoGuidance[reason.followUp ?? (reason.rust?"rust":"default")];
  return photoResult({
    disease_name:reason.title ?? (reason.rust?"Зэв сэжигтэй, төрөл тодорхойгүй":"Онош тодорхойгүй"),
    needsPhoto:true,followUp:reason.followUp,description:reason.observation??"",why,nextPhoto,source:"needs_photo"
  });
};

export function buildPhotoDiagnosis(prediction, crop, {part = "unclear", distinctPhotos = 1} = {}) {
  if (!prediction || typeof prediction !== "object") return null;
  const evidence = prediction.visual_evidence;
  const seen = evidence?.photo_part;
  const observation = typeof evidence?.observation === "string" ? evidence.observation.trim().slice(0,420) : "";
  const concrete = Object.hasOwn(PHOTO_PARTS,seen) && seen !== "unclear" && seen !== "whole";
  if (!Object.hasOwn(PHOTO_PARTS,seen) || seen === "unclear") {
    return followUpPhoto({followUp:"part_unclear"});
  }
  if (part !== "unclear" && part !== "whole" && part !== seen) {
    return followUpPhoto({followUp:"part_mismatch"});
  }
  if (evidence.decision === "no_visible_symptoms") {
    return followUpPhoto({title:"Зурагт гэмтлийн тод шинж харагдсангүй",followUp:"no_visible_symptoms"}); // Lack of visible signs is not an all-clear.
  }
  if (crop === "wheat" && seen === "head" && observation &&
      evidence.wheat_head_pattern === "dark_material_inside_glumes" &&
      ["needs_photo","candidate"].includes(evidence.decision)) {
    return followUpPhoto({title:"Түрүүний хайрсны завсар харласан байна",followUp:"wheat_glume_detail"});
  }
  const name = typeof prediction.disease_name === "string" ? prediction.disease_name.trim() : "";
  const terms = (name + " " + String(prediction.pathogen ?? "")).toLowerCase();
  const eyespot = (!crop || crop === "wheat" || crop === "barley" || crop === "rye") &&
    /үндэсний\s+х[үу]з[үу][үу]вчийн\s+илжрэл|eyespot|pseudocercosporella\s+herpotrichoides|oculimacula/.test(terms);
  const rootDisease = /үндэсний\s+илжрэл|root rot|crown rot/.test(terms);
  if ((eyespot && seen !== "stem_base") || (rootDisease && !["root","stem_base"].includes(seen))) {
    return followUpPhoto({followUp:part==="head"?"wheat_head_views":undefined});
  }
  // In the named wheat flow, structured visible signs can supply a provisional
  // candidate even when the free-text diagnosis is blank. An explicit competing
  // caption is never silently overridden. These are same-model cues, not proof.
  if (crop === "wheat" && concrete && observation && evidence.decision === "candidate" && !name) {
    const leafCandidate = seen === "leaf" && part === seen && evidence.layout_visible === true && evidence.rust_sign === "pigmented_pustules";
    const signCandidate = leafCandidate && evidence.wheat_rust_pattern === "scattered" ? "leaf_rust" :
      leafCandidate && evidence.wheat_rust_pattern === "parallel_stripes" ? "stripe_rust" :
      seen === "head" && evidence.wheat_head_pattern === "exposed_black_spore_mass" ? "wheat_loose_smut" : null;
    const agrees = signCandidate === "wheat_loose_smut" ? evidence.rust_candidate === "none" :
      signCandidate && (evidence.rust_candidate === signCandidate || evidence.rust_candidate === "none");
    if (signCandidate && agrees && !String(prediction.pathogen??"").trim()){
      return photoResult({disease_name:photoLabels[signCandidate]+" сэжигтэй",description:observation,provisional:true,source:"ai"});
    }
  }
  const visual = screenDiagnosis(prediction,crop,{distinctPhotos});
  const wheatHead = crop === "wheat" && seen === "head";
  if (visual.status === "needs_photo") return followUpPhoto({ ...visual, observation:concrete?observation:"" });
  if (!name || !observation || !concrete || evidence.decision !== "candidate") {
    return followUpPhoto({followUp:wheatHead?"wheat_head_views":undefined,observation:concrete?observation:""});
  }
  if (["wheat_loose_smut","wheat_head_blight"].includes(visual.candidate) && seen !== "head") {
    return followUpPhoto({followUp:"wheat_head_views"});
  }
  if (["leaf_rust","stripe_rust"].includes(visual.candidate) && seen !== "leaf") return followUpPhoto({rust:true});
  if (visual.candidate === "potato_ring_rot" && seen !== "tuber") return followUpPhoto({followUp:"potato_leaf_and_tuber"});
  if (visual.candidate === "potato_late_blight" && seen !== "leaf") return followUpPhoto({followUp:"potato_leaf_and_tuber"});
  const label = photoLabels[visual.candidate] ?? name.slice(0,100);
  return photoResult({
    disease_name:/сэжигтэй$/i.test(label)?label:label+" сэжигтэй",
    description:visual.observation || observation,provisional:true,source:"ai"
  });
}
