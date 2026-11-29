// Diagnóstico de solo lectura: estructura y textos de Mister (nunca tokens ni cookies).
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";
const clean = s => String(s).replace(/[A-Za-z0-9_\-]{32,}/g, "«token»").replace(/\s+/g, " ");
const uniq = a => [...new Set(a)];

const feed = await getHtml("/feed");
console.log("CLAVES bonus/ideal:", uniq([...feed.matchAll(/["']?([a-zA-Z_]*(?:bonus|ideal|best_xi|reward|prize)[a-zA-Z_]*)["']?\s*:\s*([^,}\n]{0,40})/gi)].filter(m => !/[A-Z]{4}/.test(m[1])).map(m => clean(m[1] + "=" + m[2]))).slice(0, 60).join(" | "));
console.log("CLASES card:", uniq([...feed.matchAll(/class="(card[^"]*)"/g)].map(m => m[1])).slice(0, 60).join(" | "));
console.log("VARS globales:", uniq([...feed.matchAll(/(_FG_[A-Za-z_]+)\s*=/g)].map(m => m[1])).join(", "));
const text = feed.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, "\n").split("\n").map(s => s.trim()).filter(Boolean);
console.log("TEXTO feed (sin scripts):\n" + text.slice(0, 400).map(clean).join(" ¦ ").slice(0, 9000));
for (const v of ["_FG_community", "_FG_league", "_FG_settings", "_FG_cfg"]) {
  const i = feed.indexOf(v);
  if (i >= 0) console.log(v, clean(feed.slice(i, i + 2500).replace(/auth["']?\s*:\s*["'][^"']+["']/g, "auth:«x»")));
}
for (const p of ["/settings", "/community", "/league", "/settings/community", "/team"]) {
  try {
    const h = await getHtml(p);
    const t = h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "\n").split("\n").map(s => s.trim()).filter(Boolean);
    console.log(`PAGINA ${p}: ` + t.filter(s => /bonif|ideal|jornada|punto|€|premi/i.test(s)).slice(0, 60).map(clean).join(" ¦ ").slice(0, 3000));
  } catch (e) { console.log(`PAGINA ${p}: ${e.message}`); }
}
