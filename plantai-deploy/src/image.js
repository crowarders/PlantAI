/* Утасны камерын зураг 3–12MB байдаг — base64 болгоход Vercel-ийн 4.5MB
   хүсэлтийн хязгаар, Claude-ийн 5MB зургийн хязгаараас давж оношлогоо
   бүтэлгүйтдэг. Тиймээс илгээхээс өмнө урт талыг 1568px болгож JPEG-ээр
   шахна (Claude өөрөө ч үүнээс том зургийг энэ хэмжээ рүү багасгадаг тул
   оношлогооны чанар буурахгүй). */

const fileToDataURL = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = (ev) => resolve(ev.target.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

const loadImg = (src) =>
  new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });

function drawScaled(img, maxSide, quality) {
  const w0 = img.naturalWidth, h0 = img.naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; // PNG-ийн тунгалаг хэсэг JPEG-д хар болохоос сэргийлнэ
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h); // хөтөч EXIF эргэлтийг автоматаар хэрэгжүүлдэг
  return c.toDataURL("image/jpeg", quality);
}

export async function compressImage(file, maxSide = 1568, quality = 0.85) {
  const url = URL.createObjectURL(file);
  try {
    return drawScaled(await loadImg(url), maxSide, quality);
  } catch {
    return fileToDataURL(file); // задалж чадаагүй формат — анхны файлаар нь
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Unlike the general-purpose compressor, diagnosis never sends an unreadable
// original file as if it were a JPEG. Leave room for the prompt in the request.
export async function prepareDiagnosisImage(file, maxEncodedSize = 2_500_000) {
  if (!file?.size || file.size > 25 * 1024 * 1024) {
    throw new Error("25 МБ-аас бага JPG, PNG эсвэл WebP зураг сонгоно уу.");
  }
  let url;
  try {
    url = URL.createObjectURL(file);
    const img = await loadImg(url);
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("invalid dimensions");
    for (const [side, quality] of [[1568, 0.85], [1280, 0.68]]) {
      const data = drawScaled(img, side, quality);
      if (data.startsWith("data:image/jpeg;base64,") && data.length <= maxEncodedSize) return data;
    }
  } catch {
    throw new Error("Зургийг нээж чадсангүй. JPG, PNG эсвэл WebP зураг сонгох, эсвэл дахин зураг авна уу.");
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
  throw new Error("Зураг хэт том байна. Жижиг хэмжээтэй зураг сонгоно уу.");
}

/* Түүхэнд хадгалах жижиг зураг (localStorage-д багтахаар ~10–20KB) */
export async function makeThumb(dataUrl, side = 160) {
  try {
    return drawScaled(await loadImg(dataUrl), side, 0.7);
  } catch {
    return null;
  }
}
