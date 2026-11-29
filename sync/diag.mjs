// Diagnóstico de solo lectura: tarjetas de fin de jornada vía /ajax/feed (GET, como la web).
import { getHtml, BASE } from "./lib/mister-client.mjs";
const html = await getHtml("/feed");
const i = html.indexOf("_FG_data");
const raw = html.slice(i, i + 3000);
console.log("FG_data:", raw.replace(/[A-Za-z0-9_\-]{32,}/g, "«t»").slice(0, 700));
const m = raw.match(/["']?feed["']?\s*:\s*(\{[^{}]*\})/);
const feedParams = m ? JSON.parse(m[1]) : {};
console.log("params:", JSON.stringify(feedParams));
const cookie = (process.env.MISTER_COOKIE || "").trim();
const xa = (html.match(/["']?auth["']?\s*:\s*["']([^"']+)["']/) || [])[1];
let params = { ...feedParams };
for (let page = 0; page < 12; page++) {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const r = await fetch(`${BASE}/ajax/feed?${q}`, { headers: { Cookie: cookie, "x-auth": xa || "", "X-Requested-With": "XMLHttpRequest", Referer: BASE + "/feed", "User-Agent": "Mozilla/5.0" } });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { console.log("no json", r.status, t.slice(0, 100)); break; }
  if (page === 0) console.log("respuesta claves:", Object.keys(j).join(","), "data claves:", Object.keys(j.data || {}).join(","));
  const cards = j.data?.cards || j.cards || j.data?.feed || [];
  console.log(`pág ${page} status ${j.status} tarjetas ${cards.length}:`, cards.map(c => c.type || c.card_type || Object.keys(c).slice(0, 3).join("/")).join(","));
  for (const c of cards) if (/gameweek_end/.test(c.type || "")) console.log("GW_END", JSON.stringify(c).replace(/https?:\/\/[^"]+/g, "url").slice(0, 1800));
  if (j.status !== "ok" || !cards.length) break;
  const last = cards[cards.length - 1];
  params = { ...params, offset: (Number(params.offset) || 0) + cards.length, last: last.id ?? params.last, last_id: last.id ?? params.last_id };
}
