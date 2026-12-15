// Diagnóstico de solo lectura: ¿qué ligas de Mister ve esta sesión y cuál es la activa? Sin cookies ni tokens ni nombres.
import { getHtml } from "./lib/mister-client.mjs";

const html = await getHtml("/feed");
for (const m of html.matchAll(/id_community=(\d+)/g)) {
  const antes = html.slice(Math.max(0, m.index - 260), m.index).replace(/>[^<]{0,200}</g, "><").replace(/\s+/g, " ");
  console.log(`liga ${m[1]} · contexto (solo etiquetas): ${antes.slice(-170)}`);
}
for (const k of ["id_community", "idCommunity", "currentCommunity", "community_id", "communityId", "active"]) {
  const r = [...html.matchAll(new RegExp(`["']?${k}["']?\\s*[:=]\\s*["']?(\\d+)`, "g"))].map(m => m[1]);
  if (r.length) console.log(`${k}: ${[...new Set(r)].join(",")}`);
}
