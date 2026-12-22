import { useState, useRef, useEffect } from "react";
import { App as CapApp } from "@capacitor/app";
import { isNative, api, setToken, openExternal, API_BASE } from "./platform.js";
import { compressImage, makeThumb, prepareDiagnosisImage } from "./image.js";
import { WEED_DB, CONTROL_GUIDE, isGrassWeed, isParasiticWeed } from "./weedData.js";
import { PEST_DB } from "./pestData.js";
import { screenDiagnosis, normalizeDiagnosticType, VISUAL_EVIDENCE_RULES, VISUAL_EVIDENCE_SCHEMA } from "./visual-diagnosis.js";

const DB = {
  wheat:{name:"Буудай",icon:"🌾",diseases:[
    {name:"Гельминтоспориоз",pathogen:"Helminthosporium sativum",type:"fungal",symptoms:"Үндэс илжирч навчин дээр толбо. Ишний угт хүрэн зурвас.",treatment:"Үр цэвэрлэх, сэлгэх тариалалт, фунгицид (тебуконазол)",severity:"high"},
    {name:"Фузариоз",pathogen:"Fusarium spp.",type:"fungal",symptoms:"Соёог гэмтээж үхүүлнэ. Ишний уг хүрэнтнэ. Чийглэг үед ягаавтар өнгөр.",treatment:"Тэсвэртэй сорт, үрийн ариутгал, сэлгэх тариалалт",severity:"high"},
    {name:"Навчин зэв",pathogen:"Puccinia triticina",type:"fungal",symptoms:"Навчны дээд хэсэгт зэвэн хүрэн зууван төвгөр 1-2мм. Навч хуйлран хатна.",treatment:"Тэсвэртэй сорт, фунгицид (пропиконазол)",severity:"medium"},
    {name:"Септориоз",pathogen:"Septoria tritici",type:"fungal",symptoms:"Навч, иш, түрүүнд цайвар шар хүрэн толбонууд. Толбоны төвд хар пикнидүүд.",treatment:"Сэлгэх тариалалт, фунгицид, тэсвэртэй сорт",severity:"medium"},
    {name:"Тоост харуу",pathogen:"Ustilago tritici",type:"fungal",symptoms:"Түрүү бүхэлдээ хар тоосорхог спор болж зөвхөн гол иш үлдэнэ.",treatment:"Системийн фунгицидээр үрийг боловсруулах",severity:"high"},
    {name:"Хатуу харуу",pathogen:"Tilletia tritici",type:"fungal",symptoms:"Өвчтэй түрүү 5-10 см богино, хайрс дэрдийсэн, цэнхэр туяатай тод хар ногоон.",treatment:"Үрийн ариутгал, тэсвэртэй сорт",severity:"high"},
    {name:"Ишний зэв",pathogen:"Puccinia graminis",type:"fungal",symptoms:"Иш, навчны углуурга дээр том хүрэн/хар төвгөр.",treatment:"Тэсвэртэй сорт, фунгицид",severity:"high"},
    {name:"Шар зэв",pathogen:"Puccinia striiformis",type:"fungal",symptoms:"Навчин дээр эгнээгээр байрласан жижиг шар төвгөрүүд.",treatment:"Тэсвэртэй сорт, эрт илрүүлэх",severity:"medium"},
    {name:"Үетний гуалах",pathogen:"Blumeria graminis",type:"fungal",symptoms:"Навч, иш, углуургад цагаан хөвсгөр өнгөр үүсч, хожим саарал болж хар цэгтэй (клейстотеци) болно. Амьсгалах гадаргууг багасгаж, бутлалт муудна.",treatment:"Тэсвэртэй сорт тарих, агротехникийн цогцолбор арга хэмжээ, фунгицид заавраар",severity:"medium"},
    {name:"Үндэсний хузуувчийн илжрэл",pathogen:"Pseudocercosporella herpotrichoides",type:"fungal",symptoms:"Ишний угт хүрэн 'нүдэн' хэлбэрийн толбо (eyespot) үүсч, дотор нь хар мөөгөнцрийн эд агуулна. Ургамал хялран уначихдаг, ургац буурна.",treatment:"Тэсвэртэй сортын том фракцын үр сонгох, ЭТС мөрдөх, үрийг Скарлет/Тебу-60-оор ариутгах",severity:"medium"},
    {name:"Давжаа харуу",pathogen:"Tilletia controversa",type:"fungal",symptoms:"Халдвартай ургамал эрүүл ургамлаас 1.5-4 дахин богино, олон иш (50 хүртэл) үүснэ. Түрүү нягт, богино, дотор нь тоосорхог хар спор (телиоспор)-оор дүүрнэ.",treatment:"Олон талбайт ЭТС мөрдөх, том фракцын эрүүл үрээр тарих, системийн фунгицидээр үр ариутгах",severity:"high"},
    {name:"Түрүүний фузариоз",pathogen:"Fusarium spp.",type:"fungal",symptoms:"Түрүүн дээр цайвар ягаан/улаан туяа, дэрэнцэр үүснэ. Их өвчилсөн үрээр хийсэн гурил хортой ('согтоодог талх') аммиак ялгаруулна.",treatment:"Олон талбайт ЭТС мөрдөх, тэсвэртэй сорт, хөрсийг хөмрүүлж хагалах, Титул дуо/Титул-390 фунгицид 50% цэцэглэлтийн үед",severity:"critical"},
  ]},
  barley:{name:"Арвай",icon:"🌿",diseases:[
    {name:"Чулуут харуу",pathogen:"Ustilago hordei",type:"fungal",symptoms:"Түрүү нилэнхүйдээ хатуу хар өнгөтэй болж хувирна.",treatment:"Үрийн ариутгал, тэсвэртэй сорт",severity:"high"},
    {name:"Тоост харуу",pathogen:"Ustilago nuda",type:"fungal",symptoms:"Түрүү бүхэлдээ хар тоосорхог спор болж зөвхөн гол иш үлдэнэ.",treatment:"Системийн фунгицидээр үрийг боловсруулах",severity:"high"},
    {name:"Давжаа зэв",pathogen:"Puccinia hordei",type:"fungal",symptoms:"Навчин дээр жижигхэн шар өнгөтэй төвгөрүүд.",treatment:"Тэсвэртэй сорт, фунгицид",severity:"medium"},
    {name:"Судалт толбожилт",pathogen:"Pyrenophora graminea",type:"fungal",symptoms:"Соёолж эхлэх үед навчин дээр шар зурвас, ирмэгний дагуу сунадаг. Толбо хурдан ургаж навч бүхэлдээ хатаж үхнэ. Түрүү сайн хөгжихгүй буюу ариутгагдана.",treatment:"Тэсвэртэй сорт тарих, үрийг Скарлет/Тебу-60 фунгицидээр ариутгах",severity:"high"},
    {name:"Торон толбожилт",pathogen:"Pyrenophora teres",type:"fungal",symptoms:"Навчин дээр торон хэлбэрийн хүрэн зурвас толбо үүсч, шарлаж хатна.",treatment:"ЭТС мөрдөх, ургамлын үлдэгдлийг зайлуулах, үрийг Скарлет/Тебу-60-оор ариутгах",severity:"medium"},
    {name:"Хар хүрэн толбожилт",pathogen:"Bipolaris sorokiniana",type:"fungal",symptoms:"Навчин дээр хар саарал/цайвар хүрэн зурвас толбо навчны уртын дагуу сунана, төв хэсэг цайвар. Ишний доод хэсэг гэмтэж ургамал налж болно.",treatment:"ЭТС мөрдөх, хөрсийг хөмрүүлж хагалах, тэсвэртэй сорт, үрийн ариутгал",severity:"medium"},
    {name:"Хүрээт толбожилт",pathogen:"Rhynchosporium secalis",type:"fungal",symptoms:"Навчин дээр цайвар саарал-ногоон өнгийн, бараан хүрээтэй усархаг том толбо ('scald' шарх шиг) үүснэ.",treatment:"Тэсвэртэй сорт, ЭТС мөрдөх, үрийн ариутгал",severity:"medium"},
  ]},
  potato:{name:"Төмс",icon:"🥔",diseases:[
    {name:"Фитофтор",pathogen:"Phytophthora infestans",type:"fungal",symptoms:"Навчны захаар хар хүрэн толбо. Доод талд цагаан өнгөр. Булцуунд хонхойсон хүрэн толбо.",treatment:"Фунгицид (манкозеб, металаксил), тэсвэртэй сорт",severity:"critical"},
    {name:"Альтернариоз",pathogen:"Alternaria solani",type:"fungal",symptoms:"Навчин дээр цагирган хүрээтэй бараан-хүрэн толбо.",treatment:"Фунгицид, сэлгэх тариалалт, тэжээлийн бодис хангах",severity:"medium"},
    {name:"Хуурай илжрэл",pathogen:"Fusarium spp.",type:"fungal",symptoms:"Хадгалалтанд бор-саарал толбо. Булцуу хатааран хөнгөн болно.",treatment:"Хадгалалтын нөхцөл сайжруулах, гэмтэлгүй булцуу хадгалах",severity:"medium"},
    {name:"Хар цахлай",pathogen:"Rhizoctonia solani",type:"fungal",symptoms:"Булцуун дээр хар склероци. Соёог торлон бүрхэж хүрэн толбо.",treatment:"Эрүүл үрийн материал, хөрс боловсруулах",severity:"medium"},
    {name:"Энгийн цахлай",pathogen:"Streptomyces scabies",type:"bacterial",symptoms:"Булцуунд товгор, хонхорхой, шарх. Хуурай халуун жилд ихэснэ.",treatment:"Хөрсний pH бууруулах, сэлгэх тариалалт, усалгаа нэмэх",severity:"low"},
    {name:"Цагирган илжрэл",pathogen:"Corynebacterium sepedonicum",type:"bacterial",symptoms:"Иш огтлоход судал хүрэнтэн цагираг. Булцуу зүсэхэд шаравтар салст.",treatment:"Эрүүл үрийн материал, багаж ариутгах",severity:"critical"},
    {name:"Хар хөл",pathogen:"Pectobacterium phytophthorium",type:"bacterial",symptoms:"Үндэсний хүзүүвч харлан ялзарна. Навч мушгирч гандан шарлана.",treatment:"Эрүүл үрийн материал, хуурай нөхцөлд хадгалах",severity:"high"},
    {name:"Навч хуйлрах (PLRV)",pathogen:"PLRV вирус",type:"viral",symptoms:"Доод навчнаас цайрч гол судлаараа хуйлрана. Навч хатуу хэврэг.",treatment:"Эрүүл үрийн материал, бөөстэй тэмцэх",severity:"high"},
    {name:"PVY вирус",pathogen:"PVY вирус",type:"viral",symptoms:"Навч үрчлээтэн цоохортох, хумийж гадаргуу үрчийнэ. Ургац 40% буурна.",treatment:"Бөөстэй тэмцэх, эрүүл үрийн материал",severity:"high"},
  ]},
  cabbage:{name:"Байцаа",icon:"🥬",diseases:[
    {name:"Хар хөл",pathogen:"Olpidium brassicae",type:"fungal",symptoms:"Үрслэгийн иш нарийсан харлаж тахийна. Ургамал үхнэ.",treatment:"Хөрс сэлгэх, шигүү тарихгүй, усалгааг зохицуулах",severity:"high"},
    {name:"Гүвдрүү",pathogen:"Plasmodiophora brassicae",type:"protist",symptoms:"Навч цайвар ногоон шар. Үндэс дээр ур гүвдрүү.",treatment:"Шохойлох (pH 7.2+), 7 жилийн сэлгэх тариалалт",severity:"critical"},
    {name:"Саарал илжрэл",pathogen:"Botrytis cinerea",type:"fungal",symptoms:"Хадгалалтын үед навч нялцайн ялзарч саарал хөгцөөр хучигдана.",treatment:"2-3 хамгаалалтын навчтай хадгалах, агуулахыг гэрэлтүүлэх",severity:"medium"},
    {name:"Судлын бактериоз",pathogen:"Xanthomonas campestris",type:"bacterial",symptoms:"Навчны захаас шарлаж хатна. Судлууд харласан.",treatment:"Эрүүл үрийн материал, дулаан усаар үрийг боловсруулах",severity:"high"},
    {name:"Салслаг бактериоз",pathogen:"Erwinia carotovora",type:"bacterial",symptoms:"Навчинд бор усархаг толбууд. Толгой дотроосоо илжирнэ.",treatment:"Хортонтой тэмцэх, механик гэмтлээс хамгаалах",severity:"high"},
    {name:"Фузариозын сульдаа",pathogen:"Fusarium brassicae",type:"fungal",symptoms:"Доод хэсгийн навч нэг талаасаа шарлаж гандана, дараа нь толгой руу тархана. Ишний хөндлөн огтлолд судасны хүрэнтэлт.",treatment:"Өвчилсөн ургамлыг устгах, үрийг 45-50°C усанд 20 минут ариутгах, эрүүл суулгац, пестицид заавраар",severity:"high"},
  ]},
  onion:{name:"Сонгино",icon:"🧅",diseases:[
    {name:"Зэв",pathogen:"Puccinia porri",type:"fungal",symptoms:"Цоорон дээр цайвар шаргал зууван толбо.",treatment:"Фунгицид, сэлгэх тариалалт",severity:"medium"},
    {name:"Хуурмаг гуалах",pathogen:"Peronospora destructor",type:"fungal",symptoms:"Ургамлын өнгө хувирч цоор шарлан унана. Чийгтэй үед саарал өнгөр.",treatment:"Фунгицид (ридомил), сэлгэх тариалалт",severity:"high"},
    {name:"Харуу",pathogen:"Urocystis cepulae",type:"fungal",symptoms:"Цоорон дээр саарал/харавтар зурвас хэлбэрийн хөөсөн толбо.",treatment:"Эрүүл үрийн материал, хөрс ариутгах",severity:"high"},
    {name:"Хүзүүвчийн илжрэл",pathogen:"Botrytis allii",type:"fungal",symptoms:"Хүзүүвчээсээ саарал хөвсгөр хөгц. Эд зөөлөрч шаравтар шүүс.",treatment:"Хадгалалтын чийг дулааны горимыг сахих",severity:"medium"},
    {name:"Бактерийн нойтон илжрэл",pathogen:"Erwinia carotovora",type:"bacterial",symptoms:"Махлаг эдүүд зөөлөрч өмхий үнэртэй.",treatment:"Хуурай сэрүүн нөхцөлд хадгалах",severity:"high"},
    {name:"Ёроолын илжрэл",pathogen:"Fusarium oxysporum f. cepae",type:"fungal",symptoms:"Ургамал шарлаж хатах, доод хэсгийн навч цоохор болно. Ёроолын хэсэг цайвар/ягаавтар хэлбэрийн ялзарч, хадгалалтын үед үргэлжлэн тархана.",treatment:"ЭТС мөрдөх, эрүүл суулгацын материал, өвчилсөн үлдэгдлийг устгах, фунгицид",severity:"high"},
  ]},
  garlic:{name:"Сармис",icon:"🧄",diseases:[
    {name:"Ногоон хөгц",pathogen:"Penicillium glaucum",type:"fungal",symptoms:"Хумсны гадаргууд хөх ногоон сэвсгэр хөгцөөр бүрхэгдэнэ.",treatment:"Хуурай сэрүүн нөхцөлд хадгалах",severity:"medium"},
  ]},
  carrot:{name:"Лууван",icon:"🥕",diseases:[
    {name:"Фомоз",pathogen:"Phoma rostrupii",type:"fungal",symptoms:"Ишний доод хэсэгт бараан зурвас, хөх ягаан толбо.",treatment:"Сэлгэх тариалалт, ургамлын үлдэгдлийг устгах",severity:"medium"},
    {name:"Цагаан ялзрал",pathogen:"Sclerotinia sclerotiorum",type:"fungal",symptoms:"Лууван зөөлөрч цагаан хөгц тогтоно. Хар склероци.",treatment:"Гэмтэлгүй хураах, хадгалалтын температур бууруулах",severity:"medium"},
    {name:"Саарал ялзрал",pathogen:"Botrytis cinerea",type:"fungal",symptoms:"Үзүүрээс бор саарал хөвсгөр өнгөр, хар склероци.",treatment:"Тарих хугацааг зөв сонгох, агуулахыг ариутгах",severity:"medium"},
  ]},
  beet:{name:"Манжин",icon:"🟣",diseases:[
    {name:"Церкоспориоз",pathogen:"Cercospora beticola",type:"fungal",symptoms:"Навчинд жижиг цайвар бор улаан бор хүрээтэй 2-3мм толбо.",treatment:"Тэсвэртэй сорт, фунгицид, ургамлын үлдэгдлийг гүн хучих",severity:"medium"},
    {name:"Шилбэжилт",pathogen:"Олон шалтгаант",type:"complex",symptoms:"Иш харлаж нарийсан хатна. Ургамал үхэх эсвэл ургалт зогсонги.",treatment:"Хугацаандаа тарих, зөв гүнд тарих, чанартай үр хэрэглэх",severity:"medium"},
  ]},
  tomato:{name:"Лооль",icon:"🍅",diseases:[
    {name:"Фитофтор",pathogen:"Phytophthora infestans",type:"fungal",symptoms:"Навчны үзүүр захаас хүрэн хар толбо. Чийгтэй үед цагаан саарал өнгөр.",treatment:"Фунгицид, агааржуулалт сайжруулах, доод навчыг авах",severity:"critical"},
    {name:"Альтернариоз",pathogen:"Alternaria solani",type:"fungal",symptoms:"Навчинд бор хүрэн үелсэн хүрээтэй толбо. Жимсний шилбэ орчимд хар хөгц.",treatment:"Фунгицид, сэлгэх тариалалт, тэсвэртэй сорт",severity:"high"},
    {name:"Септориоз",pathogen:"Septoria lycopersici",type:"fungal",symptoms:"Навчинд хар хүрээтэй 2-3мм цагаан толбо.",treatment:"Ургамлын үлдэгдлийг устгах, фунгицид, агааржуулалт",severity:"medium"},
    {name:"Оройн илжрэл",pathogen:"Кальцын дутагдал",type:"abiotic",symptoms:"Жимсний оройд бараан усархаг толбо.",treatment:"Кальцын бордоо, жигд усалгаа",severity:"medium"},
  ]},
  cucumber:{name:"Хэмх",icon:"🥒",diseases:[
    {name:"Гуалах",pathogen:"Гуалах үүсгэгч мөөгөнцөр (зурагнаас зүйл ялгахгүй)",type:"fungal",symptoms:"Доод навчнуудад цагаан саарал өнгөр. Навч ишийг бүрхэнэ.",treatment:"Фунгицид (хүхэр), агааржуулалт, тэсвэртэй сорт",severity:"medium"},
    {name:"Аскохитоз",pathogen:"Ascochyta cucumis",type:"fungal",symptoms:"Навчинд том хүрэн бор толбо. Иш ялзарч хагарна.",treatment:"Хүлэмжийн ариутгал, фунгицид, агааржуулалт",severity:"high"},
    {name:"Бактерийн толбожилт",pathogen:"Pseudomonas syringae pv. lachrymans",type:"bacterial",symptoms:"Навчны судлын дагуу өнцөг хэлбэрийн толбууд.",treatment:"Эрүүл үрийн материал, хүлэмжийг агааржуулах",severity:"critical"},
  ]},
  apple:{name:"Алим",icon:"🍎",diseases:[
    {name:"Цахлай",pathogen:"Venturia inaequalis",type:"fungal",symptoms:"Навчинд хар ногоон үсэрхэг дугуй толбо. Жимсэнд ан цав.",treatment:"Фунгицид, намрын навч цэвэрлэх, тэсвэртэй сорт",severity:"critical"},
    {name:"Хүрэн илжрэл",pathogen:"Monilinia fructigena",type:"fungal",symptoms:"Жимсэнд хүрэн толбо хурдацтай томорч бүхэлд нь эзэлнэ.",treatment:"Өвчтэй жимсийг устгах, фунгицид, шавьжтай тэмцэх",severity:"high"},
    {name:"Хлороз",pathogen:"Тэжээлийн дутагдал",type:"abiotic",symptoms:"Навчны өнгө хувирч судлууд ногоон үлдэж хоорондох эд шарлана.",treatment:"Төмөр, марганец, магни бордоо",severity:"low"},
  ]},
  seabuckthorn:{name:"Чацаргана",icon:"🟠",diseases:[
    {name:"Вертицеллиозын сульдаа",pathogen:"Verticillium dahliae",type:"fungal",symptoms:"Навч тургороо алдаж цайна, бүх навч унаж үндэс хатна.",treatment:"Өвчтэй модыг ухаж шатааж устгах",severity:"critical"},
    {name:"Фузариозын сульдаа",pathogen:"Fusarium spp.",type:"fungal",symptoms:"Хамгийн хор хөнөөлтэй. Үндэс хатаж үхнэ.",treatment:"Өвчилсөн хэсгийг шатааж устгах",severity:"critical"},
    {name:"Цахлай",pathogen:"Мөөгөнцөр",type:"fungal",symptoms:"Навч жимсэнд хар хүрэн толбо. Жимс хорчийж хатна.",treatment:"Өвчтэй мөчрийг тайрч устгах, фунгицид",severity:"high"},
  ]},
  currant:{name:"Үхэр нүд",icon:"🫐",diseases:[
    {name:"Гуалих",pathogen:"Sphaerotheca mors uvae",type:"fungal",symptoms:"Навч, мөчир, жимсэнд цагаан хөвсгөр өнгөр.",treatment:"Мөчрийн оройг тайрах, фунгицид, тэсвэртэй сорт",severity:"high"},
    {name:"Антракноз",pathogen:"Pseudopeziza ribis",type:"fungal",symptoms:"Доод навчинд жижиг хүрэн толбо. Навч хатаж эрт унана.",treatment:"Намрын навч устгах, фунгицид",severity:"medium"},
    {name:"Баганан зэв",pathogen:"Cronartium ribicola",type:"fungal",symptoms:"Навчны дээд талд цайвар шар толбо, доод талд шаргал төвгөр.",treatment:"Тэсвэртэй сорт, фунгицид",severity:"medium"},
  ]},
  grape:{name:"Усан үзэм",icon:"🍇",diseases:[
    {name:"Гуалих",pathogen:"Uncinula necator",type:"fungal",symptoms:"Жимсэнд цагаан мицели бүрэн бүрхэнэ.",treatment:"Хүхэрлэг бэлдмэл, фунгицид, агааржуулалт",severity:"critical"},
    {name:"Хуурмаг гуалих",pathogen:"Plasmopara viticola",type:"fungal",symptoms:"Навчинд цайвар шаргал толбо. Навч хугарч унана.",treatment:"Зэс агуулсан бэлдмэл, фунгицид",severity:"high"},
  ]},
  corn:{name:"Эрдэнэшиш",icon:"🌽",diseases:[
    {name:"Цэврүүт харуу",pathogen:"Ustilago maydis",type:"fungal",symptoms:"Навч, иш, боргоцойд ур үүсч дотор спор дүүрнэ.",treatment:"Тэсвэртэй сорт, сэлгэх тариалалт",severity:"high"},
    {name:"Бактерийн сульдаа",pathogen:"Pseudomonas avenae",type:"bacterial",symptoms:"Навчинд ус гүйсэн мэт гэмтэл. Навч мушгирна.",treatment:"Тэсвэртэй сорт, сэлгэх тариалалт",severity:"medium"},
  ]},
  rapeseed:{name:"Рапс",icon:"🌻",diseases:[
    {name:"Хар хөлт өвчин",pathogen:"Leptosphaeria maculans",type:"fungal",symptoms:"Навчинд саарал бөөрөнхий толбо, дотор нь хар пикниди. Ишний суурьт бараан хомхойлт үүсэж ургамал хялрана. Ишний хөндлөн огтлолд хар эдийн гэмтэл. Хүнд үед ургамал унаж ургац алдагдана.",treatment:"Фунгицид: Azoxystrobin, Pyraclostrobin. Үрийн боловсруулалт: Thiram, Carbendazim. Propiconazole 25 EC (0.05%) навчны шүршлэг. Эхний шинж тэмдэг дээр фунгицид хэрэглэх.",severity:"high"},
    {name:"Склеротиниа ишний ялзрал",pathogen:"Sclerotinia sclerotiorum",type:"fungal",symptoms:"Ишинд усархаг толбо үүсч цайвар цагаан болж хатна. Цагаан хөвөнлөг мицели ишийг бүрнэ. Ишний дотор ба гадна талд хар склеротий бий болно. Ургамал гэнэт хялраж үхнэ. Цэцэглэлтийн үеэр халдвар тохиолдно.",treatment:"Фунгицид: Boscalid (Endura) цэцэглэлтийн 20-50% үед. Fluazinam, Iprodione фунгицидүүд. Vertisan (Penthiopyrad) 16-20 fl oz/A. Халдварлагдсан ургамлыг устгах.",severity:"high"},
    {name:"Булчирхайт үндэсний өвчин",pathogen:"Plasmodiophora brassicae",type:"protist",symptoms:"Үндэс хавагнаж булчирхай хэлбэрийн хавдар үүснэ. Ургамал шарлаж хялрана, ус шимж чадахгүй. Хөрсөнд 20 жил амьдрах спорууд.",treatment:"Шохойлох: хөрсний pH 7.0+ болгох. Кальцийн цианамид. Үрийн боловсруулалт: Azoxystrobin, Fludioxonil. Био хяналт: Didymella macrostoma.",severity:"high"},
    {name:"Альтернари хар толбот өвчин",pathogen:"Alternaria brassicae",type:"fungal",symptoms:"Навчинд бараан саарал бөөрөнхий толбо, дотор нь давхар цагираг. Ишинд ба үр тарианд хар толбо. Буурцагууд хатаж хагарна. Боловсорсон үед хамгийн их халдварлагдана.",treatment:"Mancozeb (Dithane M-45) 0.2% шүршлэг. Trifloxystrobin + Tebuconazole (Nativo). Difenoconazole (Score 25 EC). Iprodione + Carbendazim хослол.",severity:"medium"},
    {name:"Хуурамч хөгц",pathogen:"Hyaloperonospora parasitica",type:"fungal",symptoms:"Навчны доод талд цагаан хөвөнлөг өсөлт. Дээд талд шар толбо. Навч хатаж унана. Чийглэг дулаан нөхцөлд хурдан тархана.",treatment:"Үрийн боловсруулалт: Metalaxyl (Apron 35 SD) 6г/кг үр. Ridomil MZ (0.2%) 45-50 хоногтой үед. Mancozeb (0.2%) 60-65 хоногтой үед. Fosetyl-Al фунгицид.",severity:"medium"},
    {name:"Цагаан зэв",pathogen:"Albugo candida",type:"fungal",symptoms:"Навчны доод талд цагаан цэврүү хэлбэрийн толбо. Дээд талд шар-ногоон толбо. Цэцэглэлтийн эрхтэнд гажуудал (staghead). Ишинд хавагнал.",treatment:"Ridomil MZ (Metalaxyl + Mancozeb) 0.2%. Carbendazim 50% WP + Mancozeb M-45 үрийн боловсруулалт. Propiconazole 25 EC (0.05-0.1%). Зэс агуулсан фунгицид.",severity:"medium"},
    {name:"Жинхэнэ хөгц",pathogen:"Erysiphe cruciferarum",type:"fungal",symptoms:"Навчинд цагаан нунтаг хэлбэрийн мөөгөнцрийн өсөлт. Ишинд ба буурцагт тархана. Хуурай дулаан цагт хурдан тархана. Навч шарлаж эрт хатна. Ургац 10-20% буурна.",treatment:"Хүхэрт бэлдмэлүүд. Propiconazole, Tebuconazole навчны шүршлэг. Difenoconazole (Score). Нунтаг хүхэр (Wettable sulfur) шүршлэг.",severity:"low"},
    {name:"Фузари хялрал",pathogen:"Fusarium oxysporum f.sp. conglutinans",type:"fungal",symptoms:"Ургамлын нэг тал шарлаж хялрана. Ишний хөндлөн огтлолд бор судасны гэмтэл. Навч доороос дээш шарлаж хатна. Хөрс дулаан (>24°C) үед тархана.",treatment:"Carbendazim, Thiophanate-methyl хөрсний фунгицид. Үрийн боловсруулалт: Trichoderma viride + Carbendazim. Био хяналт: Trichoderma harzianum. Pseudomonas fluorescens.",severity:"medium"},
    {name:"Астерын шарлалт",pathogen:"Aster Yellows Phytoplasma",type:"viral",symptoms:"Цэцэг ногоон болж гажуудна. Навч шарлаж жижигрэнэ. Буурцаг гажуудалтай. Ургамлын өсөлт удааширна. Aster leafhopper шавжаар дамждаг.",treatment:"Шууд эмчилгээ байхгүй. Leafhopper-ийн эсрэг инсектицид: Lambda-cyhalothrin, Deltamethrin. Халдварлагдсан ургамлыг шуурхай устгах.",severity:"medium"},
    {name:"Вертицилл судалт өвчин",pathogen:"Verticillium longisporum",type:"fungal",symptoms:"Ишинд нэг эсвэл хоёр талдаа судалт шинж тэмдэг. Навч шарлаж нэг талдаа хялрана. Ишний хөндлөн огтлолд бараан судасны гэмтэл. Ургамал эрт боловсорч ургац буурна.",treatment:"Бүртгэлтэй фунгицид байхгүй. Био хяналт судлагдаж байна. Халдварлагдсан ургамлыг устгаж шатаах.",severity:"medium"},
  ]},
  watermelon:{name:"Тарвас",icon:"🍉",diseases:[
    {name:"Альтернариоз",pathogen:"Alternaria cucumerina",type:"fungal",symptoms:"Навчинд цайвар бор өнгийн толбо үүсч богино хугацаанд томорч гадаргууг бүрхэнэ. Жимсэнд хонхойсон дугуй шарх, чийгтэй үед ягаавтар хөгц ургана.",treatment:"Таримлын сэлгээ мөрдөх, ургацын үлдэгдлийг устгах, эхний шинж тэмдэг дээр 2-3 долоо хоногийн зайтай фунгицид шүршиж давтах",severity:"medium"},
  ]},
  melon:{name:"Гуа",icon:"🍈",diseases:[
    {name:"Хуурмаг гуалах",pathogen:"Pseudoperonospora cubensis",type:"fungal",symptoms:"Навчны ар талд саарал-ягаан өнгийн спорын бөөгнөрөл, дээд талд толбо. Гэмтсэн навч бор өнгөтэй болж унана, жимс томрохгүй.",treatment:"Эрүүл үрээр тариалах, сэлгээ мөрдөх, өвчилсөн үлдэгдлийг намар цэвэрлэж устгах, фунгицид",severity:"high"},
  ]},
  rye:{name:"Хөх тариа",icon:"🟤",diseases:[
    {name:"Ишний харуу",pathogen:"Urocystis occulta",type:"fungal",symptoms:"Ургамлын иш болон навчны судлын дагуу бага зэрэг гүдгэр, саарал-хөхөвтөр туш судал (цэврүү) үүснэ. Хожим хагарч хар тоосорхог спор цацагдана. Иш сулрч хугарна.",treatment:"Эрүүл том фракцын үр сонгож тарих, ЭТС мөрдөх, үрийг Скарлет/Тебу-60 фунгицидээр ариутгаж тарих",severity:"high"},
  ]},
};

