// Diagnóstico de solo lectura: ¿dónde da Mister las alineaciones probables y las confirmadas de cada partido?
// Imprime solo claves y la forma de los datos (nunca cookies ni tokens).
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";

const RE = /lineup|alinea|probab|start|confirm|formation|eleven|titular|bench|suplent/i;
// Recorre un objeto y lista las rutas cuyo nombre encaja, con su tipo y tamaño.
function rutas(o, base = "", out = [], prof = 0) {
  if (!o || typeof o !== "object" || prof > 6 || out.length > 60) return out;
  for (const [k, v] of Object.entries(o)) {
    const r = base ? `${base}.${k}` : k;
    if (RE.test(k)) out.push(`${r}: ${Array.isArray(v) ? `array(${v.length})` : typeof v}${v && typeof v === "object" ? ` claves=${Object.keys(v).slice(0, 12).join(",")}` : ` = ${String(v).slice(0, 60)}`}`);
    if (v && typeof v === "object" && !/^\d+$/.test(k) || /^\d+$/.test(k) && prof < 3) rutas(v, r, out, prof + 1);
  }
  return out;
}
const ejemplo = (o, n = 900) => JSON.stringify(o).replace(/[A-Za-z0-9_\-.]{40,}/g, "***").slice(0, n);

const feed = await getHtml("/feed");
const gwId = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
console.log("gameweek claves:", Object.keys(gw).join(","));
const games = (gw.games || []).sort((a, b) => (a.date?.ts || 0) - (b.date?.ts || 0));
console.log("partidos:", games.map(g => `${g.id}:${g.status}`).join(" "));
const elegidos = [...games.filter(g => g.status !== "played").slice(0, 2), ...games.filter(g => g.status === "played").slice(-1)];
for (const g of elegidos) {
  console.log(`\n===== partido ${g.id} (${g.status})`);
  console.log("game claves:", Object.keys(g).join(","));
  const block = gw.players?.[g.id] || {};
  console.log("bloque jugadores claves:", Object.keys(block).join(","));
  const uno = Object.values(block.all || {}).flat()[0];
  if (uno) console.log("jugador claves:", Object.keys(uno).join(","));
  for (const [nombre, fn] of [["sw/match", () => ajax("/ajax/sw/match", { post: "match", id: g.id })], ["sw/game", () => ajax("/ajax/sw/game", { post: "game", id: g.id })]]) {
    try {
      const r = unwrap(await fn());
      console.log(`-- ${nombre} claves:`, Object.keys(r || {}).join(","));
      for (const l of rutas(r)) console.log("   ", l);
      const lu = Object.entries(r || {}).find(([k]) => RE.test(k));
      if (lu) console.log("   ejemplo", lu[0], ejemplo(lu[1]));
    } catch (e) { console.log(`-- ${nombre}: ERROR ${e.message}`); }
  }
  try {
    const html = await getHtml(`/match?id=${g.id}`);
    const hits = [...html.matchAll(/(probable|confirmad|alineaci|lineup)[^<]{0,80}/gi)].slice(0, 8).map(m => m[0].replace(/\s+/g, " "));
    console.log("-- html /match:", html.length, "car.;", hits.join(" | "));
  } catch (e) { console.log("-- html /match: ERROR", e.message); }
}
