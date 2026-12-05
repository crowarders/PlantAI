/* Үнэгүй багцын өдрийн AI хязгаар — серверийн хэрэгжүүлэлт болон UI-ийн
   нөөц утга нэг тооноос уншина. Vercel дээр FREE_DAILY_AI_LIMIT тавьсан бол
   сервер тэр утгыг хэрэгжүүлж, GET /api/stats freeDailyLimit талбараар
   буцаана. Локал vite /api-гүй тул UI нөөцөөрөө энэ тогтмолыг харуулна. */

export const DEFAULT_FREE_DAILY_LIMIT = 30;

/* Хоосон, 0, NaN → тогтмол. Энэ илэрхийллийг бүү өөрчил: api/chat.js өмнө нь
   яг ингэж тоолдог байсан. */
export function freeDailyLimit(env = process.env) {
  return Number(env && env.FREE_DAILY_AI_LIMIT) || DEFAULT_FREE_DAILY_LIMIT;
}