/* ═══ ТАРИАЛАЛТЫН ХУАНЛИ — Монголын богино ургалтын улирал (5-9 сар) ═══ */
const MONTHS=["1","2","3","4","5","6","7","8","9","10","11","12"];
const CAL=[
  {crop:"Улаан буудай",icon:"🌾",sow:[4,5],grow:[6,7],harvest:[8,9],tip:"Хаврын буудайг 4-р сарын сүүл–5-р сард тарьж, 8–9-р сард хураана. Хүйтэнд тэсвэртэй, эрт тарих тусмаа ургац сайжирна."},
  {crop:"Арвай",icon:"🌿",sow:[5],grow:[6,7],harvest:[8,9],tip:"5-р сард тарьж 8-9-р сард хураадаг. Буудайнаас богино хугацаанд боловсордог тул сүүлд тарьж болно."},
  {crop:"Рапс",icon:"🌻",sow:[5],grow:[6,7],harvest:[9],tip:"5-р сарын эхээр тарина. Чийг шаардлагатай, цэцэглэх үед хортонтой тэмцэнэ. 9-р сард хураана."},
  {crop:"Төмс",icon:"🥔",sow:[5],grow:[6,7,8],harvest:[9],tip:"5-р сарын дунд үеэс хөрс 8°C дулаарсны дараа суулгана. Цантах эрсдэлээс сэргийлж 9-р сард хураана."},
  {crop:"Байцаа",icon:"🥬",sow:[4],grow:[5,6,7],harvest:[8,9],tip:"4-р сард суулгацаа хүлэмжид ургуулж, 5-р сарын сүүлээр талбайд шилжүүлнэ. 8–9-р сард толгойлно."},
  {crop:"Лууван",icon:"🥕",sow:[5],grow:[6,7,8],harvest:[9],tip:"5-р сард шууд үрээр тарина. Сэрүүн уур амьсгалд сайн ургана, 9-р сард хураана."},
  {crop:"Манжин",icon:"🟣",sow:[5],grow:[6,7,8],harvest:[9],tip:"5-р сард тарина. Хөрсний чийг тогтмол байх шаардлагатай. 9-р сард хураана."},
  {crop:"Сонгино",icon:"🧅",sow:[4,5],grow:[6,7],harvest:[8,9],tip:"Багц/үрээр 4–5-р сард тарина. Навч хатаж унасны дараа 8–9-р сард хураана."},
  {crop:"Сармис",icon:"🧄",sow:[9,4],grow:[5,6,7],harvest:[8],tip:"Намар (9-р сар) эсвэл хавар (4-р сар) суулгана. Намрын тариалт том толгой өгдөг. 8-р сард хураана."},
  {crop:"Лооль",icon:"🍅",sow:[3],grow:[4,5,6,7],harvest:[8,9],tip:"3-р сард суулгацаа ургуулж, 6-р сард хүлэмж/хамгаалалттай газар шилжүүлнэ. Гадаа тариалахад цантаас хамгаална."},
  {crop:"Өргөст хэмх",icon:"🥒",sow:[4],grow:[5,6,7],harvest:[7,8,9],tip:"4-р сард суулгац бэлдэж, 6-р сард хүлэмжид шилжүүлнэ. Дулаан их шаардана, 7–9-р сард жимсэлнэ."},
  {crop:"Эрдэнэ шиш",icon:"🌽",sow:[5],grow:[6,7,8],harvest:[9],tip:"5-р сарын сүүлээр хөрс дулаарсны дараа тарина. Богино ургалтын үеийн эрт боловсордог сорт сонгоно."},
];
const PHASE={sow:{c:"#4ade80",l:"Тарих"},grow:{c:"#60a5fa",l:"Арчлах"},harvest:{c:"#fbbf24",l:"Хураах"}};

/* ═══ ДЭЛГҮҮРИЙН ТОХИРГОО — эзэн өөрийн мэдээллээр солино ═══ */
const SHOP={
  phone:"9567-0238",              // Захиалгын утас
  messenger:"m.me/PlantAI",       // Facebook Messenger
  email:"info@plantai.mn",        // И-мэйл
};
/* Итгэл төрүүлэх сэтгэгдлүүд (жишиг) */
const REVIEWS=[
  {name:"Б. Батсайхан",role:"Төмсний тариаланч, Сэлэнгэ",text:"Фитофтороор шалгасан. Зурган дээрээс шууд оношилж, ямар эм цацахыг хэлж өгсөн. Ургацаа аварсан!",crop:"🥔"},
  {name:"Д. Оюунчимэг",role:"Хүнсний ногооны фермер, Дархан",text:"Хөрсний шинжилгээ, тариалалтын хуанли хоёр нь тэнгэрийн заяа. Юуг хэзээ тарихаа мэдэхэд амар боллоо.",crop:"🥬"},
  {name:"Г. Мөнхбат",role:"Буудайн аж ахуй, Төв аймаг",text:"AI зөвлөхөөс шөнө дунд ч асууж болдог. Агрономчид залгах шаардлагагүй болсон.",crop:"🌾"},
  {name:"Ц. Нарантуяа",role:"Хүлэмжийн лооль, Улаанбаатар",text:"Навч шарлаад байсныг зурагдуулаад л шалтгаан, шийдлийг нь олж мэдсэн. Маш хурдан.",crop:"🍅"},
];
/* Идэвхтэй тариаланч ба хийсэн оношлогооны тоо — бүх хэрэглэгчид нийтлэг харагдахын тулд
   серверийн /api/stats (Vercel Blob) дээр хадгална. localStorage нь offline/dev үеийн нөөц хувилбар. */
const HIST_KEY="plantai.hist.v1";
const loadHist=()=>{try{const h=JSON.parse(localStorage.getItem(HIST_KEY)||"[]");return Array.isArray(h)?h:[];}catch{return [];}};
const STATS_KEY="plantai_stats";
const FARMERS_BASE=15;  // Хэрэглэгчийн тоолуур энэ тооноос эхэлнэ (api/stats.js-тэй ижил байх ёстой)
const DEFAULT_STATS={farmers:FARMERS_BASE,diagnoses:10};
const loadLocalStats=()=>{
  try{
    const r=localStorage.getItem(STATS_KEY);
    if(r){const s=JSON.parse(r);return {...s,farmers:Math.max(FARMERS_BASE,Number(s.farmers)||0)};}
  }catch{}
  return {...DEFAULT_STATS};
};
const saveLocalStats=(s)=>{try{localStorage.setItem(STATS_KEY,JSON.stringify(s));}catch{}};

/* Тоог FARMERS_BASE-ээс эхлээд одоогийн бодит утга хүртэл жигд тоолж харуулна.
   Нүдэнд ороход эхэлнэ; утга өсөхөд (шинэ хэрэглэгч бүртгүүлэхэд) харагдаж буй тооноос үргэлжилнэ. */
