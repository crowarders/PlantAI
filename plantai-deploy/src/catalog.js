/* Лавлахын тоо. UI, index.html-ийн meta, README нэг эндээс гарна. */
import { DB } from "./diseaseData.js";
import { PEST_DB } from "./pestData.js";

export function catalogCounts() {
  let diseases = 0;
  for (const crop of Object.values(DB)) diseases += crop.diseases.length;
  return { diseases, pests: PEST_DB.length, crops: Object.keys(DB).length };
}

export function catalogSummary(sep = " • ") {
  const { diseases, pests, crops } = catalogCounts();
  return `${diseases}+ өвчин${sep}${pests}+ хортон шавж${sep}${crops} таримал`;
}

export const CATALOG_SUMMARY_TOKEN = "__CATALOG_SUMMARY__";

export function applyCatalogHtml(html) {
  return html.replaceAll(CATALOG_SUMMARY_TOKEN, catalogSummary(", "));
}