function CountUp({to,from=FARMERS_BASE,duration=1800}){
  const [val,setVal]=useState(from);
  const [seen,setSeen]=useState(false);
  const ref=useRef(null);
  const shown=useRef(from);
  useEffect(()=>{
    const el=ref.current;
    if(!el||typeof IntersectionObserver==="undefined"){setSeen(true);return;}
    const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){setSeen(true);io.disconnect();}},{threshold:.4});
    io.observe(el);
    return ()=>io.disconnect();
  },[]);
  useEffect(()=>{
    if(!seen)return;
    const start=shown.current,end=to;
    const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(start===end||reduce){shown.current=end;setVal(end);return;}
    let raf;const t0=performance.now();
    const tick=(now)=>{
      const p=Math.min(1,(now-t0)/duration);
      const v=Math.round(start+(end-start)*(1-Math.pow(1-p,3)));  // easeOutCubic
      shown.current=v;setVal(v);
      if(p<1)raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf);
  },[to,seen,duration]);
  return <span ref={ref}>{val.toLocaleString("en-US")}</span>;
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@500;600;700&display=swap');
:root{--bg:#060d06;--bg2:#0c160c;--bg3:#142014;--card:rgba(12,22,12,.85);--border:#1a2e1a;--border2:#254025;--g:#4ade80;--g2:#22c55e;--g3:#16a34a;--gold:#fbbf24;--t:#e8f5e9;--t2:#94c896;--t3:#5a805c;--red:#ef4444;--vip:#a78bfa}
*{box-sizing:border-box;margin:0;padding:0}
.app{font-family:'Noto Sans',sans-serif;background:var(--bg);color:var(--t);min-height:100vh}
@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(74,222,128,.35)}70%{box-shadow:0 0 0 10px rgba(74,222,128,0)}}
@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes spin{to{transform:rotate(360deg)}}
.up{animation:fadeUp .45s ease both}
.glass{background:var(--card);backdrop-filter:blur(16px);border:1px solid var(--border);border-radius:16px}
.inp{background:var(--bg2);border:1px solid var(--border);color:var(--t);padding:11px 15px;border-radius:11px;font-size:14px;width:100%;outline:none;transition:.2s;font-family:inherit}
.inp:focus{border-color:var(--g);box-shadow:0 0 0 3px rgba(74,222,128,.12)}
.btn{border:none;padding:11px 24px;border-radius:11px;font-size:14px;font-weight:600;cursor:pointer;transition:.2s;font-family:inherit}
.btn:hover{transform:translateY(-1px)}.btn:disabled{opacity:.4;cursor:not-allowed;transform:none}
.btn-g{background:linear-gradient(135deg,var(--g3),var(--g2));color:#fff}
.btn-gold{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#000;font-weight:700}
.btn-o{background:transparent;color:var(--t2);border:1px solid var(--border2)}.btn-o:hover{border-color:var(--g);color:var(--g)}
.pbadge{background:linear-gradient(135deg,#fbbf24,#f59e0b,#d97706);background-size:200% 200%;animation:shimmer 3s linear infinite;color:#000;font-weight:700;padding:2px 9px;border-radius:16px;font-size:10px}
.vbadge{background:linear-gradient(135deg,#a78bfa,#7c3aed,#6d28d9);background-size:200% 200%;animation:shimmer 3s linear infinite;color:#fff;font-weight:700;padding:2px 9px;border-radius:16px;font-size:10px}
.sev{display:inline-flex;align-items:center;padding:2px 9px;border-radius:16px;font-size:11px;font-weight:600}
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:100;padding:16px}
.loader{width:20px;height:20px;border:2px solid var(--border2);border-top-color:var(--g);border-radius:50%;animation:spin .7s linear infinite;display:inline-block}
.nav{position:sticky;top:0;z-index:50;background:rgba(6,13,6,.88);backdrop-filter:blur(16px);border-bottom:1px solid var(--border);padding:10px 16px;display:flex;align-items:center;justify-content:space-between}
.upload{border:2px dashed var(--border2);border-radius:14px;padding:40px 16px;text-align:center;cursor:pointer;transition:.3s}
.upload:hover{border-color:var(--g);background:rgba(74,222,128,.04)}
.dc{border-radius:13px;padding:14px;transition:.2s}.dc:hover{transform:translateY(-1px)}
@keyframes floaty{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes glow{0%,100%{opacity:.5}50%{opacity:.9}}
@keyframes slideIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}
.float{animation:floaty 4s ease-in-out infinite}
.hovlift{transition:transform .25s,box-shadow .25s}.hovlift:hover{transform:translateY(-4px);box-shadow:0 12px 30px rgba(0,0,0,.35)}
.gradtxt{background:linear-gradient(120deg,var(--g),#86efac,var(--gold),var(--g));background-size:300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:shimmer 6s linear infinite}
.orb{position:absolute;border-radius:50%;filter:blur(60px);pointer-events:none;z-index:0;animation:glow 6s ease-in-out infinite}
.chip{background:var(--bg2);border:1px solid var(--border2);border-radius:20px;padding:6px 13px;font-size:12px;color:var(--t2);display:inline-flex;align-items:center;gap:6px;transition:.2s}
.chip:hover{border-color:var(--g);color:var(--g)}
.step{position:relative;background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:20px 16px;transition:.25s}.step:hover{border-color:var(--border2);transform:translateY(-3px)}
.stepn{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--g3),var(--g2));color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;margin-bottom:10px}
.tcard{background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:18px;min-width:280px;max-width:300px;flex-shrink:0}
.statc{background:linear-gradient(180deg,var(--bg3),var(--bg2));border:1px solid var(--border);border-radius:14px;padding:16px 12px;text-align:center;flex:1;min-width:130px}
.paytab{flex:1;padding:9px;border-radius:9px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid var(--border);background:var(--bg2);color:var(--t3);transition:.2s;text-align:center}
.paytab.on{border-color:var(--g);background:rgba(74,222,128,.1);color:var(--g)}
.banner{background:linear-gradient(90deg,rgba(251,191,36,.14),rgba(74,222,128,.1));border:1px solid rgba(251,191,36,.25);border-radius:12px}
.plans{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
@media(max-width:560px){.plans{grid-template-columns:1fr;gap:14px}.plans>div{transform:none!important}}
.navtabs::-webkit-scrollbar{display:none}
:root{--sat:var(--safe-area-inset-top,env(safe-area-inset-top,0px));--sab:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px));--sal:var(--safe-area-inset-left,env(safe-area-inset-left,0px));--sar:var(--safe-area-inset-right,env(safe-area-inset-right,0px))}
html,body{background:var(--bg);overscroll-behavior-y:none}
.nav{padding-top:calc(10px + var(--sat));padding-left:calc(16px + var(--sal));padding-right:calc(16px + var(--sar))}
.nav-mob,.tabbar,.mob-only{display:none}
.tabbar{position:fixed;left:0;right:0;bottom:0;z-index:60;background:rgba(6,13,6,.95);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-top:1px solid var(--border);padding:6px calc(4px + var(--sar)) calc(6px + var(--sab)) calc(4px + var(--sal))}
.tabbar button{flex:1;background:none;border:none;color:var(--t3);font-family:inherit;font-size:10.5px;font-weight:600;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tabbar .ti{font-size:20px;line-height:1;filter:grayscale(.7);opacity:.7;transition:.2s}
.tabbar button.on{color:var(--g)}
.tabbar button.on .ti{filter:none;opacity:1;transform:translateY(-1px)}
.avatar{width:34px;height:34px;border-radius:50%;border:1px solid var(--border2);background:linear-gradient(135deg,var(--bg3),var(--bg2));color:var(--g);font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-family:inherit;flex-shrink:0}
@media(max-width:640px){
  .nav-desk{display:none!important}
  .nav-mob,.tabbar,.mob-only{display:flex}
  .app{padding-bottom:calc(68px + var(--sab))}
  .hero{padding:16px 16px 12px!important}
  .hero .hero-big{display:none!important}
  .hero .hero-tag{font-size:14px!important;margin-top:0!important}
  .atabs{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}
  .atabs>button{max-width:none!important;padding:11px 8px!important;font-size:12.5px!important;line-height:1.25}
  .upload{padding:22px 14px}
  .chatwrap{height:calc(100dvh - 165px - var(--sat) - var(--sab))!important;min-height:300px!important} /* дээд цэс 55 + доод зай 36 + доод цэс 68 + 6 нөөц */
  .overlay{align-items:flex-end;padding:0}
  .overlay>.glass{max-width:none!important;border-radius:20px 20px 0 0!important;max-height:90dvh!important;overflow-y:auto;padding-bottom:calc(24px + var(--sab))!important}
}
`;

/* Утсан дээр: камераар шууд авах эсвэл галерейгаас сонгох (desktop-д .upload дээр дарна) */
function PhotoButtons({onPick,galleryRef}){
  const camRef=useRef(null);
  return (
    <div className="mob-only" style={{gap:8,marginTop:14}} onClick={e=>e.stopPropagation()}>
      <input type="file" ref={camRef} accept="image/*" capture="environment" style={{display:"none"}} onChange={e=>{onPick(e.target.files?.[0]);e.target.value="";}}/>
      <button className="btn btn-g" style={{flex:1,padding:"11px 10px",fontSize:13}} onClick={()=>camRef.current?.click()}>📷 Зураг авах</button>
      <button className="btn btn-o" style={{flex:1,padding:"11px 10px",fontSize:13}} onClick={()=>galleryRef.current?.click()}>🖼 Галерей</button>
    </div>
  );
}

export default function PlantAI(){
  const [user,setUser]=useState(null);
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({name:"",email:"",pw:""});
  const [err,setErr]=useState("");
  const [tab,setTab]=useState("diagnose");
  const [crop,setCrop]=useState("");
  const [img,setImg]=useState(null);
  const [imagePending,setImagePending]=useState(false);
  const [imageError,setImageError]=useState("");
  const imageSelection=useRef(0);
  const [extraImg,setExtraImg]=useState(null);
  const [extraPhotoPending,setExtraPhotoPending]=useState(false);
  const [extraPhotoError,setExtraPhotoError]=useState("");
  const extraSelection=useRef(0);
  const extraRef=useRef(null);
  const [loading,setLoading]=useState(false);
  const [result,setResult]=useState(null);
  const [hist,setHist]=useState(loadHist);
  useEffect(()=>{try{localStorage.setItem(HIST_KEY,JSON.stringify(hist));}catch{/* дүүрсэн */}},[hist]);
  const [search,setSearch]=useState("");
  const [encycCat,setEncycCat]=useState("disease");
  const [soilImg,setSoilImg]=useState(null);
  const [soilResult,setSoilResult]=useState(null);
  const [soilLoading,setSoilLoading]=useState(false);
  const [soilProgress,setSoilProgress]=useState("");
  const soilRef=useRef(null);
  const [weedCrop,setWeedCrop]=useState("grain");
  const [weedImg,setWeedImg]=useState(null);
  const [weedResult,setWeedResult]=useState(null);
  const [weedLoading,setWeedLoading]=useState(false);
  const [weedProgress,setWeedProgress]=useState("");
  const weedRef=useRef(null);
  const [pestImg,setPestImg]=useState(null);
  const [pestResult,setPestResult]=useState(null);
  const [pestLoading,setPestLoading]=useState(false);
  const [pestProgress,setPestProgress]=useState("");
  const pestRef=useRef(null);
  const fRef=useRef(null);
  const [chat,setChat]=useState([]);
  const [chatInput,setChatInput]=useState("");
  const [chatLoading,setChatLoading]=useState(false);
  const chatEndRef=useRef(null);
  const [checkout,setCheckout]=useState(null);   // сонгосон багц {id,name,price,color,bg}
  const [payTab,setPayTab]=useState("bank");
  const [payState,setPayState]=useState("form");  // form | processing | pending
  const [billing,setBilling]=useState("month");   // month | year | life
  const [bankData,setBankData]=useState(null);
  const [checkoutErr,setCheckoutErr]=useState("");
  const [authLoading,setAuthLoading]=useState(true);

  /* Сервер дэх session cookie-оор нэвтэрсэн эсэхийг сэргээнэ */
  useEffect(()=>{ (async()=>{
    try{
      const r=await api("/api/auth/me");
      if(r.ok){const data=await r.json();setUser(data.user);}
      else if(r.status===401&&isNative)setToken(null);
    }catch{ /* оффлайн/локал dev үед нэвтрэлт сэргээгдэхгүй, хэвийн */ }
    setAuthLoading(false);
  })(); },[]);

  const [stats,setStats]=useState(loadLocalStats);
  useEffect(()=>{ (async()=>{
    try{
      const r=await api("/api/stats");
      if(!r.ok)throw new Error("bad status");
      const data=await r.json();
      if(Number.isFinite(data.farmers)&&Number.isFinite(data.diagnoses)){setStats(data);saveLocalStats(data);}
    }catch{ /* /api/stats байхгүй (жишээ нь: локал vite dev) үед localStorage-той хэвээр үлдэнэ */ }
  })(); },[]);
  const bumpStat=(key)=>{
    setStats(prev=>{const next={...prev,[key]:prev[key]+1};saveLocalStats(next);return next;});
    api("/api/stats",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key})})
      .then(r=>r.ok?r.json():null)
      .then(data=>{if(data&&Number.isFinite(data.farmers)&&Number.isFinite(data.diagnoses)){setStats(data);saveLocalStats(data);}})
      .catch(()=>{});
  };

  const isPrem=user?.tier==="premium"||user?.tier==="vip";
  const isVip=user?.tier==="vip";
  const sevMap={low:{bg:"#052e16",c:"#4ade80",l:"Бага"},medium:{bg:"#422006",c:"#fbbf24",l:"Дунд"},high:{bg:"#431407",c:"#f97316",l:"Өндөр"},critical:{bg:"#450a0a",c:"#ef4444",l:"Маш өндөр"}};
  const typeL={fungal:"🍄 Мөөгөнцөр",bacterial:"🦠 Бактер",viral:"🧬 Вирус",protist:"Протист",abiotic:"🌡 Халдваргүй",complex:"⚠ Холимог"};
  const allD=Object.entries(DB).flatMap(([k,c])=>c.diseases.map(d=>({...d,crop:c.name,icon:c.icon,cropKey:k})));

  const login=async()=>{
    setErr("");
    try{
      const r=await api("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.email,password:form.pw})});
      const data=await r.json();
      if(!r.ok)return setErr(data.error||"Нэвтрэхэд алдаа гарлаа");
      if(data.token)setToken(data.token);
      setUser(data.user);setModal(null);
      if(data.user.tier==="free"&&!isNative)setTimeout(()=>setModal("pricing"),600);
    }catch(e){setErr("Холболтын алдаа: интернэт холболтоо шалгана уу");}
  };
  const register=async()=>{
    if(!form.name||!form.email||!form.pw)return setErr("Бүх талбарыг бөглөнө үү");
    if(form.pw.length<8)return setErr("Нууц үг 8+ тэмдэгт");
    setErr("");
    try{
      const r=await api("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.email,password:form.pw,name:form.name})});
      const data=await r.json();
      if(!r.ok)return setErr(data.error||"Бүртгэхэд алдаа гарлаа");
      if(data.token)setToken(data.token);
      setUser(data.user);setModal(null);
      bumpStat("farmers");
      if(!isNative)setTimeout(()=>setModal("pricing"),600);
    }catch(e){setErr("Холболтын алдаа: интернэт холболтоо шалгана уу");}
  };
  const logout=async()=>{
    try{await api("/api/auth/logout",{method:"POST",credentials:"include"});}catch{}
    setToken(null);setUser(null);setResult(null);setHist([]);setModal(null);
  };

  /* Нэвтрэлт, өдрийн хязгаар, AI үлдэгдлийн алдааг дахин оролдохгүй.
     Хэрэглэгчид харуулах мессежийг буцаана, бусад үед null. */
  const aiBlocked=async(resp)=>{
    if(resp.status===401){
      setToken(null);setUser(null);setModal("login");
      return "Нэвтрэлтийн хугацаа дууссан байна. Дахин нэвтэрнэ үү.";
    }
    if(resp.status===429||resp.status===503){
      const j=await resp.clone().json().catch(()=>null);
      if(resp.status===429&&j?.code==="daily_limit")return j.error||"Өнөөдрийн AI хүсэлтийн хязгаар дууслаа. Маргааш дахин оролдоно уу.";
      if(resp.status===503&&j?.code==="ai_credits_unavailable")return j.error||"AI үйлчилгээ түр боломжгүй байна. Дараа дахин оролдоно уу.";
      if(resp.status===503&&["ai_key_missing","ai_provider_unavailable","ai_invalid_response"].includes(j?.code))return j.error||"AI үйлчилгээ түр боломжгүй байна.";
    }
    return null;
  };

  /* ═══ БҮРТГЭЛ УСТГАХ — Google Play-ийн шаардлага (апп дотор + вэбээр) ═══ */
  const [delPw,setDelPw]=useState("");
  const [delErr,setDelErr]=useState("");
  const [delBusy,setDelBusy]=useState(false);
  const deleteAccount=async()=>{
    if(!delPw)return setDelErr("Нууц үгээ оруулна уу");
    setDelBusy(true);setDelErr("");
    try{
      const r=await api("/api/auth/delete-account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:delPw})});
      const data=await r.json().catch(()=>({}));
      if(!r.ok){setDelErr(data.error||"Устгахад алдаа гарлаа");setDelBusy(false);return;}
      setToken(null);setUser(null);setResult(null);setHist([]);setDelPw("");setModal("deleted");
    }catch(e){setDelErr("Холболтын алдаа: интернэт холболтоо шалгана уу");}
    setDelBusy(false);
  };

  /* ═══ ХУДАЛДАН АВАХ УРСГАЛ — гар аргаар шилжүүлэг, admin баталгаажуулна ═══ */
  const startCheckout=async(plan)=>{
    if(!user){setModal("login");return;}
    setCheckout(plan);setPayState("form");setPayTab("bank");setCheckoutErr("");setModal("checkout");
    try{
      const r=await api("/api/vip/info");
      const data=await r.json();
      if(r.ok)setBankData(data.bank);
    }catch{}
  };
  const confirmPay=async()=>{
    if(!checkout)return;
    setPayState("processing");setCheckoutErr("");
    try{
      const r=await api("/api/vip/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({plan:checkout.id,billing})});
      const data=await r.json();
      if(!r.ok){setCheckoutErr(data.error||"Алдаа гарлаа");setPayState("form");return;}
      setUser(data.user);if(data.bank)setBankData(data.bank);
      setPayState("pending");
    }catch(e){setCheckoutErr("Холболтын алдаа: интернэт холболтоо шалгана уу");setPayState("form");}
  };
  const priceOf=(id)=>{
    if(id==="premium")return billing==="year"?599000:billing==="month"?59900:null;
    if(id==="vip")return billing==="year"?490000:billing==="month"?79000:billing==="life"?1500000:null;
    return 0;
  };
  const fmt=(n)=>"₮"+n.toLocaleString("en-US");

  /* ═══ АГРОКОНСОЛ РУУ ШИЛЖИХ — зөвхөн идэвхтэй VIP гишүүд ═══ */
  const [agroMsg,setAgroMsg]=useState("");
  const openAgroConsole=async()=>{
    if(!user){setModal("login");return;}
    if(user.tier!=="vip"){setModal("pricing");return;}
    setAgroMsg("");
    if(isNative){
      try{
        const r=await api("/api/auth/agroconsole-token");
        const data=await r.json();
        if(r.ok&&data.url)openExternal(data.url);
        else{setAgroMsg(data.error||"АгроКонсол руу шилжихэд алдаа гарлаа");setTimeout(()=>setAgroMsg(""),4000);}
      }catch(e){setAgroMsg("Холболтын алдаа");setTimeout(()=>setAgroMsg(""),4000);}
      return;
    }
    // Клик дотор шууд tab нээнэ — popup blocker await-ийн дараах window.open-г блоклодог тул
    const win=window.open("","_blank");
    try{
      const r=await api("/api/auth/agroconsole-token");
      const data=await r.json();
      if(r.ok&&data.url){if(win)win.location.href=data.url;}
      else{if(win)win.close();setAgroMsg(data.error||"АгроКонсол руу шилжихэд алдаа гарлаа");setTimeout(()=>setAgroMsg(""),4000);}
    }catch(e){if(win)win.close();setAgroMsg("Холболтын алдаа");setTimeout(()=>setAgroMsg(""),4000);}
  };

  /* ═══ AI АГРОНОМЧ ЧАТ ═══ */
  useEffect(()=>{chatEndRef.current?.scrollIntoView({behavior:"smooth"});},[chat,chatLoading]);
  const sendChat=async(q)=>{
    const text=(q!==undefined?q:chatInput).trim();
    if(!text||chatLoading)return;
    if(!user)return setModal("login");
    const next=[...chat,{role:"user",text}];
    setChat(next);setChatInput("");setChatLoading(true);
    const tierNote=isVip?" Хэрэглэгч VIP тул маш нарийвчилсан, мэргэжлийн гүнзгий зөвлөгөө өг."
      :isPrem?" Хэрэглэгч Premium тул дэлгэрэнгүй зөвлөгөө өг.":"";
    const sys="Чи Монголын туршлагатай агрономч зөвлөх AI. Тариаланчдад ургамал тариалах, өвчин хортонтой тэмцэх, бордоо, усалгаа, хөрс, цаг агаар, сорт сонголт, ургац хадгалах талаар практик, ойлгомжтой зөвлөгөө өгдөг. Монголын богино ургалтын улирал, хүйтэн уур амьсгал, бүс нутгийн онцлогийг харгалзана. ЗӨВХӨН Монгол хэлээр, товч бөгөөд тодорхой хариулна. Химийн бэлдмэл дурдвал нэр, тун, аюулгүй ажиллагааг заана. Шаардлагатай үед 1) 2) 3) гэж дугаарлаж бич."+tierNote;
    try{
      const msgs=next.slice(-12).map(m=>({role:m.role,content:m.text}));
      const resp=await api("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-5",max_tokens:1500,thinking:{type:"disabled"},system:sys,messages:msgs})});
      const blocked=await aiBlocked(resp);
      if(blocked){setChat(c=>[...c,{role:"assistant",text:blocked}]);setChatLoading(false);return;}
      if(!resp.ok){setChat(c=>[...c,{role:"assistant",text:"Сервер алдаа ("+resp.status+"). Дахин оролдоно уу."}]);setChatLoading(false);return;}
      const data=await resp.json();
      if(data.error){setChat(c=>[...c,{role:"assistant",text:"Алдаа: "+(data.error.message||"дахин оролдоно уу")}]);setChatLoading(false);return;}
      const answer=(data.content||[]).map(c=>c.text||"").join("")||"Хариулт ирсэнгүй. Дахин асууна уу.";
      setChat(c=>[...c,{role:"assistant",text:answer}]);
    }catch(e){setChat(c=>[...c,{role:"assistant",text:"Холболтын алдаа: интернэт холболтоо шалгана уу."}]);}
    setChatLoading(false);
  };

  const resetSoil=()=>{setSoilImg(null);setSoilResult(null);if(soilRef.current)soilRef.current.value="";};
  const handleSoilImage=async(file)=>{if(!file)return;setSoilImg(await compressImage(file));setSoilResult(null);};
  const resetWeed=()=>{setWeedImg(null);setWeedResult(null);if(weedRef.current)weedRef.current.value="";};
  const handleWeedImage=async(file)=>{if(!file)return;setWeedImg(await compressImage(file));setWeedResult(null);};
  const resetPest=()=>{setPestImg(null);setPestResult(null);if(pestRef.current)pestRef.current.value="";};
  const handlePestImage=async(file)=>{if(!file)return;setPestImg(await compressImage(file));setPestResult(null);};

  const analyzeSoil=async()=>{
    if(!soilImg)return;
    if(!user)return setModal("login");
    setSoilLoading(true);setSoilResult(null);setSoilProgress("Хөрсний зургийг бэлдэж байна...");

    const tierNote=isVip
      ?"\n[VIP] Маш нарийвчилсан: микроэлемент, хүчиллэг/суурилаг тэнцвэр, бичил биетний идэвхжил, ялзмагийн задралын түвшин, Монгол бүс нутгийн хөрсний онцлог, GPS-д суурилсан зөвлөмж оруул."
      :isPrem?"\n[Premium] Дэлгэрэнгүй: макро/микро элемент, бордооны зөвлөмж, тариалалтын төлөвлөгөө оруул.":"";

    const sysMsg="Чи Монголын хөрс судлалын мэргэжилтэн AI. Хэрэглэгчийн илгээсэн хөрсний зургийг шинжилж, хөрсний төрөл, чанар, тохирох таримлыг тодорхойлно. ЗААВАЛ зөвхөн JSON хариулт. Markdown бичихгүй.";

    const userMsg="Энэ хөрсний зургийг нягтлан шинжлээд доорх JSON бүтцийг бөглөнө үү."+tierNote+"\n\nЗургаас хөрсний өнгө, бүтэц, чийглэг, ялзмаг, чулуулаг, хагшаас зэргийг тодорхойлж шинжилнэ.\n\nЧУХАЛ: Бүх талбарыг ДУГААРЛАЖ бичнэ (1) 2) 3) гэх мэт).\n\n{\"soil_type\":\"хөрсний Монгол нэр\",\"texture\":\"бүтэц (элсэрхэг/шаварлаг/хөнгөн шавранцар гэх мэт)\",\"color_desc\":\"өнгөний тодорхойлолт\",\"ph_estimate\":\"таамаг pH утга (жишээ: 6.5-7.0)\",\"organic_matter\":\"ялзмагийн түвшин (бага/дунд/өндөр)\",\"quality\":\"low эсвэл medium эсвэл good эсвэл excellent\",\"moisture\":\"чийглэгийн түвшин\",\"description\":\"1) Хөрсний ерөнхий тодорхойлолт. 2) Бүтэц. 3) Ялзмаг.\",\"nutrients\":\"1) Азот (N) түвшин. 2) Фосфор (P). 3) Кали (K). 4) Бусад.\",\"suitable_crops\":\"1) Хамгийн тохирох таримал. 2) Дараагийн. 3) Бусад.\",\"recommendations\":\"1) Хөрс сайжруулах арга. 2) Бордооны зөвлөмж. 3) Усалгаа. 4) Бусад.\",\"risks\":\"1) Эрсдэл. 2) Анхааруулга.\",\"details\":\"нэмэлт мэргэжлийн мэдээлэл\"}";

    const imgData=soilImg.split(",")[1];
    const mt=soilImg.startsWith("data:image/png")?"image/png":soilImg.startsWith("data:image/webp")?"image/webp":"image/jpeg";

    let parsed=null,fallback="";
    for(let attempt=1;attempt<=3&&!parsed;attempt++){
      setSoilProgress(attempt===1?"AI хөрсийг шинжилж байна...":"Дахин оролдож байна ("+attempt+"/3)...");
      try{
        const extra=attempt>1?"\nЗӨВХӨН JSON. Markdown бичихгүй!":"";
        const resp=await api("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-5",max_tokens:3000,thinking:{type:"disabled"},system:sysMsg,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:mt,data:imgData}},{type:"text",text:userMsg+extra}]}]})});
        const blocked=await aiBlocked(resp);
        if(blocked){fallback=blocked;break;}
        if(!resp.ok){fallback="Сервер алдаа: "+resp.status;continue;}
        const data=await resp.json();
        if(data.error){fallback=data.error.message||"API алдаа";continue;}
        const text=(data.content||[]).map(c=>c.text||"").join("");
        if(!text){fallback="Хоосон хариулт";continue;}
        parsed=safeJSON(text);
        if(!parsed)fallback=text.slice(0,300);
      }catch(e){fallback="Холболтын алдаа: "+(e.message||"Интернэт шалгана уу");}
    }
    setSoilProgress("");
    if(parsed&&parsed.soil_type){
      const qualMap={low:"Муу",medium:"Дунд",good:"Сайн",excellent:"Маш сайн"};
      const qualColor={low:"#ef4444",medium:"#fbbf24",good:"#4ade80",excellent:"#22d3ee"};
      setSoilResult({...parsed,qualLabel:qualMap[parsed.quality]||"Дунд",qualColor:qualColor[parsed.quality]||"#fbbf24"});
      bumpStat("diagnoses");
    }else{
      setSoilResult({soil_type:"Тодорхойлогдсонгүй",description:fallback||"Зургийг таниж чадсангүй.",quality:"medium",qualLabel:"Тодорхойгүй",qualColor:"#fbbf24",recommendations:"Хөрсний лабораторийн шинжилгээ хийлгэхийг зөвлөж байна."});
    }
    setSoilLoading(false);
  };

  const analyzeWeed=async()=>{
    if(!weedImg)return;
    if(!user)return setModal("login");
    setWeedLoading(true);setWeedResult(null);setWeedProgress("Хог ургамлын зургийг бэлдэж байна...");

    const tierNote=isVip
      ?"\n[VIP] Маш нарийвчилсан: биологийн онцлог, үрийн нөөцийн үлдэх хугацаа, тэсвэржилтийн эрсдэл, холимог гербицидийн хослол, Монгол бүс нутгийн тархалт оруул."
      :isPrem?"\n[Premium] Дэлгэрэнгүй: сэлгэн тариалалтын зөвлөмж, урьдчилан сэргийлэх арга нэмж оруул.":"";

    // Монголын хог ургамлын лавлах номын мэдээллийг context болгон дамжуулж, таних нарийвчлал сайжруулна
    let dbCtx="\n\n===== МОНГОЛЫН ХОГ УРГАМЛЫН ЛАВЛАХ (номоос) =====\n";
    dbCtx+="Дараах жагсаалттай тааруулж танина (нэр — латин нэр — овог — амьдралын мөчлөг):\n";
    WEED_DB.forEach((w)=>{ dbCtx+="- "+w.name+" — "+w.latin+" — "+w.family+" — "+w.lifecycle+"\n"; });

    const cg=CONTROL_GUIDE[weedCrop]||CONTROL_GUIDE.grain;
    dbCtx+="\n===== ТЭМЦЭХ АРГА (номын бодит гербицид/тун, "+cg.label+") =====\n";
    dbCtx+="Ерөнхий зарчим: "+CONTROL_GUIDE.general.text+"\n";
    dbCtx+="Хос үрийн талт (өргөн навчт) хог ургамалд: "+cg.broadleaf+"\n";
    dbCtx+="Үет (нарийн навчт) хог ургамалд: "+cg.grass+"\n";
    dbCtx+="Уриншийн боловсруулалт: "+CONTROL_GUIDE.fallow.all+"\n";

    const sysMsg="Чи Монголын хог ургамал судлалын мэргэжилтэн AI. Хэрэглэгчийн илгээсэн хог ургамлын зургийг доорх лавлах номын жагсаалттай тааруулан таньж, төрөл зүйл, аюулын түвшин, устгах аргыг тодорхойлно. ЗААВАЛ зөвхөн JSON хариулт. Markdown бичихгүй."+dbCtx;

    const userMsg="Энэ хог ургамлын зургийг дээрх лавлахтай нягт тааруулж таньж доорх JSON бүтцийг бөглөнө үү."+tierNote+"\n\nЗургаас навчны хэлбэр, ишний бүтэц, цэцэглэлт, үндэсний системийг ажиглаж таньна. Хэрэв лавлах дахь нэртэй таарч байвал яг тэр нэрийг ашигла.\n\n\"herbicide\" талбарт ЗААВАЛ дээрх ТЭМЦЭХ АРГА хэсгийн бодит бүтээгдэхүүн/тунг (өргөн навчт эсвэл үет эсэхээс шалтгаалан) ашиглаж бич — зөвхөн ерөнхий бус, номын жинхэнэ нэр/тунгаар. Хэрэв шимэгч ургамал (жишээ нь ороонго, гувшаахай) бол стандарт гербицид үл ажиллахыг дурд, эзэн ургамлыг сэлгэх/механикаар устгахыг зөвлө.\n\nЧУХАЛ: Бүх талбарыг ДУГААРЛАЖ бичнэ (1) 2) 3) гэх мэт).\n\n{\"weed_name\":\"хог ургамлын Монгол нэр\",\"latin_name\":\"шинжлэх ухааны латин нэр\",\"category\":\"өргөн навчт эсвэл нарийн навчт (үетэн) эсвэл олон наст үндэслэг\",\"danger\":\"low эсвэл medium эсвэл high эсвэл critical\",\"description\":\"1) Танин мэдэх шинж тэмдэг. 2) Ургалтын онцлог.\",\"damage\":\"1) Ургацад учруулах хохирол. 2) Тэжээл/ус/гэрлийн өрсөлдөөн.\",\"herbicide\":\"1) Тохирох гербицидийн нэр, тун (номын жинхэнэ өгөгдлөөр). 2) Шүршилтийн хугацаа. 3) Анхаарах зүйл.\",\"mechanical\":\"1) Механик устгах арга. 2) Сэлгэн тариалалт, урьдчилан сэргийлэх.\",\"best_timing\":\"эмчилгээ хийх хамгийн тохиромжтой ургалтын үе шат\",\"details\":\"нэмэлт мэргэжлийн мэдээлэл\"}";

    const imgData=weedImg.split(",")[1];
    const mt=weedImg.startsWith("data:image/png")?"image/png":weedImg.startsWith("data:image/webp")?"image/webp":"image/jpeg";

    let parsed=null,fallback="";
    for(let attempt=1;attempt<=3&&!parsed;attempt++){
      setWeedProgress(attempt===1?"AI хог ургамлыг таньж байна...":"Дахин оролдож байна ("+attempt+"/3)...");
      try{
        const extra=attempt>1?"\nЗӨВХӨН JSON. Markdown бичихгүй!":"";
        const resp=await api("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-5",max_tokens:3000,thinking:{type:"disabled"},system:sysMsg,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:mt,data:imgData}},{type:"text",text:userMsg+extra}]}]})});
        const blocked=await aiBlocked(resp);
        if(blocked){fallback=blocked;break;}
        if(!resp.ok){fallback="Сервер алдаа: "+resp.status;continue;}
        const data=await resp.json();
        if(data.error){fallback=data.error.message||"API алдаа";continue;}
        const text=(data.content||[]).map(c=>c.text||"").join("");
        if(!text){fallback="Хоосон хариулт";continue;}
        parsed=safeJSON(text);
        if(!parsed)fallback=text.slice(0,300);
      }catch(e){fallback="Холболтын алдаа: "+(e.message||"Интернэт шалгана уу");}
    }
    setWeedProgress("");
    if(parsed&&parsed.weed_name){
      const dangerMap={low:"Бага",medium:"Дунд",high:"Өндөр",critical:"Маш өндөр"};
      const dangerColor={low:"#4ade80",medium:"#fbbf24",high:"#f97316",critical:"#ef4444"};
      setWeedResult({...parsed,dangerLabel:dangerMap[parsed.danger]||"Дунд",dangerColor:dangerColor[parsed.danger]||"#fbbf24"});
      bumpStat("diagnoses");
    }else{
      setWeedResult({weed_name:"Тодорхойлогдсонгүй",description:fallback||"Зургийг таниж чадсангүй.",danger:"medium",dangerLabel:"Тодорхойгүй",dangerColor:"#fbbf24",mechanical:"Ойрын агрономичид зургийг харуулж зөвлөгөө авахыг зөвлөж байна."});
    }
    setWeedLoading(false);
  };

  const analyzePest=async()=>{
    if(!pestImg)return;
    if(!user)return setModal("login");
    setPestLoading(true);setPestResult(null);setPestProgress("Шавжийн зургийг бэлдэж байна...");

    const tierNote=isVip
      ?"\n[VIP] Маш нарийвчилсан: биологийн мөчлөг, өвлөлтийн хэлбэр, тархалтын эрсдэл, инсектицидийн сэлгээ, Монгол бүс нутгийн тархалт оруул."
      :isPrem?"\n[Premium] Дэлгэрэнгүй: хяналтын хуанли, урьдчилан сэргийлэх зөвлөмж нэмж оруул.":"";

    // Номын хортон шавжийн лавлахыг context болгон дамжуулж, таних нарийвчлал сайжруулна
    let dbCtx="\n\n===== ТАРИМАЛ УРГАМЛЫН ХОРТОН ШАВЖИЙН ЛАВЛАХ (номоос) =====\n";
    dbCtx+="Дараах жагсаалттай тааруулж танина (нэр — латин нэр — баг — овог — голлон гэмтээдэг таримал):\n";
    PEST_DB.forEach((p)=>{ dbCtx+="- "+p.name+" — "+p.latin+" — "+p.order+" — "+p.family+" — "+p.host+"\n"; });

    const sysMsg="Чи Монголын таримал ургамлын хортон шавж судлалын мэргэжилтэн AI. Хэрэглэгчийн илгээсэн шавж эсвэл шавжийн учруулсан гэмтлийн зургийг доорх лавлах номын жагсаалттай тааруулан таньж, төрөл зүйл, аюулын түвшин, тэмцэх аргыг тодорхойлно. ЗААВАЛ зөвхөн JSON хариулт. Markdown бичихгүй."+dbCtx;

    const userMsg="Энэ хортон шавж (эсвэл түүний учруулсан гэмтлийн) зургийг дээрх лавлахтай нягт тааруулж таньж доорх JSON бүтцийг бөглөнө үү."+tierNote+"\n\nЗургаас шавжийн биеийн хэлбэр, өнгө, далавч эсвэл ургамал дээрх гэмтлийн шинж (навчны нүх, толбо, өндөг, авгалдай) ажиглаж таньна. Хэрэв лавлах дахь нэртэй таарч байвал яг тэр нэрийг ашигла.\n\n\"insecticide\" талбарт ЗААВАЛ дээрх лавлахын ТЭМЦЭХ АРГА хэсгийн бодит бүтээгдэхүүнийг (Фаскорд, Эсперо, Локустин гэх мэт) ашиглаж бич — зөвхөн ерөнхий бус, номын жинхэнэ нэрээр.\n\nЧУХАЛ: Бүх талбарыг ДУГААРЛАЖ бичнэ (1) 2) 3) гэх мэт).\n\n{\"pest_name\":\"хортон шавжийн Монгол нэр\",\"latin_name\":\"шинжлэх ухааны латин нэр\",\"order\":\"баг\",\"family\":\"овог\",\"danger\":\"low эсвэл medium эсвэл high эсвэл critical\",\"host\":\"голлон гэмтээдэг таримал\",\"description\":\"1) Танин мэдэх шинж тэмдэг. 2) Амьдралын мөчлөгийн онцлог.\",\"damage\":\"1) Ургамалд учруулах гэмтэл. 2) Ургацад үзүүлэх нөлөө.\",\"insecticide\":\"1) Тохирох инсектицидийн нэр. 2) Хэрэглэх хугацаа. 3) Анхаарах зүйл.\",\"prevention\":\"1) Агротехникийн арга (сэлгээ, хагалгаа г.м.). 2) Урьдчилан сэргийлэх.\",\"best_timing\":\"эмчилгээ хийх хамгийн тохиромжтой үе шат\",\"details\":\"нэмэлт мэргэжлийн мэдээлэл\"}";

    const imgData=pestImg.split(",")[1];
    const mt=pestImg.startsWith("data:image/png")?"image/png":pestImg.startsWith("data:image/webp")?"image/webp":"image/jpeg";

    let parsed=null,fallback="";
    for(let attempt=1;attempt<=3&&!parsed;attempt++){
      setPestProgress(attempt===1?"AI хортон шавжийг таньж байна...":"Дахин оролдож байна ("+attempt+"/3)...");
      try{
        const extra=attempt>1?"\nЗӨВХӨН JSON. Markdown бичихгүй!":"";
        const resp=await api("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-5",max_tokens:3000,thinking:{type:"disabled"},system:sysMsg,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:mt,data:imgData}},{type:"text",text:userMsg+extra}]}]})});
        const blocked=await aiBlocked(resp);
        if(blocked){fallback=blocked;break;}
        if(!resp.ok){fallback="Сервер алдаа: "+resp.status;continue;}
        const data=await resp.json();
        if(data.error){fallback=data.error.message||"API алдаа";continue;}
        const text=(data.content||[]).map(c=>c.text||"").join("");
        if(!text){fallback="Хоосон хариулт";continue;}
        parsed=safeJSON(text);
        if(!parsed)fallback=text.slice(0,300);
      }catch(e){fallback="Холболтын алдаа: "+(e.message||"Интернэт шалгана уу");}
    }
    setPestProgress("");
    if(parsed&&parsed.pest_name){
      const dangerMap={low:"Бага",medium:"Дунд",high:"Өндөр",critical:"Маш өндөр"};
      const dangerColor={low:"#4ade80",medium:"#fbbf24",high:"#f97316",critical:"#ef4444"};
      setPestResult({...parsed,dangerLabel:dangerMap[parsed.danger]||"Дунд",dangerColor:dangerColor[parsed.danger]||"#fbbf24"});
      bumpStat("diagnoses");
    }else{
      setPestResult({pest_name:"Тодорхойлогдсонгүй",description:fallback||"Зургийг таниж чадсангүй.",danger:"medium",dangerLabel:"Тодорхойгүй",dangerColor:"#fbbf24",prevention:"Ойрын агрономичид зургийг харуулж зөвлөгөө авахыг зөвлөж байна."});
    }
    setPestLoading(false);
  };

  const clearExtraPhoto=()=>{
    extraSelection.current++;setExtraImg(null);setExtraPhotoPending(false);setExtraPhotoError("");
    if(extraRef.current)extraRef.current.value="";
  };
  const resetDiag=()=>{clearExtraPhoto();imageSelection.current++;setImagePending(false);setImageError("");setCrop("");setImg(null);setResult(null);if(fRef.current)fRef.current.value="";};

  /* ═══ TEXT FORMATTER — numbered lists, bullets, paragraphs ═══ */
  const Fmt=({text,color})=>{
    if(!text)return null;
    const c=color||"var(--t)";
    // Split into lines/segments by newlines or numbered patterns
    const raw=String(text)
      .replace(/(\d+)\)\s*/g,"\n$1) ")           // "1) " on new line
      .replace(/(\d+)\.\s+(?=[А-ЯA-ZҮӨ])/g,"\n$1. ")  // "1. Текст" only when followed by uppercase letter
              // bullet on new line
      .replace(/\n{3,}/g,"\n\n");

    const lines=raw.split("\n").map(l=>l.trim()).filter(Boolean);

    return <div style={{display:"flex",flexDirection:"column",gap:6}}>
      {lines.map((line,i)=>{
        // Numbered item: "1) ..." or "1. ..."
        const numMatch=line.match(/^(\d+)[.)]\s*(.*)/);
        if(numMatch){
          return <div key={i} style={{display:"flex",gap:8,alignItems:"flex-start"}}>
            <span style={{minWidth:22,height:22,borderRadius:6,background:"rgba(255,255,255,.06)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:c,flexShrink:0,marginTop:1}}>{numMatch[1]}</span>
            <span style={{fontSize:13,lineHeight:1.65,color:"var(--t)"}}>{numMatch[2]}</span>
          </div>;
        }
        // Bullet item: "• ..." -> render as plain text
        if(line.startsWith("•")){
          return <p key={i} style={{fontSize:13,lineHeight:1.65,color:"var(--t)",margin:0,paddingLeft:4}}>{line.slice(1).trim()}</p>;
        }
        // Sub-item with dash: "- ..."
        if(line.startsWith("-")){
          return <p key={i} style={{fontSize:12,lineHeight:1.6,color:"var(--t2)",margin:0,paddingLeft:8}}>{line.slice(1).trim()}</p>;
        }
        // Bold-like header: text ending with ":"
        if(line.endsWith(":")){
          return <div key={i} style={{fontSize:13,fontWeight:600,color:c,marginTop:i>0?4:0}}>{line}</div>;
        }
        // Regular paragraph
        return <p key={i} style={{fontSize:13,lineHeight:1.65,color:"var(--t)",margin:0}}>{line}</p>;
      })}
    </div>;
  };

  const handleImage=async(file)=>{
    if(!file)return;
    clearExtraPhoto();
    const selection=++imageSelection.current;
    setImagePending(true);setImageError("");setImg(null);setResult(null);
    try{
      const prepared=await prepareDiagnosisImage(file);
      if(selection===imageSelection.current)setImg(prepared);
    }catch(error){
      if(selection===imageSelection.current)setImageError(error.message);
    }finally{
      if(selection===imageSelection.current)setImagePending(false);
    }
  };

  const handleExtraImage=async(file)=>{
    if(!file)return;
    const selection=++extraSelection.current;
    setExtraPhotoPending(true);setExtraPhotoError("");setExtraImg(null);
    try{
      // Together with the primary photo, the encoded images are at most 3.6 MB.
      const prepared=await prepareDiagnosisImage(file,1_100_000);
      if(selection===extraSelection.current)setExtraImg(prepared);
    }catch(error){
      if(selection===extraSelection.current)setExtraPhotoError(error.message);
    }finally{
      if(selection===extraSelection.current)setExtraPhotoPending(false);
    }
  };

  /* robust JSON extractor - handles markdown fences, trailing commas, malformed JSON */
  const safeJSON=(text)=>{
    if(!text)return null;
    // Strip markdown code fences
    let raw=text;
    const fence=raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if(fence)raw=fence[1].trim();
    // Find outermost JSON object
    let depth=0,start=-1;
    for(let i=0;i<raw.length;i++){
      if(raw[i]==="{"){if(start<0)start=i;depth++;}
      if(raw[i]==="}"){depth--;if(depth===0&&start>=0){
        const chunk=raw.slice(start,i+1);
        try{return JSON.parse(chunk);}catch{
          // Fix common issues: trailing commas, unescaped newlines
          const fixed=chunk.replace(/,\s*([}\]])/g,"$1").replace(/[\r\n]+/g," ").replace(/\t/g," ");
          try{return JSON.parse(fixed);}catch{/* try next brace pair */}
        }
        start=-1;
      }}
    }
    return null;
  };

  /* Find best matching disease from DB for fallback */
  const findDBMatch=(cropKey, diseaseName)=>{
    const search=(diseaseName||"").toLowerCase();
    let candidates=[];
    if(cropKey&&DB[cropKey])candidates=DB[cropKey].diseases;
    else candidates=Object.values(DB).flatMap(c=>c.diseases);
    return candidates.find(d=>search.includes(d.name.toLowerCase())||d.name.toLowerCase().includes(search))||null;
  };

  /* ═══ DIAGNOSE ═══ */
  const [progress,setProgress]=useState("");
  const diagnose=async()=>{
    if(!img||loading||extraPhotoPending)return;
    if(!user)return setModal("login");
    setLoading(true);setResult(null);setProgress("Зургийг бэлдэж байна...");

    // Build comprehensive DB context
    let dbCtx="\n\n===== УРГАМЛЫН ӨВЧНИЙ МЭДЛЭГИЙН САН =====\n";
    if(crop&&DB[crop]){
      dbCtx+="["+DB[crop].name+" таримлын бүх мэдэгдэж буй өвчнүүд]\n";
      DB[crop].diseases.forEach((d,i)=>{
        dbCtx+=(i+1)+". "+d.name+"\n   Үүсгэгч: "+d.pathogen+"\n   Төрөл: "+d.type+" | Хүндийн зэрэг: "+d.severity+
          "\n   Шинж тэмдэг: "+d.symptoms+"\n   Эмчилгээ: "+d.treatment+"\n\n";
      });
    }else{
      Object.entries(DB).forEach(([k,c])=>{
        dbCtx+="["+c.icon+" "+c.name+"]\n";
        c.diseases.forEach(d=>{
          dbCtx+="• "+d.name+" ("+d.pathogen+") ["+d.type+"]: "+d.symptoms+" → "+d.treatment+"\n";
        });
        dbCtx+="\n";
      });
    }

    const tierNote=isVip
      ?"\n\n[VIP ГОРИМ] Маш нарийвчилсан мэргэжлийн хариулт өгнө:\n- Микроскопийн шинжилгээний зөвлөмж\n- Биологийн хяналтын арга\n- Дифференциал оношлогоо (ижил шинж тэмдэгтэй бусад өвчнөөс ялгах)\n- Монгол орны уур амьсгалд тусгай зөвлөмж"
      :isPrem?"\n\n[PREMIUM ГОРИМ] Дэлгэрэнгүй хариулт: дифференциал оношлогоо, нарийвчилсан зөвлөмж оруул."
      :"";

    const systemMsg=`Чи Монголын ургамлын өвчний оношлогооны мэргэжилтэн AI. Чиний гол зорилго: хэрэглэгчийн оруулсан зургийг нягтлан шинжилж, ургамлын өвчнийг оношилж, эмчлэх арга болон урьдчилан сэргийлэх аргыг ТУСДАА, ДЭЛГЭРЭНГҮЙ бичих юм.

ЧУХАЛ ДҮРМҮҮД:
1. Зөвхөн нэг JSON объект хариулна — тайлбар, markdown, код блок БИЧИХГҮЙ
2. JSON-ий өмнө ба хойно ямар ч текст байхгүй
3. Зураг хангалтгүй бол treatment, prevention хоосон байна.
4. Бүх текст Монгол хэлээр байна
${VISUAL_EVIDENCE_RULES}`;

    const extraForRequest=extraImg;
    const userMsg=`Өгсөн зургийг нягтлан шинжлээд доорх JSON бүтцийг бөглөнө үү.
${extraForRequest?"Эхний зураг нь үндсэн, хоёр дахь нь нэмэлт өнцөг. Хоёуланг нь харьцуул.":""}
${dbCtx}
${crop?"Хэрэглэгч сонгосон таримал: "+DB[crop]?.name:"Таримлыг зургаас тодорхойлно уу."}${tierNote}

ЧУХАЛ ФОРМАТ:
- treatment, prevention, description, details талбаруудыг ДУГААРЛАЖ бичнэ.
- Жишээ: "1) Эхний алхам. 2) Хоёр дахь алхам. 3) Гурав дахь алхам."
- Мөр бүр тусдаа санааг илэрхийлнэ. 
- treatment = Одоо хийх эмчилгээ. Химийн бэлдмэл нэр, тун, хэрэглэх арга, биологийн арга, механик арга.
- prevention = Ирээдүйд сэргийлэх арга. Сэлгэх тариалалт, тэсвэртэй сорт, хөрс боловсруулах, ариутгал.
- description = Зургаас харагдаж буй шинж тэмдгүүд дугаарлан.

JSON БҮТЭЦ:
{"disease_name":"өвчний Монгол нэр","pathogen":"латин нэр","type":"fungal эсвэл bacterial эсвэл viral эсвэл protist эсвэл abiotic эсвэл complex","severity":"low эсвэл medium эсвэл high эсвэл critical","confidence":75,"description":"1) Эхний шинж тэмдэг. 2) Хоёр дахь шинж тэмдэг. 3) Гурав дахь.","treatment":"1) Химийн арга: бэлдмэлийн нэр, тун. 2) Биологийн арга. 3) Механик арга.","prevention":"1) Сэлгэх тариалалт. 2) Тэсвэртэй сорт. 3) Үрийн ариутгал. 4) Хөрс боловсруулах.","details":"1) Дифференциал оношлогоо. 2) Нэмэлт мэдээлэл.","visual_evidence":${VISUAL_EVIDENCE_SCHEMA}}`;

    const imgData=img.split(",")[1];
    const mt=img.startsWith("data:image/png")?"image/png":img.startsWith("data:image/webp")?"image/webp":"image/jpeg";

    let parsed=null;
    let fallback="";
    // A pilot photo is a single paid attempt even if a response is unusable.
    const maxAttempts=1;

    for(let attempt=1;attempt<=maxAttempts&&!parsed;attempt++){
      setProgress(attempt===1?"AI зургийг шинжилж байна...":attempt===2?"Дахин оролдож байна ("+attempt+"/"+maxAttempts+")...":"Сүүлийн оролдлого...");
      try{
        const extraNote=attempt>1?"\n\nАнхааруулга: Зөвхөн JSON объект. { } хаалтаар эхэлж төгсөнө. Markdown, тайлбар бичихгүй. visual_evidence заавал бөглөнө!":"";
        const resp=await api("/api/chat",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({
            model:"claude-sonnet-5",
            max_tokens:3000,
            thinking:{type:"disabled"},
            system:systemMsg,
            messages:[{role:"user",content:[
              {type:"image",source:{type:"base64",media_type:mt,data:imgData}},
              ...(extraForRequest?[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:extraForRequest.split(",")[1]}}]:[]),
              {type:"text",text:userMsg+extraNote}
            ]}]
          }),
        });
        const blocked=await aiBlocked(resp);
        if(blocked){fallback=blocked;break;}
        if(!resp.ok){
          const errText=await resp.text().catch(()=>"");
          fallback="Сервер алдаа ("+resp.status+"): "+(errText.slice(0,100)||"Дахин оролдоно уу");
          continue;
        }
        const data=await resp.json();
        if(data.error){fallback=data.error.message||"API алдаа";continue;}
        const text=(data.content||[]).map(c=>c.text||"").join("");
        if(!text){fallback="Хоосон хариулт ирлээ";continue;}
        parsed=safeJSON(text);
        if(!parsed)fallback=text.slice(0,300);
      }catch(e){
        fallback="Холболтын алдаа: "+(e.message||"Интернэт холболтоо шалгана уу");
      }
    }

    setProgress("");

    const visual=screenDiagnosis(parsed,crop,{distinctPhotos:extraForRequest&&extraForRequest!==img?2:1});
    if(visual.status==="needs_photo"){
      setResult({
        disease_name:visual.rust?"Зэв сэжигтэй, төрөл тодорхойгүй":"Зураг хангалтгүй, онош тодорхойгүй",
        needsPhoto:true,
        followUp:visual.followUp,
        description:"",
        source:"needs_photo",
      });
      setLoading(false);
      return;
    }
    if(parsed&&parsed.disease_name){
      const validSev=["low","medium","high","critical"];
      const validType=["fungal","bacterial","viral","protist","abiotic","complex"];
      // Get DB fallback for treatment/prevention if AI missed them
      const dbMatch=findDBMatch(crop,parsed.disease_name);
      const res={
        disease_name:String(parsed.disease_name||"Тодорхойгүй"),
        pathogen:String(parsed.pathogen||dbMatch?.pathogen||""),
        type:normalizeDiagnosticType(validType.includes(parsed.type)?parsed.type:(dbMatch?.type||"complex"),parsed.pathogen||dbMatch?.pathogen),
        severity:validSev.includes(parsed.severity)?parsed.severity:(dbMatch?.severity||"medium"),
        confidence:Math.max(0,Math.min(100,Number(parsed.confidence)||70)),
        description:String(parsed.description||"Зургаас шинж тэмдэг илэрсэн."),
        treatment:String(parsed.treatment||dbMatch?.treatment||"Мэргэжилтэнд хандана уу."),
        prevention:String(parsed.prevention||"Сэлгэх тариалалт, тэсвэртэй сорт сонгох, үрийн материалыг ариутгах."),
        details:String(parsed.details||""),
        source:"ai",
      };
      if(visual.status==="syndrome"&&visual.candidate==="cucumber_powdery_mildew"){
        res.disease_name="Хэмхийн гуалах";
        res.pathogen="";
        res.confidence=0;
        res.description="Зурагт гуалах өвчний шинж нийцэж байна. Үүсгэгчийн зүйлийг зөвхөн зургаар ялгахгүй.";
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="syndrome"&&["apple_scab","apple_brown_rot"].includes(visual.candidate)){
        res.disease_name=visual.candidate==="apple_scab"?"Алимны цахлай":"Алимны хүрэн илжрэл";
        res.pathogen="";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="syndrome"&&["grape_downy","grape_powdery"].includes(visual.candidate)){
        res.disease_name=visual.candidate==="grape_downy"?"Усан үзмийн хуурамч гуалах":"Усан үзмийн гуалах";
        res.pathogen="";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="syndrome"&&["onion_smut","onion_neck_rot"].includes(visual.candidate)){
        res.disease_name=visual.candidate==="onion_smut"?"Сонгины харуу":"Сонгины хүзүүвчийн илжрэл";
        res.pathogen="";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="syndrome"&&["potato_late_blight","potato_ring_rot"].includes(visual.candidate)){
        res.disease_name=visual.candidate==="potato_late_blight"?"Төмсний фитофтор сэжигтэй":"Төмсний цагирган илжрэл сэжигтэй";
        res.pathogen="";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="syndrome"&&["wheat_loose_smut","wheat_head_blight"].includes(visual.candidate)){
        res.disease_name=visual.candidate==="wheat_loose_smut"?"Буудайн тоост харуу сэжигтэй":"Буудайн түрүүний фузариоз сэжигтэй";
        res.pathogen="";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="syndrome"&&visual.candidate==="wheat_stem_rust"){
        res.disease_name="Буудайн ишний зэв сэжигтэй";
        res.pathogen="";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      if(visual.status==="provisional"){
        const leaf=visual.candidate==="leaf_rust";
        res.disease_name=leaf?"Буудайн навчны бор зэв":"Буудайн шар зэв";
        res.pathogen=leaf?"Puccinia triticina":"Puccinia striiformis";
        res.confidence=0;
        res.description=visual.observation;
        res.treatment="";
        res.prevention="";
        res.details="";
        res.provisional=true;
      }
      setResult(res);
      const thumb=await makeThumb(img);
      setHist(h=>[{...res,date:new Date().toLocaleString(),thumb},...h].slice(0,30));
      bumpStat("diagnoses");
    }else{
      // Fallback result with meaningful info
      setResult({
        disease_name:"Оношлогоо тодорхойлогдсонгүй",
        description:fallback||"Зургийг таниж чадсангүй. Илүү ойроос зургийг дахин авна уу.",
        source:"fallback",
      });
    }
    setLoading(false);
  };

  const filtered=search?allD.filter(d=>(d.name+d.crop+d.pathogen+d.symptoms).toLowerCase().includes(search.toLowerCase())):allD;
  const filteredP=search?PEST_DB.filter(p=>(p.name+p.host+p.latin+p.damage).toLowerCase().includes(search.toLowerCase())):PEST_DB;

  /* Android-ын "буцах" товч: цонх хаах → үндсэн таб → зураг цэвэрлэх → апп-аас гарах */
  const backRef=useRef(null);
  backRef.current=()=>{
    if(modal){setModal(null);return;}
    if(tab!=="diagnose"){setTab("diagnose");return;}
    if(result||img){resetDiag();return;}
    CapApp.exitApp();
  };
  useEffect(()=>{
    if(!isNative)return;
    const h=CapApp.addListener("backButton",()=>backRef.current?.());
    return ()=>{h.then(x=>x.remove());};
  },[]);
  useEffect(()=>{window.scrollTo(0,0);},[tab]);
  const initial=(user?.name||"?").trim().charAt(0).toUpperCase();

  /* ═══════════ RENDER ═══════════ */
  return (
    <div className="app">
      <style>{CSS}</style>

      {/* NAV */}
      <div className="nav">
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:22,cursor:"pointer"}} onClick={()=>setTab("diagnose")}>🌿</span>
          <span style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700,color:"var(--g)",cursor:"pointer"}} onClick={()=>setTab("diagnose")}>PlantAI</span>
          {isPrem&&<span className={isVip?"vbadge":"pbadge"}>{isVip?"VIP":"PREMIUM"}</span>}
        </div>
        <div className="nav-desk" style={{display:"flex",alignItems:"center",gap:4}}>
          <button className="btn" onClick={()=>setTab("chat")} style={{padding:"5px 10px",fontSize:11,background:tab==="chat"?"var(--bg3)":"transparent",color:tab==="chat"?"var(--g)":"var(--t3)",border:"none"}}>💬 Зөвлөх</button>
          <button className="btn" onClick={()=>setTab("calendar")} style={{padding:"5px 10px",fontSize:11,background:tab==="calendar"?"var(--bg3)":"transparent",color:tab==="calendar"?"var(--g)":"var(--t3)",border:"none"}}>🌤 Хуанли</button>
          <button className="btn" onClick={()=>setTab("encyclopedia")} style={{padding:"5px 10px",fontSize:11,background:tab==="encyclopedia"?"var(--bg3)":"transparent",color:tab==="encyclopedia"?"var(--g)":"var(--t3)",border:"none"}}>📚 Лавлах</button>
          <button className="btn" onClick={()=>setTab("history")} style={{padding:"5px 10px",fontSize:11,background:tab==="history"?"var(--bg3)":"transparent",color:tab==="history"?"var(--g)":"var(--t3)",border:"none"}}>📋 Түүх</button>
          <div style={{width:1,height:16,background:"var(--border)",margin:"0 4px"}}/>
          {user?(
            <>
              <span onClick={()=>setModal("account")} title="Бүртгэл" style={{fontSize:12,color:"var(--t2)",cursor:"pointer"}}>{user.name}</span>
              {user?.vip?.status==="pending"&&<span style={{fontSize:10,fontWeight:600,color:"var(--gold)",background:"rgba(251,191,36,.1)",border:"1px solid rgba(251,191,36,.25)",borderRadius:8,padding:"3px 8px"}}>⏳ Хүлээгдэж байна</span>}
              {!isPrem&&user?.vip?.status!=="pending"&&<button className="btn btn-gold" style={{padding:"5px 10px",fontSize:10}} onClick={()=>setModal("pricing")}>⭐ Эрх</button>}
              {isPrem&&!isVip&&<button className="btn" style={{padding:"5px 10px",fontSize:10,background:"linear-gradient(135deg,#a78bfa,#7c3aed)",color:"#fff"}} onClick={()=>setModal("pricing")}>💎 VIP</button>}
              <button className="btn btn-o" style={{padding:"5px 10px",fontSize:11}} onClick={logout}>Гарах</button>
            </>
          ):(
            <>
              <button className="btn btn-o" style={{padding:"5px 12px",fontSize:12}} onClick={()=>{setModal("login");setErr("");setForm({name:"",email:"",pw:""});}}>Нэвтрэх</button>
              <button className="btn btn-g" style={{padding:"5px 12px",fontSize:12}} onClick={()=>{setModal("register");setErr("");setForm({name:"",email:"",pw:""});}}>Бүртгүүлэх</button>
            </>
          )}
          <div style={{width:1,height:16,background:"var(--border)",margin:"0 4px"}}/>
          <div style={{position:"relative"}}>
            <button onClick={openAgroConsole} className="btn" style={{padding:"5px 10px",fontSize:11,fontWeight:600,color:"var(--gold)",border:"1px solid rgba(251,191,36,.3)",background:"transparent",borderRadius:9,display:"flex",alignItems:"center",gap:4,whiteSpace:"nowrap"}}>🚁 АгроКонсол{user?.tier!=="vip"&&" 🔒"}</button>
            {agroMsg&&<div style={{position:"absolute",top:"calc(100% + 6px)",right:0,background:"var(--bg2)",border:"1px solid var(--red)",borderRadius:8,padding:"6px 10px",fontSize:11,color:"var(--red)",whiteSpace:"nowrap",zIndex:20}}>{agroMsg}</div>}
          </div>
        </div>
        <div className="nav-mob" style={{alignItems:"center",gap:8}}>
          {user?(
            <button className="avatar" onClick={()=>setModal("account")} aria-label="Бүртгэл">{initial}</button>
          ):(
            <button className="btn btn-g" style={{padding:"7px 16px",fontSize:12}} onClick={()=>{setModal("login");setErr("");setForm({name:"",email:"",pw:""});}}>Нэвтрэх</button>
          )}
        </div>
      </div>

      {/* HERO */}
      {(tab==="diagnose"||tab==="soil"||tab==="weed"||tab==="pest")&&<div className="up hero" style={{position:"relative",textAlign:"center",padding:"34px 16px 16px",overflow:"hidden"}}>
        <div className="orb" style={{width:260,height:260,background:"rgba(74,222,128,.16)",top:-90,left:"12%"}}/>
        <div className="orb" style={{width:220,height:220,background:"rgba(251,191,36,.12)",top:-60,right:"10%",animationDelay:"2s"}}/>
        <div style={{position:"relative",zIndex:1}}>
          <div className="float hero-big" style={{fontSize:52,lineHeight:1}}>🌱</div>
          <h1 className="gradtxt hero-big" style={{fontFamily:"'Playfair Display',serif",fontSize:38,fontWeight:700,marginTop:4}}>PlantAI</h1>
          <p className="hero-tag" style={{color:"var(--t)",fontSize:16,fontWeight:600,marginTop:8,maxWidth:520,marginInline:"auto"}}>Ургамлын өвчний зургийг оруулж өвчнийг нь оношил, хэрхэн эмчлэх талаар мэдэж аваарай</p>
          <p className="hero-big" style={{color:"var(--t2)",fontSize:13,marginTop:6}}>Монголын тариаланчдын AI туслах • Зурагт үндэслэсэн урьдчилсан дүгнэлт</p>
          <div className="hero-big" style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center",marginTop:14}}>
            <span className="chip">✅ {allD.length}+ өвчин оношилдог</span>
            <span className="chip">📷 Зургаар шинжилнэ</span>
            <span className="chip">🌐 Бүрэн Монголоор</span>
            <span className="chip">🌾 {Object.keys(DB).length} таримал</span>
          </div>
        </div>
      </div>}

      {/* TABS */}
      {(tab==="diagnose"||tab==="soil"||tab==="weed"||tab==="pest")&&<div className="atabs" style={{display:"flex",justifyContent:"center",gap:8,padding:"0 16px 14px",flexWrap:"wrap"}}>
        <button className="btn" onClick={()=>setTab("diagnose")} style={{flex:1,maxWidth:220,padding:"12px 16px",fontSize:14,fontWeight:600,background:tab==="diagnose"?"var(--g3)":"var(--bg3)",color:tab==="diagnose"?"#fff":"var(--t3)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>🔬 Ургамлын өвчин оношлогоо</button>
        <button className="btn" onClick={()=>setTab("soil")} style={{flex:1,maxWidth:220,padding:"12px 16px",fontSize:14,fontWeight:600,background:tab==="soil"?"linear-gradient(135deg,#854d0e,#a16207)":"var(--bg3)",color:tab==="soil"?"#fff":"var(--t3)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>🌍 Хөрсний шинжилгээ</button>
        <button className="btn" onClick={()=>setTab("weed")} style={{flex:1,maxWidth:220,padding:"12px 16px",fontSize:14,fontWeight:600,background:tab==="weed"?"linear-gradient(135deg,#b91c1c,#dc2626)":"var(--bg3)",color:tab==="weed"?"#fff":"var(--t3)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>🍃 Хог ургамал таних</button>
        <button className="btn" onClick={()=>setTab("pest")} style={{flex:1,maxWidth:220,padding:"12px 16px",fontSize:14,fontWeight:600,background:tab==="pest"?"linear-gradient(135deg,#c2410c,#ea580c)":"var(--bg3)",color:tab==="pest"?"#fff":"var(--t3)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>🐛 Хортон шавж таних</button>
      </div>}

      <div style={{maxWidth:680,margin:"0 auto",padding:"0 16px 36px"}}>

        {/* ══════ DIAGNOSE ══════ */}
        {tab==="diagnose"&&(
          <div className="up">
            {!result?(
              <>
                {/* Image upload */}
                <div className="glass" style={{padding:20,marginBottom:12}}>
                  <input type="file" ref={fRef} accept="image/*" onChange={e=>{handleImage(e.target.files?.[0]);e.target.value="";}} style={{display:"none"}}/>
                  {img?(
                    <div>
                      <div style={{position:"relative",marginBottom:12}}>
                        <img src={img} alt="" style={{width:"100%",maxHeight:280,objectFit:"cover",borderRadius:12}}/>
                        <button onClick={resetDiag} style={{position:"absolute",top:8,right:8,background:"rgba(0,0,0,.7)",color:"#fff",border:"none",borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12}}>✕</button>
                      </div>
                      <div style={{fontSize:12,color:"var(--g)",textAlign:"center"}}>✅ Зураг бэлэн</div>
                    </div>
                  ):(
                    <div className="upload" onClick={()=>fRef.current?.click()}>
                      <div style={{fontSize:48,marginBottom:8}}>📷</div>
                      <div style={{color:"var(--g)",fontSize:16,fontWeight:600,marginBottom:4}}>Ургамлын зургаа оруулна уу</div>
                      <div style={{color:"var(--t3)",fontSize:12}}>Өвчилсөн навч, иш, жимс, булцууны зураг</div>
                      <PhotoButtons onPick={handleImage} galleryRef={fRef}/>
                    </div>
                  )}
                  {imagePending&&<p role="status" style={{fontSize:13}}>Зургийг бэлдэж байна…</p>}
                  {imageError&&<p role="alert" style={{fontSize:13,color:"var(--t)"}}>{imageError}</p>}
                </div>

                {/* Crop select */}
                {img&&(
                  <div className="glass up" style={{padding:14,marginBottom:12}}>
                    <div style={{fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:8}}>Таримал сонгох <span style={{fontWeight:400,color:"var(--t3)"}}>(заавал биш)</span></div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                      {Object.entries(DB).map(([k,c])=>(
                        <button key={k} onClick={()=>setCrop(crop===k?"":k)} style={{padding:"5px 12px",borderRadius:9,fontSize:12,border:"1px solid",borderColor:crop===k?"var(--g)":"var(--border)",background:crop===k?"rgba(74,222,128,.1)":"var(--bg2)",color:crop===k?"var(--g)":"var(--t3)",cursor:"pointer",fontFamily:"inherit"}}>{c.icon} {c.name}</button>
                      ))}
                    </div>
                  </div>
                )}

                {img&&(
                  <div className="glass" style={{padding:14,marginBottom:12}}>
                    <input type="file" ref={extraRef} accept="image/*" style={{display:"none"}} onChange={e=>{handleExtraImage(e.target.files?.[0]);e.target.value="";}}/>
                    <button type="button" className="btn btn-o" disabled={loading||extraPhotoPending} onClick={()=>extraRef.current?.click()}>{extraImg?"Нэмэлт зургаа солих":"Нэмэлт зураг оруулах"}</button>
                    <p style={{fontSize:12,marginTop:8}}>Өвчилсөн хэсгийг бүтнээр нь болон шинж тэмдгийг ойроос авсан хоёр зураг тустай.</p>
                    {extraImg&&<><img src={extraImg} alt="Нэмэлт зураг" style={{maxWidth:120,maxHeight:90,verticalAlign:"middle"}}/> <button type="button" disabled={loading} className="btn btn-o" onClick={clearExtraPhoto}>Хасах</button></>}
                    {extraPhotoPending&&<p role="status">Нэмэлт зургийг бэлдэж байна…</p>}
                    {extraPhotoError&&<p role="alert">{extraPhotoError}</p>}
                  </div>
                )}

                {/* Diagnose button */}
                {img&&(
                  <button className="btn btn-g" onClick={diagnose} disabled={loading||extraPhotoPending} style={{width:"100%",padding:14,fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",gap:8,animation:!loading?"pulse 2s infinite":"none"}}>
                    {loading?(<><span className="loader"/> {progress||"Зургийг шинжилж байна..."}</>):"🔬 Оношлогоо хийх"}
                  </button>
                )}
                {!user&&img&&<p style={{textAlign:"center",marginTop:8,fontSize:12,color:"var(--t3)"}}>Оношлогоо хийхийн тулд <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>setModal("login")}>нэвтрэх</span> шаардлагатай</p>}
              </>
            ):(
              /* ═══ RESULT ═══ */
              <div className="up" style={{display:"flex",flexDirection:"column",gap:12}}>

                {/* Header */}
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  {img&&<img src={img} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:10,border:"1px solid var(--border)"}}/>}
                  <div style={{flex:1}}>
                    <div style={{fontSize:11,color:"var(--t3)"}}>Оношлогооны үр дүн</div>
                    {crop&&<div style={{fontSize:11,color:"var(--t3)"}}>{DB[crop]?.icon} {DB[crop]?.name}</div>}
                  </div>
                  <button className="btn btn-o" onClick={resetDiag} style={{padding:"6px 14px",fontSize:12}}>📷 Шинэ зураг</button>
                </div>

                {/* 1. Diagnosis */}
                <div className="glass" style={{padding:20}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                    <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"var(--g)"}}>{result.disease_name}</h3>
                    {result.severity&&<span className="sev" style={{background:sevMap[result.severity]?.bg,color:sevMap[result.severity]?.c}}>{sevMap[result.severity]?.l}</span>}
                  </div>
                  {result.provisional&&<p style={{fontSize:13,marginBottom:10}}>Зурагт үндэслэсэн урьдчилсан онош. Арга хэмжээ авахаас өмнө агрономичоор баталгаажуулна уу.</p>}
                  {result.needsPhoto&&(
                    <div role="status">
                      <p style={{fontSize:14,lineHeight:1.6,marginBottom:10}}>{result.followUp==="wheat_head_views" ? "Ижил ургамлын түрүүг бүтнээр нь, дараа нь гэмтсэн түрүүхэйнүүдийг өдрийн гэрэлд ойроос аваарай." : result.followUp==="grape_leaf_sides" ? "Ижил навчны дээд ба ар талыг өдрийн гэрэлд тус тусад нь ойроос аваарай." : result.followUp==="onion_neck_and_leaf" ? "Сонгиныг бүтнээр нь, дараа нь хүзүү эсвэл навч дээрх гэмтлийг тод харагдахаар ойроос аваарай." : result.followUp==="potato_leaf_and_tuber" ? "Толботой навчны дээд ба ар талыг тусад нь ойроос аваарай. Хэрэв булцууны огтлолын зураг байгаа бол хавсаргаарай." : "Өдрийн гэрэлд нэг зургийг өвчилсөн хэсэг бүтнээрээ харагдахаар, нөгөөг шинж тэмдэг тод харагдахаар ойроос аваарай."}</p>
                      {result.followUp==="wheat_stem_views"&&<p style={{fontSize:13,marginBottom:8}}>Ижил ургамлын иш, навчны углуургыг бүтнээр нь, дараа нь гэмтсэн хэсгийг ойроос аваарай.</p>}
                      <button className="btn btn-o" onClick={()=>setResult(null)}>Зургаа нэмэх эсвэл солих</button>
                    </div>
                  )}
                  {result.pathogen&&(
                    <div style={{fontSize:12,color:"var(--t3)",marginBottom:12,fontStyle:"italic"}}>
                      {typeL[result.type]||""} • {result.pathogen}
                      {result.confidence>0&&<span style={{marginLeft:6,background:"rgba(74,222,128,.1)",padding:"1px 7px",borderRadius:8,color:"var(--g)",fontStyle:"normal",fontWeight:600}}>{result.confidence}%</span>}
                    </div>
                  )}
                  {result.description&&(
                    <div>
                      <div style={{fontSize:13,fontWeight:600,color:"var(--t2)",marginBottom:5}}>📋 Шинж тэмдэг</div>
                      <Fmt text={result.description} color="var(--t2)"/>
                    </div>
                  )}
                </div>

                {/* 2. Treatment - SEPARATE card */}
                {result.treatment&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(74,222,128,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(74,222,128,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>💊</div>
                      <div>
                        <div style={{fontSize:15,fontWeight:700,color:"var(--g)"}}>Эмчлэх арга</div>
                        <div style={{fontSize:11,color:"var(--t3)"}}>Одоо хийх ёстой арга хэмжээ</div>
                      </div>
                    </div>
                    <div style={{background:"rgba(74,222,128,.04)",padding:14,borderRadius:12,border:"1px solid rgba(74,222,128,.08)"}}>
                      <Fmt text={result.treatment} color="var(--g)"/>
                    </div>
                  </div>
                )}

                {/* 3. Prevention - SEPARATE card */}
                {result.prevention&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(251,191,36,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(251,191,36,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🛡</div>
                      <div>
                        <div style={{fontSize:15,fontWeight:700,color:"var(--gold)"}}>Урьдчилан сэргийлэх</div>
                        <div style={{fontSize:11,color:"var(--t3)"}}>Дараа жил/улирлаас авах арга хэмжээ</div>
                      </div>
                    </div>
                    <div style={{background:"rgba(251,191,36,.04)",padding:14,borderRadius:12,border:"1px solid rgba(251,191,36,.08)"}}>
                      <Fmt text={result.prevention} color="var(--gold)"/>
                    </div>
                  </div>
                )}

                {/* 4. Premium/VIP details */}
                {result.details&&isPrem&&(
                  <div className="glass" style={{padding:20,borderColor:isVip?"rgba(167,139,250,.2)":"rgba(251,191,36,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:isVip?"rgba(167,139,250,.1)":"rgba(251,191,36,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{isVip?"💎":"⭐"}</div>
                      <div>
                        <div style={{fontSize:15,fontWeight:700,color:isVip?"var(--vip)":"var(--gold)"}}>{isVip?"VIP":"Premium"} дэлгэрэнгүй</div>
                        <div style={{fontSize:11,color:"var(--t3)"}}>Мэргэжлийн нэмэлт мэдээлэл</div>
                      </div>
                    </div>
                    <div style={{background:isVip?"rgba(167,139,250,.04)":"rgba(251,191,36,.04)",padding:14,borderRadius:12,border:"1px solid "+(isVip?"rgba(167,139,250,.08)":"rgba(251,191,36,.08)")}}>
                      <Fmt text={result.details} color={isVip?"var(--vip)":"var(--gold)"}/>
                    </div>
                  </div>
                )}
                {result.details&&!isPrem&&(
                  <div className="glass" style={{padding:16,textAlign:"center",borderColor:"rgba(251,191,36,.15)"}}>
                    <p style={{fontSize:12,color:"var(--gold)",marginBottom:6}}>⭐ Нэмэлт мэдээлэл Premium / VIP эрхтэй</p>
                    <button className="btn btn-gold" style={{padding:"6px 16px",fontSize:12}} onClick={()=>setModal("pricing")}>Эрх авах</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════ МАРКЕТИНГ — зөвхөн оношлогооны нүүрэнд ══════ */}
        {tab==="diagnose"&&!result&&(
          <div className="up" style={{marginTop:28}}>

            {/* Статистик туузан — бодит, өсдөг тоо */}
            <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:30}}>
              {[
                {n:String(stats.farmers),l:"Идэвхтэй тариаланч"},
                {n:allD.length+"+",l:"Оношилдог өвчин"},
                {n:String(stats.diagnoses),l:"Хийсэн оношлогоо"},
              ].map((s,i)=>(
                <div key={i} className="statc">
                  <div className="gradtxt" style={{fontSize:24,fontWeight:800}}>{s.n}</div>
                  <div style={{fontSize:11,color:"var(--t3)",marginTop:3}}>{s.l}</div>
                </div>
              ))}
            </div>

            {/* Яаж ажилладаг */}
            <div style={{textAlign:"center",marginBottom:16}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,color:"var(--t)"}}>Хэрхэн ажилладаг вэ?</h2>
              <p style={{fontSize:12,color:"var(--t3)",marginTop:4}}>Гурван энгийн алхмаар ургацаа авраарай</p>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12,marginBottom:34}}>
              {[
                {n:1,i:"📷",t:"Зургаа оруул",d:"Өвчилсөн навч, иш, жимсийг гар утсаараа зурагдаад оруулна."},
                {n:2,i:"🤖",t:"AI шинжилнэ",d:"Хиймэл оюун зураг дээрх шинжийг шалгана. Зураг хангалтгүй бол нэмэлт зураг хүснэ."},
                {n:3,i:"💊",t:"Шийдлээ ав",d:"Эмчлэх арга, ямар бэлдмэл, ямар тунгаар хэрэглэхийг Монголоор хэлж өгнө."},
              ].map(s=>(
                <div key={s.n} className="step">
                  <div className="stepn">{s.n}</div>
                  <div style={{fontSize:26,marginBottom:6}}>{s.i}</div>
                  <div style={{fontSize:15,fontWeight:700,color:"var(--g)",marginBottom:4}}>{s.t}</div>
                  <div style={{fontSize:12,color:"var(--t2)",lineHeight:1.5}}>{s.d}</div>
                </div>
              ))}
            </div>

            {/* Сэтгэгдэл */}
            <div style={{textAlign:"center",marginBottom:16}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,color:"var(--t)"}}>Тариаланчид юу гэж байна</h2>
              <p style={{fontSize:12,color:"var(--t3)",marginTop:4}}>⭐⭐⭐⭐⭐ <CountUp to={stats.farmers}/> хэрэглэгчийн итгэл</p>
            </div>
            <div style={{display:"flex",gap:12,overflowX:"auto",paddingBottom:8,marginBottom:34}}>
              {REVIEWS.map((r,i)=>(
                <div key={i} className="tcard">
                  <div style={{color:"var(--gold)",fontSize:13,marginBottom:8}}>★★★★★</div>
                  <p style={{fontSize:13,color:"var(--t)",lineHeight:1.6,marginBottom:12}}>"{r.text}"</p>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:38,height:38,borderRadius:"50%",background:"var(--bg3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{r.crop}</div>
                    <div>
                      <div style={{fontSize:13,fontWeight:600,color:"var(--g)"}}>{r.name}</div>
                      <div style={{fontSize:11,color:"var(--t3)"}}>{r.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Эрх авах CTA — апп дотор харуулахгүй (Google Play Payments бодлого) */}
            {!isPrem&&!isNative&&(
              <div className="glass hovlift" style={{padding:"26px 20px",textAlign:"center",background:"linear-gradient(135deg,rgba(74,222,128,.08),rgba(251,191,36,.06))",borderColor:"var(--border2)"}}>
                <div style={{fontSize:30,marginBottom:6}}>⭐</div>
                <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--t)",marginBottom:6}}>Хязгааргүй ашиглах уу?</h3>
                <p style={{fontSize:13,color:"var(--t2)",maxWidth:440,margin:"0 auto 16px"}}>Premium эрхээр хязгааргүй оношлогоо, AI дэлгэрэнгүй зөвлөмж, бүх өвчний лавлах авна. Эхний 7 хоног бүрэн буцаах баталгаатай.</p>
                <button className="btn btn-gold" style={{padding:"12px 30px",fontSize:15}} onClick={()=>setModal("pricing")}>⭐ Эрхийн төлөвлөгөө үзэх</button>
              </div>
            )}
          </div>
        )}


        {/* ══════ SOIL ANALYSIS ══════ */}
        {tab==="soil"&&(
          <div className="up">
            {!soilResult?(
              <>
                <div className="glass" style={{padding:20,marginBottom:12}}>
                  <input type="file" ref={soilRef} accept="image/*" onChange={e=>handleSoilImage(e.target.files?.[0])} style={{display:"none"}}/>
                  {soilImg?(
                    <div>
                      <div style={{position:"relative",marginBottom:12}}>
                        <img src={soilImg} alt="" style={{width:"100%",maxHeight:280,objectFit:"cover",borderRadius:12}}/>
                        <button onClick={resetSoil} style={{position:"absolute",top:8,right:8,background:"rgba(0,0,0,.7)",color:"#fff",border:"none",borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12}}>✕</button>
                      </div>
                      <div style={{fontSize:12,color:"var(--g)",textAlign:"center"}}>✅ Зураг бэлэн</div>
                    </div>
                  ):(
                    <div className="upload" onClick={()=>soilRef.current?.click()}>
                      <div style={{fontSize:48,marginBottom:8}}>🌍</div>
                      <div style={{color:"var(--g)",fontSize:16,fontWeight:600,marginBottom:4}}>Хөрсний зургаа оруулна уу</div>
                      <div style={{color:"var(--t3)",fontSize:12}}>Талбайн хөрс, хагшаас, малтсан хөрсний зүсэлтийн зураг</div>
                      <PhotoButtons onPick={handleSoilImage} galleryRef={soilRef}/>
                    </div>
                  )}
                </div>
                {soilImg&&(
                  <button className="btn btn-g" onClick={analyzeSoil} disabled={soilLoading} style={{width:"100%",padding:14,fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",gap:8,animation:!soilLoading?"pulse 2s infinite":"none"}}>
                    {soilLoading?(<><span className="loader"/> {soilProgress||"Шинжилж байна..."}</>):"🌍 Хөрс шинжлэх"}
                  </button>
                )}
                {!user&&soilImg&&<p style={{textAlign:"center",marginTop:8,fontSize:12,color:"var(--t3)"}}>Шинжилгээ хийхийн тулд <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>setModal("login")}>нэвтрэх</span> шаардлагатай</p>}
              </>
            ):(
              <div className="up" style={{display:"flex",flexDirection:"column",gap:12}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  {soilImg&&<img src={soilImg} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:10,border:"1px solid var(--border)"}}/>}
                  <div style={{flex:1}}>
                    <div style={{fontSize:11,color:"var(--t3)"}}>Хөрсний шинжилгээ</div>
                    <div style={{fontSize:16,fontWeight:700,color:"var(--g)"}}>{soilResult.soil_type}</div>
                  </div>
                  <button className="btn btn-o" onClick={resetSoil} style={{padding:"6px 14px",fontSize:12}}>🌍 Шинэ зураг</button>
                </div>

                <div className="glass" style={{padding:20}}>
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:14}}>
                    {soilResult.quality&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Чанар</div><div style={{fontSize:16,fontWeight:700,color:soilResult.qualColor}}>{soilResult.qualLabel}</div></div>}
                    {soilResult.ph_estimate&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>pH түвшин</div><div style={{fontSize:16,fontWeight:700,color:"var(--g)"}}>{soilResult.ph_estimate}</div></div>}
                    {soilResult.organic_matter&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Ялзмаг</div><div style={{fontSize:16,fontWeight:700,color:"var(--gold)"}}>{soilResult.organic_matter}</div></div>}
                    {soilResult.moisture&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Чийглэг</div><div style={{fontSize:16,fontWeight:700,color:"#60a5fa"}}>{soilResult.moisture}</div></div>}
                  </div>
                  {soilResult.texture&&<div style={{fontSize:12,color:"var(--t3)",marginBottom:6}}>🧱 Бүтэц: <span style={{color:"var(--t)"}}>{soilResult.texture}</span></div>}
                  {soilResult.color_desc&&<div style={{fontSize:12,color:"var(--t3)",marginBottom:10}}>🎨 Өнгө: <span style={{color:"var(--t)"}}>{soilResult.color_desc}</span></div>}
                  {soilResult.description&&<div style={{marginTop:6}}><div style={{fontSize:13,fontWeight:600,color:"var(--t2)",marginBottom:5}}>📋 Ерөнхий тодорхойлолт</div><Fmt text={soilResult.description} color="var(--t2)"/></div>}
                </div>

                {soilResult.nutrients&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(74,222,128,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(74,222,128,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🧪</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--g)"}}>Шим тэжээлийн бодис</div><div style={{fontSize:11,color:"var(--t3)"}}>Таамаг NPK болон бусад элементүүд</div></div>
                    </div>
                    <div style={{background:"rgba(74,222,128,.04)",padding:14,borderRadius:12,border:"1px solid rgba(74,222,128,.08)"}}><Fmt text={soilResult.nutrients} color="var(--g)"/></div>
                  </div>
                )}

                {soilResult.suitable_crops&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(251,191,36,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(251,191,36,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🌾</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--gold)"}}>Тохирох таримал</div><div style={{fontSize:11,color:"var(--t3)"}}>Энэ хөрсөнд тариалах боломжтой</div></div>
                    </div>
                    <div style={{background:"rgba(251,191,36,.04)",padding:14,borderRadius:12,border:"1px solid rgba(251,191,36,.08)"}}><Fmt text={soilResult.suitable_crops} color="var(--gold)"/></div>
                  </div>
                )}

                {soilResult.recommendations&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(96,165,250,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(96,165,250,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>💡</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"#60a5fa"}}>Зөвлөмж</div><div style={{fontSize:11,color:"var(--t3)"}}>Хөрс сайжруулах арга хэмжээ</div></div>
                    </div>
                    <div style={{background:"rgba(96,165,250,.04)",padding:14,borderRadius:12,border:"1px solid rgba(96,165,250,.08)"}}><Fmt text={soilResult.recommendations} color="#60a5fa"/></div>
                  </div>
                )}

                {soilResult.risks&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(239,68,68,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(239,68,68,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>⚠️</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--red)"}}>Эрсдэл</div><div style={{fontSize:11,color:"var(--t3)"}}>Анхаарах зүйлс</div></div>
                    </div>
                    <div style={{background:"rgba(239,68,68,.04)",padding:14,borderRadius:12,border:"1px solid rgba(239,68,68,.08)"}}><Fmt text={soilResult.risks} color="var(--red)"/></div>
                  </div>
                )}

                {soilResult.details&&isPrem&&(
                  <div className="glass" style={{padding:20,borderColor:isVip?"rgba(167,139,250,.2)":"rgba(251,191,36,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:isVip?"rgba(167,139,250,.1)":"rgba(251,191,36,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{isVip?"💎":"⭐"}</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:isVip?"var(--vip)":"var(--gold)"}}>{isVip?"VIP":"Premium"} дэлгэрэнгүй</div></div>
                    </div>
                    <div style={{background:isVip?"rgba(167,139,250,.04)":"rgba(251,191,36,.04)",padding:14,borderRadius:12,border:"1px solid "+(isVip?"rgba(167,139,250,.08)":"rgba(251,191,36,.08)")}}><Fmt text={soilResult.details} color={isVip?"var(--vip)":"var(--gold)"}/></div>
                  </div>
                )}
                {soilResult.details&&!isPrem&&(
                  <div className="glass" style={{padding:16,textAlign:"center",borderColor:"rgba(251,191,36,.15)"}}>
                    <p style={{fontSize:12,color:"var(--gold)",marginBottom:6}}>⭐ Нэмэлт мэдээлэл Premium / VIP эрхтэй</p>
                    <button className="btn btn-gold" style={{padding:"6px 16px",fontSize:12}} onClick={()=>setModal("pricing")}>Эрх авах</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════ ХОГ УРГАМАЛ ТАНИХ ══════ */}
        {tab==="weed"&&(
          <div className="up">
            {!weedResult?(
              <>
                <div className="glass" style={{padding:16,marginBottom:12}}>
                  <div style={{fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:8}}>Ямар талбайд ургаж байна вэ? (гербицидийн зөвлөмжид нөлөөлнө)</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {[["grain","🌾 Үр тариа"],["potato","🥔 Төмс"],["vegetable","🥬 Ногоо"],["rapeseed","🌻 Рапс"],["fallow","🟤 Уринш"]].map(([k,l])=>(
                      <button key={k} onClick={()=>setWeedCrop(k)} className="btn" style={{padding:"7px 12px",fontSize:12,fontWeight:600,borderRadius:9,background:weedCrop===k?"var(--g3)":"var(--bg2)",color:weedCrop===k?"#fff":"var(--t3)",border:`1px solid ${weedCrop===k?"var(--g3)":"var(--border)"}`}}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="glass" style={{padding:20,marginBottom:12}}>
                  <input type="file" ref={weedRef} accept="image/*" onChange={e=>handleWeedImage(e.target.files?.[0])} style={{display:"none"}}/>
                  {weedImg?(
                    <div>
                      <div style={{position:"relative",marginBottom:12}}>
                        <img src={weedImg} alt="" style={{width:"100%",maxHeight:280,objectFit:"cover",borderRadius:12}}/>
                        <button onClick={resetWeed} style={{position:"absolute",top:8,right:8,background:"rgba(0,0,0,.7)",color:"#fff",border:"none",borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12}}>✕</button>
                      </div>
                      <div style={{fontSize:12,color:"var(--g)",textAlign:"center"}}>✅ Зураг бэлэн</div>
                    </div>
                  ):(
                    <div className="upload" onClick={()=>weedRef.current?.click()}>
                      <div style={{fontSize:48,marginBottom:8}}>🍃</div>
                      <div style={{color:"var(--g)",fontSize:16,fontWeight:600,marginBottom:4}}>Хог ургамлын зургаа оруулна уу</div>
                      <div style={{color:"var(--t3)",fontSize:12}}>Талбай дахь хог ургамлын навч, иш, цэцгийн ойрын зураг</div>
                      <PhotoButtons onPick={handleWeedImage} galleryRef={weedRef}/>
                    </div>
                  )}
                </div>
                {weedImg&&(
                  <button className="btn btn-g" onClick={analyzeWeed} disabled={weedLoading} style={{width:"100%",padding:14,fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",gap:8,animation:!weedLoading?"pulse 2s infinite":"none"}}>
                    {weedLoading?(<><span className="loader"/> {weedProgress||"Таньж байна..."}</>):"🍃 Хог ургамал таних"}
                  </button>
                )}
                {!user&&weedImg&&<p style={{textAlign:"center",marginTop:8,fontSize:12,color:"var(--t3)"}}>Таних функцийг ашиглахын тулд <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>setModal("login")}>нэвтрэх</span> шаардлагатай</p>}
              </>
            ):(
              <div className="up" style={{display:"flex",flexDirection:"column",gap:12}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  {weedImg&&<img src={weedImg} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:10,border:"1px solid var(--border)"}}/>}
                  <div style={{flex:1}}>
                    <div style={{fontSize:11,color:"var(--t3)"}}>Хог ургамал таних</div>
                    <div style={{fontSize:16,fontWeight:700,color:"var(--g)"}}>{weedResult.weed_name}</div>
                    {weedResult.latin_name&&<div style={{fontSize:11,color:"var(--t3)",fontStyle:"italic"}}>{weedResult.latin_name}</div>}
                  </div>
                  <button className="btn btn-o" onClick={resetWeed} style={{padding:"6px 14px",fontSize:12}}>🍃 Шинэ зураг</button>
                </div>

                <div className="glass" style={{padding:20}}>
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:14}}>
                    {weedResult.danger&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Аюулын түвшин</div><div style={{fontSize:16,fontWeight:700,color:weedResult.dangerColor}}>{weedResult.dangerLabel}</div></div>}
                    {weedResult.category&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Төрөл</div><div style={{fontSize:14,fontWeight:700,color:"var(--g)"}}>{weedResult.category}</div></div>}
                    {weedResult.best_timing&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Эмчлэх үе</div><div style={{fontSize:13,fontWeight:700,color:"var(--gold)"}}>{weedResult.best_timing}</div></div>}
                  </div>
                  {weedResult.description&&<div style={{marginTop:6}}><div style={{fontSize:13,fontWeight:600,color:"var(--t2)",marginBottom:5}}>📋 Танин мэдэх шинж</div><Fmt text={weedResult.description} color="var(--t2)"/></div>}
                </div>

                {weedResult.damage&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(239,68,68,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(239,68,68,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>⚠️</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--red)"}}>Учруулах хохирол</div><div style={{fontSize:11,color:"var(--t3)"}}>Ургацад үзүүлэх сөрөг нөлөө</div></div>
                    </div>
                    <div style={{background:"rgba(239,68,68,.04)",padding:14,borderRadius:12,border:"1px solid rgba(239,68,68,.08)"}}><Fmt text={weedResult.damage} color="var(--red)"/></div>
                  </div>
                )}

                {weedResult.herbicide&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(74,222,128,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(74,222,128,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🧪</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--g)"}}>Химийн эмчилгээ</div><div style={{fontSize:11,color:"var(--t3)"}}>Гербицидийн зөвлөмж</div></div>
                    </div>
                    <div style={{background:"rgba(74,222,128,.04)",padding:14,borderRadius:12,border:"1px solid rgba(74,222,128,.08)"}}><Fmt text={weedResult.herbicide} color="var(--g)"/></div>
                  </div>
                )}

                {weedResult.mechanical&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(96,165,250,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(96,165,250,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🚜</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"#60a5fa"}}>Механик/агротехникийн арга</div><div style={{fontSize:11,color:"var(--t3)"}}>Химийн бус хяналт</div></div>
                    </div>
                    <div style={{background:"rgba(96,165,250,.04)",padding:14,borderRadius:12,border:"1px solid rgba(96,165,250,.08)"}}><Fmt text={weedResult.mechanical} color="#60a5fa"/></div>
                  </div>
                )}

                {weedResult.details&&isPrem&&(
                  <div className="glass" style={{padding:20,borderColor:isVip?"rgba(167,139,250,.2)":"rgba(251,191,36,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:isVip?"rgba(167,139,250,.1)":"rgba(251,191,36,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{isVip?"💎":"⭐"}</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:isVip?"var(--vip)":"var(--gold)"}}>{isVip?"VIP":"Premium"} дэлгэрэнгүй</div></div>
                    </div>
                    <div style={{background:isVip?"rgba(167,139,250,.04)":"rgba(251,191,36,.04)",padding:14,borderRadius:12,border:"1px solid "+(isVip?"rgba(167,139,250,.08)":"rgba(251,191,36,.08)")}}><Fmt text={weedResult.details} color={isVip?"var(--vip)":"var(--gold)"}/></div>
                  </div>
                )}
                {weedResult.details&&!isPrem&&(
                  <div className="glass" style={{padding:16,textAlign:"center",borderColor:"rgba(251,191,36,.15)"}}>
                    <p style={{fontSize:12,color:"var(--gold)",marginBottom:6}}>⭐ Нэмэлт мэдээлэл Premium / VIP эрхтэй</p>
                    <button className="btn btn-gold" style={{padding:"6px 16px",fontSize:12}} onClick={()=>setModal("pricing")}>Эрх авах</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════ ХОРТОН ШАВЖ ТАНИХ ══════ */}
        {tab==="pest"&&(
          <div className="up">
            {!pestResult?(
              <>
                <div className="glass" style={{padding:20,marginBottom:12}}>
                  <input type="file" ref={pestRef} accept="image/*" onChange={e=>handlePestImage(e.target.files?.[0])} style={{display:"none"}}/>
                  {pestImg?(
                    <div>
                      <div style={{position:"relative",marginBottom:12}}>
                        <img src={pestImg} alt="" style={{width:"100%",maxHeight:280,objectFit:"cover",borderRadius:12}}/>
                        <button onClick={resetPest} style={{position:"absolute",top:8,right:8,background:"rgba(0,0,0,.7)",color:"#fff",border:"none",borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12}}>✕</button>
                      </div>
                      <div style={{fontSize:12,color:"var(--g)",textAlign:"center"}}>✅ Зураг бэлэн</div>
                    </div>
                  ):(
                    <div className="upload" onClick={()=>pestRef.current?.click()}>
                      <div style={{fontSize:48,marginBottom:8}}>🐛</div>
                      <div style={{color:"var(--g)",fontSize:16,fontWeight:600,marginBottom:4}}>Хортон шавжийн зургаа оруулна уу</div>
                      <div style={{color:"var(--t3)",fontSize:12}}>Шавж өөрөө эсвэл түүний учруулсан гэмтлийн (навчны нүх, толбо) ойрын зураг</div>
                      <PhotoButtons onPick={handlePestImage} galleryRef={pestRef}/>
                    </div>
                  )}
                </div>
                {pestImg&&(
                  <button className="btn btn-g" onClick={analyzePest} disabled={pestLoading} style={{width:"100%",padding:14,fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",gap:8,animation:!pestLoading?"pulse 2s infinite":"none"}}>
                    {pestLoading?(<><span className="loader"/> {pestProgress||"Таньж байна..."}</>):"🐛 Хортон шавж таних"}
                  </button>
                )}
                {!user&&pestImg&&<p style={{textAlign:"center",marginTop:8,fontSize:12,color:"var(--t3)"}}>Таних функцийг ашиглахын тулд <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>setModal("login")}>нэвтрэх</span> шаардлагатай</p>}
              </>
            ):(
              <div className="up" style={{display:"flex",flexDirection:"column",gap:12}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  {pestImg&&<img src={pestImg} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:10,border:"1px solid var(--border)"}}/>}
                  <div style={{flex:1}}>
                    <div style={{fontSize:11,color:"var(--t3)"}}>Хортон шавж таних</div>
                    <div style={{fontSize:16,fontWeight:700,color:"var(--g)"}}>{pestResult.pest_name}</div>
                    {pestResult.latin_name&&<div style={{fontSize:11,color:"var(--t3)",fontStyle:"italic"}}>{pestResult.latin_name}</div>}
                  </div>
                  <button className="btn btn-o" onClick={resetPest} style={{padding:"6px 14px",fontSize:12}}>🐛 Шинэ зураг</button>
                </div>

                <div className="glass" style={{padding:20}}>
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:14}}>
                    {pestResult.danger&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Аюулын түвшин</div><div style={{fontSize:16,fontWeight:700,color:pestResult.dangerColor}}>{pestResult.dangerLabel}</div></div>}
                    {pestResult.order&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Баг</div><div style={{fontSize:13,fontWeight:700,color:"var(--g)"}}>{pestResult.order}</div></div>}
                    {pestResult.host&&<div style={{background:"rgba(0,0,0,.3)",borderRadius:10,padding:"8px 14px",flex:1,minWidth:120,textAlign:"center"}}><div style={{fontSize:10,color:"var(--t3)"}}>Голлон гэмтээдэг</div><div style={{fontSize:13,fontWeight:700,color:"var(--gold)"}}>{pestResult.host}</div></div>}
                  </div>
                  {pestResult.description&&<div style={{marginTop:6}}><div style={{fontSize:13,fontWeight:600,color:"var(--t2)",marginBottom:5}}>📋 Танин мэдэх шинж</div><Fmt text={pestResult.description} color="var(--t2)"/></div>}
                </div>

                {pestResult.damage&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(239,68,68,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(239,68,68,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>⚠️</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--red)"}}>Учруулах хохирол</div><div style={{fontSize:11,color:"var(--t3)"}}>Ургамал, ургацад үзүүлэх сөрөг нөлөө</div></div>
                    </div>
                    <div style={{background:"rgba(239,68,68,.04)",padding:14,borderRadius:12,border:"1px solid rgba(239,68,68,.08)"}}><Fmt text={pestResult.damage} color="var(--red)"/></div>
                  </div>
                )}

                {pestResult.insecticide&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(74,222,128,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(74,222,128,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🧪</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"var(--g)"}}>Химийн эмчилгээ</div><div style={{fontSize:11,color:"var(--t3)"}}>Инсектицидийн зөвлөмж</div></div>
                    </div>
                    <div style={{background:"rgba(74,222,128,.04)",padding:14,borderRadius:12,border:"1px solid rgba(74,222,128,.08)"}}><Fmt text={pestResult.insecticide} color="var(--g)"/></div>
                  </div>
                )}

                {pestResult.prevention&&(
                  <div className="glass" style={{padding:20,borderColor:"rgba(96,165,250,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(96,165,250,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🚜</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:"#60a5fa"}}>Агротехникийн арга</div><div style={{fontSize:11,color:"var(--t3)"}}>Урьдчилан сэргийлэх, химийн бус хяналт</div></div>
                    </div>
                    <div style={{background:"rgba(96,165,250,.04)",padding:14,borderRadius:12,border:"1px solid rgba(96,165,250,.08)"}}><Fmt text={pestResult.prevention} color="#60a5fa"/></div>
                  </div>
                )}

                {pestResult.details&&isPrem&&(
                  <div className="glass" style={{padding:20,borderColor:isVip?"rgba(167,139,250,.2)":"rgba(251,191,36,.2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:isVip?"rgba(167,139,250,.1)":"rgba(251,191,36,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{isVip?"💎":"⭐"}</div>
                      <div><div style={{fontSize:15,fontWeight:700,color:isVip?"var(--vip)":"var(--gold)"}}>{isVip?"VIP":"Premium"} дэлгэрэнгүй</div></div>
                    </div>
                    <div style={{background:isVip?"rgba(167,139,250,.04)":"rgba(251,191,36,.04)",padding:14,borderRadius:12,border:"1px solid "+(isVip?"rgba(167,139,250,.08)":"rgba(251,191,36,.08)")}}><Fmt text={pestResult.details} color={isVip?"var(--vip)":"var(--gold)"}/></div>
                  </div>
                )}
                {pestResult.details&&!isPrem&&(
                  <div className="glass" style={{padding:16,textAlign:"center",borderColor:"rgba(251,191,36,.15)"}}>
                    <p style={{fontSize:12,color:"var(--gold)",marginBottom:6}}>⭐ Нэмэлт мэдээлэл Premium / VIP эрхтэй</p>
                    <button className="btn btn-gold" style={{padding:"6px 16px",fontSize:12}} onClick={()=>setModal("pricing")}>Эрх авах</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════ ENCYCLOPEDIA ══════ */}
        {tab==="encyclopedia"&&(
          <div className="up">
            <div style={{marginBottom:14}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--g)"}}>📚 Мэдлэгийн сан</h2><button className="btn btn-o" style={{padding:"5px 12px",fontSize:11}} onClick={()=>setTab("diagnose")}>← Буцах</button></div><p style={{fontSize:12,color:"var(--t3)",marginTop:4}}>{allD.length}+ өвчин • {PEST_DB.length}+ хортон шавж • {Object.keys(DB).length} таримал</p></div>
            <div style={{display:"flex",gap:8,marginBottom:12}}>
              <button className="btn" onClick={()=>setEncycCat("disease")} style={{flex:1,padding:"8px 12px",fontSize:12,fontWeight:600,background:encycCat==="disease"?"var(--bg3)":"transparent",color:encycCat==="disease"?"var(--g)":"var(--t3)",border:"1px solid var(--bg3)"}}>🦠 Өвчин</button>
              <button className="btn" onClick={()=>setEncycCat("pest")} style={{flex:1,padding:"8px 12px",fontSize:12,fontWeight:600,background:encycCat==="pest"?"var(--bg3)":"transparent",color:encycCat==="pest"?"var(--g)":"var(--t3)",border:"1px solid var(--bg3)"}}>🐛 Хортон шавж</button>
            </div>
            <input className="inp" placeholder={encycCat==="disease"?"🔍 Өвчин, таримал хайх...":"🔍 Шавж, таримал хайх..."} value={search} onChange={e=>setSearch(e.target.value)} style={{marginBottom:12}}/>
            {encycCat==="disease"&&(<>
            <div style={{fontSize:12,color:"var(--t3)",marginBottom:10}}>{filtered.length} өвчин</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {filtered.slice(0,isVip?999:isPrem?40:10).map((d,i)=>(
                <div key={i} className="glass dc">
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                    <div><span style={{fontSize:14,fontWeight:600,color:"var(--g)"}}>{d.name}</span><span style={{fontSize:11,color:"var(--t3)",marginLeft:6}}>{d.icon} {d.crop}</span></div>
                    <span className="sev" style={{background:sevMap[d.severity]?.bg,color:sevMap[d.severity]?.c}}>{sevMap[d.severity]?.l}</span>
                  </div>
                  <div style={{fontSize:11,color:"var(--t3)",fontStyle:"italic",marginBottom:5}}>{typeL[d.type]} • {d.pathogen}</div>
                  <p style={{fontSize:12,color:"var(--t2)",lineHeight:1.45,marginBottom:6}}>{d.symptoms}</p>

                </div>
              ))}
              {!isVip&&filtered.length>(isPrem?40:10)&&(
                <div className="glass" style={{padding:20,textAlign:"center"}}>
                  <p style={{color:"var(--gold)",fontWeight:600,fontSize:14,marginBottom:8}}>Бүх {filtered.length} өвчин</p>
                  <button className="btn btn-gold" onClick={()=>setModal("pricing")}>Эрх авах</button>
                </div>
              )}
            </div>
            </>)}
            {encycCat==="pest"&&(<>
            <div style={{fontSize:12,color:"var(--t3)",marginBottom:10}}>{filteredP.length} хортон шавж</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {filteredP.slice(0,isVip?999:isPrem?40:10).map((p,i)=>(
                <div key={i} className="glass dc">
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                    <div><span style={{fontSize:14,fontWeight:600,color:"var(--g)"}}>{p.name}</span><span style={{fontSize:11,color:"var(--t3)",marginLeft:6}}>🌾 {p.host}</span></div>
                  </div>
                  <div style={{fontSize:11,color:"var(--t3)",fontStyle:"italic",marginBottom:5}}>{p.order} • {p.family} • {p.latin}</div>
                  <p style={{fontSize:12,color:"var(--t2)",lineHeight:1.45,marginBottom:6}}>{p.damage}</p>
                  <p style={{fontSize:11,color:"var(--t3)",lineHeight:1.4}}><b style={{color:"var(--g)"}}>Тэмцэх арга:</b> {p.control}</p>
                </div>
              ))}
              {!isVip&&filteredP.length>(isPrem?40:10)&&(
                <div className="glass" style={{padding:20,textAlign:"center"}}>
                  <p style={{color:"var(--gold)",fontWeight:600,fontSize:14,marginBottom:8}}>Бүх {filteredP.length} хортон шавж</p>
                  <button className="btn btn-gold" onClick={()=>setModal("pricing")}>Эрх авах</button>
                </div>
              )}
            </div>
            </>)}
          </div>
        )}

        {/* ══════ HISTORY ══════ */}
        {tab==="history"&&(
          <div className="up">
            <div style={{marginBottom:14}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--g)"}}>📋 Оношлогооны түүх</h2><button className="btn btn-o" style={{padding:"5px 12px",fontSize:11}} onClick={()=>setTab("diagnose")}>← Буцах</button></div></div>
            {!user&&<div className="glass" style={{padding:24,textAlign:"center"}}><p style={{color:"var(--t3)",marginBottom:10}}>Нэвтрэнэ үү</p><button className="btn btn-g" onClick={()=>setModal("login")}>Нэвтрэх</button></div>}
            {user&&hist.length===0&&<div className="glass" style={{padding:24,textAlign:"center",color:"var(--t3)"}}>📷 Зургаа оруулаад эхлээрэй!</div>}
            {user&&hist.map((h,i)=>(
              <div key={i} className="glass dc" style={{marginBottom:8,display:"flex",gap:10}}>
                {h.thumb&&<img src={h.thumb} alt="" style={{width:48,height:48,objectFit:"cover",borderRadius:8,flexShrink:0}}/>}
                <div style={{flex:1}}>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <span style={{fontWeight:600,color:"var(--g)",fontSize:13}}>{h.disease_name}</span>
                    {h.severity&&<span className="sev" style={{background:sevMap[h.severity]?.bg,color:sevMap[h.severity]?.c}}>{sevMap[h.severity]?.l}</span>}
                  </div>
                  <div style={{fontSize:11,color:"var(--t3)"}}>{h.date}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ══════ AI АГРОНОМЧ ЧАТ ══════ */}
        {tab==="chat"&&(
          <div className="up chatwrap" style={{display:"flex",flexDirection:"column",height:"calc(100vh - 150px)",minHeight:420}}>
            <div style={{marginBottom:12}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--g)"}}>💬 AI Агрономч зөвлөх</h2>{chat.length>0&&<button className="btn btn-o" style={{padding:"5px 12px",fontSize:11}} onClick={()=>setChat([])}>🗑 Цэвэрлэх</button>}</div><p style={{fontSize:12,color:"var(--t3)",marginTop:4}}>Тариалалт, өвчин хортон, бордоо, усалгааны талаар асуугаарай</p></div>

            <div className="glass" style={{flex:1,overflowY:"auto",padding:16,display:"flex",flexDirection:"column",gap:12,marginBottom:10}}>
              {chat.length===0&&(
                <div style={{margin:"auto",textAlign:"center",maxWidth:440}}>
                  <div style={{fontSize:44,marginBottom:8}}>🌱</div>
                  <div style={{fontSize:15,fontWeight:600,color:"var(--g)",marginBottom:6}}>Сайн байна уу! Би таны агрономч зөвлөх.</div>
                  <p style={{fontSize:12,color:"var(--t3)",marginBottom:16}}>Доорх асуултуудаас сонгох эсвэл өөрийн асуултаа бичээрэй:</p>
                  <div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center"}}>
                    {["Төмсний фитофтороос хэрхэн сэргийлэх вэ?","Буудайд ямар бордоо, хэдийд өгөх вэ?","Хүлэмжийн лоолийн навч шарлаж байна, яах вэ?","Хөрсний хүчиллэгийг хэрхэн бууруулах вэ?","Сонгиног хэдийд хураах вэ?"].map((q,i)=>(
                      <button key={i} className="btn btn-o" style={{padding:"8px 12px",fontSize:12,textAlign:"left"}} onClick={()=>sendChat(q)}>{q}</button>
                    ))}
                  </div>
                </div>
              )}
              {chat.map((m,i)=>(
                <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
                  <div style={{maxWidth:"85%",padding:"10px 14px",borderRadius:14,background:m.role==="user"?"linear-gradient(135deg,var(--g3),var(--g2))":"var(--bg3)",color:m.role==="user"?"#fff":"var(--t)",borderTopRightRadius:m.role==="user"?4:14,borderTopLeftRadius:m.role==="user"?14:4}}>
                    {m.role==="user"?<span style={{fontSize:13,lineHeight:1.55}}>{m.text}</span>:<Fmt text={m.text} color="var(--g)"/>}
                  </div>
                </div>
              ))}
              {chatLoading&&(
                <div style={{display:"flex",justifyContent:"flex-start"}}>
                  <div style={{padding:"10px 14px",borderRadius:14,background:"var(--bg3)",display:"flex",alignItems:"center",gap:8}}><span className="loader"/><span style={{fontSize:12,color:"var(--t3)"}}>Бодож байна...</span></div>
                </div>
              )}
              <div ref={chatEndRef}/>
            </div>

            <div style={{display:"flex",gap:8}}>
              <input className="inp" placeholder="Асуултаа бичнэ үү..." value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendChat()} style={{flex:1}}/>
              <button className="btn btn-g" onClick={()=>sendChat()} disabled={chatLoading||!chatInput.trim()} style={{padding:"11px 20px"}}>➤</button>
            </div>
            {!user&&<p style={{textAlign:"center",marginTop:8,fontSize:12,color:"var(--t3)"}}>Зөвлөгөө авахын тулд <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>setModal("login")}>нэвтэрнэ үү</span></p>}
          </div>
        )}

        {/* ══════ ТАРИАЛАЛТЫН ХУАНЛИ ══════ */}
        {tab==="calendar"&&(()=>{
          const cm=new Date().getMonth()+1;
          const phaseOf=(row,m)=>row.harvest.includes(m)?"harvest":row.sow.includes(m)?"sow":row.grow.includes(m)?"grow":null;
          const nowList=(ph)=>CAL.filter(r=>phaseOf(r,cm)===ph);
          return (
          <div className="up">
            <div style={{marginBottom:14}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--g)"}}>🌤 Тариалалтын хуанли</h2><button className="btn btn-o" style={{padding:"5px 12px",fontSize:11}} onClick={()=>setTab("diagnose")}>← Буцах</button></div><p style={{fontSize:12,color:"var(--t3)",marginTop:4}}>Монголын богино ургалтын улиралд тохирсон таримал бүрийн хуваарь</p></div>

            {/* Энэ сарын зөвлөмж */}
            <div className="glass" style={{padding:18,marginBottom:14,borderColor:"rgba(74,222,128,.2)"}}>
              <div style={{fontSize:14,fontWeight:700,color:"var(--g)",marginBottom:10}}>📅 Энэ сард ({cm}-р сар) хийх ажил</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
                {["sow","grow","harvest"].map(ph=>(
                  <div key={ph} style={{flex:1,minWidth:150,background:"var(--bg2)",borderRadius:10,padding:12}}>
                    <div style={{fontSize:12,fontWeight:600,color:PHASE[ph].c,marginBottom:6}}>{ph==="sow"?"🌱 ":ph==="grow"?"💧 ":"🌾 "}{PHASE[ph].l}</div>
                    {nowList(ph).length?nowList(ph).map((r,i)=>(
                      <div key={i} style={{fontSize:12,color:"var(--t2)",padding:"2px 0"}}>{r.icon} {r.crop}</div>
                    )):<div style={{fontSize:11,color:"var(--t3)"}}>—</div>}
                  </div>
                ))}
              </div>
            </div>

            {/* Хуанлийн хүснэгт */}
            <div className="glass" style={{padding:14,marginBottom:14}}>
              <div style={{display:"flex",gap:14,marginBottom:12,flexWrap:"wrap"}}>
                {Object.entries(PHASE).map(([k,v])=>(
                  <div key={k} style={{display:"flex",alignItems:"center",gap:6,fontSize:11,color:"var(--t2)"}}><span style={{width:12,height:12,borderRadius:3,background:v.c,display:"inline-block"}}/>{v.l}</div>
                ))}
              </div>
              <div style={{overflowX:"auto"}}>
                <table style={{borderCollapse:"separate",borderSpacing:2,fontSize:11,minWidth:520}}>
                  <thead>
                    <tr>
                      <th style={{textAlign:"left",padding:"4px 8px",color:"var(--t3)",fontWeight:600,position:"sticky",left:0,background:"var(--card)"}}>Таримал</th>
                      {MONTHS.map(m=>(<th key={m} style={{padding:"4px 0",width:30,color:Number(m)===cm?"var(--g)":"var(--t3)",fontWeight:Number(m)===cm?700:500}}>{m}</th>))}
                    </tr>
                  </thead>
                  <tbody>
                    {CAL.map((r,i)=>(
                      <tr key={i}>
                        <td style={{padding:"4px 8px",whiteSpace:"nowrap",color:"var(--t)",position:"sticky",left:0,background:"var(--card)"}}>{r.icon} {r.crop}</td>
                        {MONTHS.map(mm=>{const m=Number(mm);const ph=phaseOf(r,m);return (
                          <td key={mm} style={{padding:0}}>
                            <div title={ph?PHASE[ph].l:""} style={{height:20,borderRadius:4,background:ph?PHASE[ph].c:"var(--bg2)",opacity:ph?(m===cm?1:.85):1,border:m===cm?"1px solid var(--g)":"none"}}/>
                          </td>
                        );})}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Таримал бүрийн зөвлөмж */}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {CAL.map((r,i)=>(
                <div key={i} className="glass dc">
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                    <span style={{fontSize:16}}>{r.icon}</span>
                    <span style={{fontSize:14,fontWeight:600,color:"var(--g)"}}>{r.crop}</span>
                    <span style={{marginLeft:"auto",fontSize:10,color:"var(--t3)"}}>Тарих: {r.sow.join(", ")}-р сар • Хураах: {r.harvest.join(", ")}-р сар</span>
                  </div>
                  <p style={{fontSize:12,color:"var(--t2)",lineHeight:1.5}}>{r.tip}</p>
                </div>
              ))}
            </div>
            <p style={{fontSize:11,color:"var(--t3)",textAlign:"center",marginTop:14}}>⚠️ Хуваарь нь ерөнхий чиг баримжаа. Бүс нутгийн уур амьсгал, цаг агаараас хамаарч 1-2 долоо хоногоор өөрчлөгдөж болно.</p>
          </div>
          );
        })()}
      </div>

      {/* ══════ FOOTER ══════ (чат бүтэн өндөртэй дэлгэц тул тэнд харуулахгүй) */}
      {tab!=="chat"&&<div style={{borderTop:"1px solid var(--border)",background:"var(--bg2)",marginTop:20}}>
        <div style={{maxWidth:680,margin:"0 auto",padding:"28px 16px 34px"}}>
          <div style={{display:"flex",flexWrap:"wrap",gap:24,justifyContent:"space-between"}}>
            <div style={{maxWidth:260}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                <span style={{fontSize:22}}>🌿</span>
                <span style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700,color:"var(--g)"}}>PlantAI</span>
              </div>
              <p style={{fontSize:12,color:"var(--t3)",lineHeight:1.6}}>Монголын тариаланчдад зориулсан хиймэл оюунт туслах. Ургамлын өвчнийг оношилж, ургацаа хамгаалаарай.</p>
            </div>
            <div>
              <div style={{fontSize:12,fontWeight:700,color:"var(--t2)",marginBottom:10}}>Холбоо барих</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <a href={"tel:"+SHOP.phone.replace(/[^0-9]/g,"")} style={{fontSize:13,color:"var(--t)",textDecoration:"none",display:"flex",gap:8,alignItems:"center"}}>📞 {SHOP.phone}</a>
                <a href={"mailto:"+SHOP.email} style={{fontSize:13,color:"var(--t)",textDecoration:"none",display:"flex",gap:8,alignItems:"center"}}>✉️ {SHOP.email}</a>
                <a href={"https://"+SHOP.messenger} target="_blank" rel="noreferrer" style={{fontSize:13,color:"var(--t)",textDecoration:"none",display:"flex",gap:8,alignItems:"center"}}>💬 Messenger</a>
              </div>
            </div>
            <div>
              <div style={{fontSize:12,fontWeight:700,color:"var(--t2)",marginBottom:10}}>Үйлчилгээ</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <span onClick={()=>setTab("diagnose")} style={{fontSize:13,color:"var(--t3)",cursor:"pointer"}}>🔬 Өвчин оношлогоо</span>
                <span onClick={()=>setTab("soil")} style={{fontSize:13,color:"var(--t3)",cursor:"pointer"}}>🌍 Хөрс шинжилгээ</span>
                <span onClick={()=>setTab("weed")} style={{fontSize:13,color:"var(--t3)",cursor:"pointer"}}>🍃 Хог ургамал таних</span>
                <span onClick={()=>setTab("pest")} style={{fontSize:13,color:"var(--t3)",cursor:"pointer"}}>🐛 Хортон шавж таних</span>
                <span onClick={()=>setTab("chat")} style={{fontSize:13,color:"var(--t3)",cursor:"pointer"}}>💬 AI зөвлөх</span>
                <span onClick={()=>setTab("calendar")} style={{fontSize:13,color:"var(--t3)",cursor:"pointer"}}>🌤 Тариалалтын хуанли</span>
              </div>
            </div>
          </div>
          <div style={{borderTop:"1px solid var(--border)",marginTop:22,paddingTop:16,textAlign:"center",fontSize:11,color:"var(--t3)"}}>© {new Date().getFullYear()} PlantAI · Монголд ❤️-ээр хийв</div>
        </div>
      </div>}

      {/* ══════ УТАСНЫ ДООД ЦЭС ══════ */}
      <nav className="tabbar">
        {[["diagnose","🔬","Оношлох"],["chat","💬","Зөвлөх"],["encyclopedia","📚","Лавлах"],["calendar","🌤","Хуанли"],["history","📋","Түүх"]].map(([k,ic,l])=>{
          const on=k==="diagnose"?["diagnose","soil","weed","pest"].includes(tab):tab===k;
          return <button key={k} className={on?"on":""} onClick={()=>on?window.scrollTo({top:0,behavior:"smooth"}):setTab(k)}><span className="ti">{ic}</span>{l}</button>;
        })}
      </nav>

      {/* ══════ LOGIN ══════ */}
      {modal==="login"&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="glass up" style={{padding:28,maxWidth:360,width:"100%"}} onClick={e=>e.stopPropagation()}>
            <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--g)",marginBottom:16,textAlign:"center"}}>Нэвтрэх</h2>
            {err&&<div style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8,padding:"6px 10px",marginBottom:10,fontSize:12,color:"var(--red)"}}>{err}</div>}
            <input className="inp" placeholder="Имэйл" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} style={{marginBottom:8}}/>
            <input className="inp" type="password" placeholder="Нууц үг" value={form.pw} onChange={e=>setForm({...form,pw:e.target.value})} onKeyDown={e=>e.key==="Enter"&&login()} style={{marginBottom:12}}/>
            <button className="btn btn-g" style={{width:"100%"}} onClick={login}>Нэвтрэх</button>
            <p style={{textAlign:"center",marginTop:10,fontSize:12,color:"var(--t3)"}}>Шинэ? <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>{setModal("register");setErr("");}}>Бүртгүүлэх</span></p>

          </div>
        </div>
      )}

      {/* ══════ БҮРТГЭЛ ══════ */}
      {modal==="account"&&user&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="glass up" style={{padding:24,maxWidth:380,width:"100%"}} onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
              <div className="avatar" style={{width:48,height:48,fontSize:20,cursor:"default"}}>{initial}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:16,color:"var(--t)"}}>{user.name}</div>
                <div style={{fontSize:12,color:"var(--t3)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user.email}</div>
              </div>
              {isPrem?<span className={isVip?"vbadge":"pbadge"}>{isVip?"VIP":"PREMIUM"}</span>:<span className="sev" style={{background:"var(--bg3)",color:"var(--t3)"}}>Энгийн</span>}
            </div>
            {user?.vip?.status==="pending"&&<div style={{fontSize:12,fontWeight:600,color:"var(--gold)",background:"rgba(251,191,36,.1)",border:"1px solid rgba(251,191,36,.25)",borderRadius:10,padding:"8px 12px",marginBottom:12,textAlign:"center"}}>⏳ Эрхийн хүсэлт баталгаажуулалт хүлээж байна</div>}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {!isVip&&user?.vip?.status!=="pending"&&<button className="btn btn-gold" onClick={()=>setModal("pricing")}>{isPrem?"💎 VIP эрх":"⭐ Premium / VIP эрх"}</button>}
              <button className="btn btn-o" onClick={openAgroConsole} style={{color:"var(--gold)",borderColor:"rgba(251,191,36,.3)"}}>🚁 АгроКонсол{!isVip&&" 🔒"}</button>
              {agroMsg&&<div style={{fontSize:12,color:"var(--red)",textAlign:"center"}}>{agroMsg}</div>}
              <button className="btn btn-o" onClick={logout}>Гарах</button>
            </div>
            <div style={{borderTop:"1px solid var(--border)",marginTop:18,paddingTop:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <button onClick={()=>openExternal(API_BASE+"/privacy.html")} style={{background:"none",border:"none",color:"var(--t3)",fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>Нууцлалын бодлого</button>
              <button onClick={()=>{setDelPw("");setDelErr("");setModal("delete");}} style={{background:"none",border:"none",color:"var(--red)",fontSize:12,cursor:"pointer",fontFamily:"inherit",opacity:.85}}>Бүртгэлээ устгах</button>
            </div>
          </div>
        </div>
      )}
      {modal==="delete"&&user&&(
        <div className="overlay" onClick={()=>!delBusy&&setModal(null)}>
          <div className="glass up" style={{padding:24,maxWidth:380,width:"100%"}} onClick={e=>e.stopPropagation()}>
            <h2 style={{fontSize:19,color:"var(--red)",marginBottom:8,textAlign:"center"}}>Бүртгэлээ устгах уу?</h2>
            <p style={{fontSize:13,color:"var(--t2)",lineHeight:1.6,marginBottom:12}}><b>{user.email}</b> бүртгэл болон түүнд хамаарах Premium/VIP эрх бүрмөсөн устгагдана. Энэ үйлдлийг буцаах боломжгүй.</p>
            {delErr&&<div style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8,padding:"6px 10px",marginBottom:10,fontSize:12,color:"var(--red)"}}>{delErr}</div>}
            <input className="inp" type="password" placeholder="Баталгаажуулах нууц үг" value={delPw} onChange={e=>setDelPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&deleteAccount()} style={{marginBottom:12}}/>
            <button className="btn" disabled={delBusy} onClick={deleteAccount} style={{width:"100%",background:"var(--red)",color:"#fff"}}>{delBusy?"Устгаж байна...":"Бүрмөсөн устгах"}</button>
            <button className="btn btn-o" disabled={delBusy} onClick={()=>setModal("account")} style={{width:"100%",marginTop:8}}>Болих</button>
          </div>
        </div>
      )}
      {modal==="deleted"&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="glass up" style={{padding:26,maxWidth:360,width:"100%",textAlign:"center"}} onClick={e=>e.stopPropagation()}>
            <div style={{fontSize:36,marginBottom:6}}>✅</div>
            <p style={{fontSize:14,color:"var(--t)"}}>Таны бүртгэл устгагдлаа.</p>
            <button className="btn btn-g" style={{width:"100%",marginTop:16}} onClick={()=>setModal(null)}>Ойлголоо</button>
          </div>
        </div>
      )}

      {/* ══════ REGISTER ══════ */}
      {modal==="register"&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="glass up" style={{padding:28,maxWidth:360,width:"100%"}} onClick={e=>e.stopPropagation()}>
            <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--g)",marginBottom:16,textAlign:"center"}}>Бүртгүүлэх</h2>
            {err&&<div style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8,padding:"6px 10px",marginBottom:10,fontSize:12,color:"var(--red)"}}>{err}</div>}
            <input className="inp" placeholder="Нэр" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} style={{marginBottom:8}}/>
            <input className="inp" placeholder="Имэйл" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} style={{marginBottom:8}}/>
            <input className="inp" type="password" placeholder="Нууц үг (8+)" value={form.pw} onChange={e=>setForm({...form,pw:e.target.value})} onKeyDown={e=>e.key==="Enter"&&register()} style={{marginBottom:12}}/>
            <button className="btn btn-g" style={{width:"100%"}} onClick={register}>Бүртгүүлэх</button>
            <p style={{textAlign:"center",marginTop:10,fontSize:12,color:"var(--t3)"}}>Бүртгэлтэй? <span style={{color:"var(--g)",cursor:"pointer"}} onClick={()=>{setModal("login");setErr("");}}>Нэвтрэх</span></p>
          </div>
        </div>
      )}

      {/* ══════ PRICING (апп) — Google Play Billing-гүй тул гадны төлбөр рүү чиглүүлэхгүй ══════ */}
      {modal==="pricing"&&isNative&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="glass up" style={{padding:26,maxWidth:380,width:"100%",textAlign:"center"}} onClick={e=>e.stopPropagation()}>
            <div style={{fontSize:40,marginBottom:6}}>⭐</div>
            <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:21,color:"var(--gold)",marginBottom:8}}>Premium / VIP боломж</h2>
            <p style={{fontSize:13,color:"var(--t2)",lineHeight:1.6}}>Дэлгэрэнгүй оношлогоо, дифференциал шинжилгээ, АгроКонсол зэрэг нэмэлт боломжууд Premium болон VIP эрхтэй гишүүдэд нээгдэнэ.</p>
            <p style={{fontSize:12,color:"var(--t3)",marginTop:10}}>{user?("Таны бүртгэл ("+user.email+") "+(user.vip?.status==="pending"?"баталгаажуулалт хүлээж байна.":"одоогоор энгийн эрхтэй байна.")):"Эрхтэй бол бүртгэлтэй имэйлээрээ нэвтэрнэ үү."}</p>
            {!user&&<button className="btn btn-g" style={{width:"100%",marginTop:14}} onClick={()=>{setModal("login");setErr("");}}>Нэвтрэх</button>}
            <button className="btn btn-o" style={{width:"100%",marginTop:8}} onClick={()=>setModal(null)}>Хаах</button>
          </div>
        </div>
      )}

      {/* ══════ PRICING ══════ */}
      {modal==="pricing"&&!isNative&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="glass up" style={{padding:24,maxWidth:660,width:"100%",maxHeight:"92vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
            <div style={{textAlign:"center",marginBottom:14}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,color:"var(--t)"}}>Ургацаа хамгаалж, зардлаа хэмнэ</h2>
              <p style={{fontSize:12,color:"var(--t3)",marginTop:5}}>Нэг удаагийн оношлогоо агрономчид ₮50,000. Бид сард үүнээс хямд.</p>
            </div>

            {/* Сар / Жил / Насан турш toggle */}
            <div style={{display:"flex",justifyContent:"center",marginBottom:18}}>
              <div style={{display:"inline-flex",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:10,padding:3}}>
                <button className="btn" onClick={()=>setBilling("month")} style={{padding:"7px 14px",fontSize:12,borderRadius:8,background:billing==="month"?"var(--g3)":"transparent",color:billing==="month"?"#fff":"var(--t3)"}}>Сараар</button>
                <button className="btn" onClick={()=>setBilling("year")} style={{padding:"7px 14px",fontSize:12,borderRadius:8,background:billing==="year"?"var(--g3)":"transparent",color:billing==="year"?"#fff":"var(--t3)"}}>Жилээр</button>
                <button className="btn" onClick={()=>setBilling("life")} style={{padding:"7px 14px",fontSize:12,borderRadius:8,background:billing==="life"?"var(--g3)":"transparent",color:billing==="life"?"#fff":"var(--t3)"}}>Насан турш</button>
              </div>
            </div>

            <div className="plans">
              {[
                {id:"free",icon:"🌱",name:"Үнэгүй",color:"var(--g)",feats:["✅ Өдөрт 3 оношлогоо","✅ 10 өвчний лавлах","✅ Тариалалтын хуанли","— AI дэлгэрэнгүй зөвлөмж","— 24/7 AI зөвлөх"],badge:"ЭХЛЭЛ",isCurrent:!user?.tier||user?.tier==="free"},
                {id:"premium",icon:"⭐",name:"Premium",color:"var(--gold)",feats:["✅ Хязгааргүй оношлогоо","✅ 40 өвчний лавлах","✅ AI дэлгэрэнгүй зөвлөмж","✅ AI зөвлөх нэмэгдэнэ","✅ Дифференциал оношлогоо"],badge:user?.tier==="premium"?"ОДООГИЙН":"⭐ ХАМГИЙН ИХ АВДАГ",isCurrent:user?.tier==="premium",bg:"linear-gradient(135deg,#fbbf24,#f59e0b)",shadow:"0 0 24px rgba(251,191,36,.12)",pop:true},
                {id:"vip",icon:"💎",name:"VIP",color:"var(--vip)",feats:["✅ Premium-ийн бүх эрх",`✅ ${allD.length}+ өвчний бүрэн лавлах`,"✅ AI нарийвчилсан шинжилгээ","✅ 🚁 АгроКонсол — талбайн удирдлага, ган/чийгийн шинжилгээ","✅ 24/7 мэргэжилтний тусламж"],badge:user?.tier==="vip"?"ОДООГИЙН":"💎 ШИЛДЭГ",isCurrent:user?.tier==="vip",bg:"linear-gradient(135deg,#a78bfa,#7c3aed)",shadow:"0 0 24px rgba(124,58,237,.14)"}
              ].map(p=>{
                const price=p.id==="free"?0:priceOf(p.id);
                const unavailable=p.id!=="free"&&price==null;
                const sub=p.id==="free"?"":billing==="year"?"/жил":billing==="life"?"":"/сар";
                const monthly={premium:59900,vip:79000}[p.id];
                const savePct=billing==="year"&&monthly?Math.round((1-price/(monthly*12))*100):null;
                return (
                <div key={p.id} style={{borderRadius:16,padding:"18px 14px",background:p.pop?"linear-gradient(180deg,rgba(251,191,36,.07),var(--bg2))":p.id==="vip"?"linear-gradient(180deg,rgba(124,58,237,.06),var(--bg2))":"var(--bg2)",border:"2px solid "+(p.isCurrent?p.color:p.pop?"rgba(251,191,36,.4)":"var(--border)"),position:"relative",boxShadow:p.shadow||"none",transform:p.pop?"scale(1.03)":"none",opacity:unavailable?.5:1}}>
                  <div style={{position:"absolute",top:-9,left:"50%",transform:"translateX(-50%)",background:p.bg||"var(--g3)",color:"#fff",fontSize:8.5,fontWeight:700,padding:"3px 9px",borderRadius:8,whiteSpace:"nowrap"}}>{p.badge}</div>
                  <div style={{textAlign:"center",marginBottom:12,marginTop:4}}>
                    <div style={{fontSize:26}}>{p.icon}</div>
                    <div style={{fontSize:14,fontWeight:700,color:p.color}}>{p.name}</div>
                    {unavailable?<div style={{fontSize:14,fontWeight:600,color:"var(--t3)",marginTop:4}}>Энэ багцад алга</div>
                      :<div style={{fontSize:22,fontWeight:800,color:p.color,marginTop:4}}>{fmt(price)}<span style={{fontSize:10,fontWeight:400,color:"var(--t3)"}}>{sub}</span></div>}
                    {!unavailable&&savePct>0&&<div style={{fontSize:10,color:"var(--gold)",fontWeight:700,marginTop:2}}>-{savePct}% хямдралтай</div>}
                    {!unavailable&&billing==="life"&&p.id!=="free"&&<div style={{fontSize:10,color:"var(--t3)",marginTop:2}}>Нэг удаа · дахин төлбөргүй</div>}
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:5,marginBottom:14,fontSize:11}}>
                    {p.feats.map((f,fi)=><div key={fi} style={{color:f.startsWith("✅")?p.id==="vip"?"#e0d4ff":"var(--t)":"var(--t3)",lineHeight:1.35}}>{f}</div>)}
                  </div>
                  {p.isCurrent?<button className="btn btn-o" disabled style={{width:"100%",fontSize:11,padding:8,opacity:.5}}>Одоогийн эрх</button>
                    :p.id==="free"?<button className="btn btn-o" disabled style={{width:"100%",fontSize:11,padding:8,opacity:.4}}>Үндсэн</button>
                    :unavailable?<button className="btn btn-o" disabled style={{width:"100%",fontSize:11,padding:8,opacity:.4}}>Боломжгүй</button>
                    :<button className="btn" style={{width:"100%",fontSize:13,padding:9,background:p.bg||"var(--g3)",color:p.id==="premium"?"#000":"#fff",fontWeight:700}} onClick={()=>startCheckout({id:p.id,name:p.name,icon:p.icon,color:p.color,bg:p.bg,price})}>Сонгох</button>}
                </div>
              );})}
            </div>

            <div style={{display:"flex",flexWrap:"wrap",gap:14,justifyContent:"center",marginTop:16,fontSize:11,color:"var(--t3)"}}>
              <span>🏦 Банкны шилжүүлгээр</span>
              <span>👤 Гар аргаар баталгаажуулна</span>
              <span>⏱ 24 цагийн дотор идэвхжинэ</span>
            </div>
            <button className="btn btn-o" style={{width:"100%",marginTop:14}} onClick={()=>setModal(null)}>Хаах</button>
          </div>
        </div>
      )}

      {/* ══════ CHECKOUT — худалдан авалт ══════ */}
      {modal==="checkout"&&checkout&&(
        <div className="overlay" onClick={()=>{if(payState!=="processing")setModal(null);}}>
          <div className="glass up" style={{padding:24,maxWidth:420,width:"100%",maxHeight:"92vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>

            {payState==="pending"?(
              <div style={{textAlign:"center",padding:"10px 0"}}>
                <div className="float" style={{fontSize:56}}>⏳</div>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--gold)",marginTop:8}}>Хүсэлт хүлээн авлаа</h2>
                <p style={{fontSize:14,color:"var(--t)",marginTop:8}}>{checkout.icon} <b style={{color:checkout.color}}>{checkout.name}</b> эрхийн хүсэлтийг бүртгэлээ.</p>
                <p style={{fontSize:12,color:"var(--t3)",marginTop:6,lineHeight:1.6}}>Таны шилжүүлгийг шалгаад <b>24 цагийн дотор</b> эрхийг идэвхжүүлнэ. Асуудал гарвал {SHOP.phone} руу залгана уу.</p>
                <button className="btn btn-g" style={{width:"100%",marginTop:18,padding:12}} onClick={()=>{setModal(null);setTab("diagnose");}}>Ойлголоо</button>
              </div>
            ):payState==="processing"?(
              <div style={{textAlign:"center",padding:"36px 0"}}>
                <span className="loader" style={{width:34,height:34,borderWidth:3}}/>
                <p style={{fontSize:14,color:"var(--t2)",marginTop:16}}>Хүсэлтийг илгээж байна...</p>
                <p style={{fontSize:11,color:"var(--t3)",marginTop:6}}>Түр хүлээнэ үү</p>
              </div>
            ):(
              <>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
                  <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"var(--t)"}}>Төлбөр төлөх</h2>
                  <button onClick={()=>setModal("pricing")} style={{background:"none",border:"none",color:"var(--t3)",cursor:"pointer",fontSize:12}}>← Буцах</button>
                </div>

                {/* Захиалгын хураангуй */}
                <div className="banner" style={{padding:14,marginBottom:16,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:24}}>{checkout.icon}</span>
                    <div>
                      <div style={{fontSize:14,fontWeight:700,color:checkout.color}}>{checkout.name} эрх</div>
                      <div style={{fontSize:11,color:"var(--t3)"}}>{billing==="year"?"Жилийн эрх":billing==="life"?"Насан туршийн эрх":"Сарын эрх"}</div>
                    </div>
                  </div>
                  <div style={{fontSize:18,fontWeight:800,color:"var(--t)"}}>{fmt(checkout.price)}</div>
                </div>

                {checkoutErr&&<div style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8,padding:"6px 10px",marginBottom:14,fontSize:12,color:"var(--red)"}}>{checkoutErr}</div>}

                {/* Төлбөрийн арга */}
                <div style={{display:"flex",gap:6,marginBottom:14}}>
                  <div className={"paytab"+(payTab==="bank"?" on":"")} onClick={()=>setPayTab("bank")}>🏦 Банк</div>
                  <div className={"paytab"+(payTab==="phone"?" on":"")} onClick={()=>setPayTab("phone")}>📞 Утсаар</div>
                </div>

                <div style={{background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:12,padding:16,marginBottom:16,fontSize:13,color:"var(--t2)",lineHeight:1.7}}>
                  {payTab==="bank"&&(<>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{color:"var(--t3)"}}>Банк:</span><b style={{color:"var(--t)"}}>{bankData?.bank||"..."}</b></div>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{color:"var(--t3)"}}>Данс:</span><b style={{color:"var(--t)"}}>{bankData?.account||"..."}</b></div>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{color:"var(--t3)"}}>Хүлээн авагч:</span><b style={{color:"var(--t)"}}>{bankData?.holder||"..."}</b></div>
                    <div style={{display:"flex",justifyContent:"space-between"}}><span style={{color:"var(--t3)"}}>Гүйлгээний утга:</span><b style={{color:"var(--g)"}}>{user?.email||"таны и-мэйл"}</b></div>
                  </>)}
                  {payTab==="phone"&&(<>
                    <p style={{marginBottom:8}}>Захиалгын дугаар руу залгаж эрхээ идэвхжүүлээрэй:</p>
                    <div style={{textAlign:"center",fontSize:22,fontWeight:800,color:"var(--g)"}}>{SHOP.phone}</div>
                    <p style={{fontSize:12,color:"var(--t3)",textAlign:"center",marginTop:6}}>Даваа–Бямба · 09:00–20:00</p>
                  </>)}
                </div>

                <button className="btn" style={{width:"100%",padding:13,fontSize:15,background:checkout.bg||"var(--g3)",color:checkout.id==="premium"?"#000":"#fff",fontWeight:700}} onClick={confirmPay}>✅ Шилжүүлсэн / Хүсэлт илгээх</button>
                <p style={{fontSize:11,color:"var(--t3)",textAlign:"center",marginTop:10}}>🔒 Шилжүүлгээ хийсний дараа дээрх товчийг дарна уу — админ шалгаад 24 цагийн дотор идэвхжүүлнэ. Асуудал гарвал {SHOP.phone} руу залгана уу.</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
