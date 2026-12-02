// Diagnóstico de solo lectura: ¿dónde da Mister las alineaciones probables y las confirmadas de cada partido?
// Imprime solo claves y la forma de los datos (nunca cookies ni tokens).
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";

const ejemplo = (o, n = 1500) => JSON.stringify(o ?? null).replace(/[A-Za-z0-9_\-.]{40,}/g, "***").slice(0, n);
const forma = o => (o && typeof o === "object" ? (Array.isArray(o) ? `array(${o.length})` : `claves=${Object.keys(o).slice(0, 20).join(",")}`) : String(o));

const feed = await getHtml("/feed");
const gwId = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
console.log("gameweeks:", ejemplo(gw.gameweeks, 600));
console.log("preview:", forma(gw.preview));
console.log("preview ejemplo:", ejemplo(gw.preview, 2500));
const g = (gw.games || [])[0];
console.log("\npartido", g.id, "confirmed_lineups:", ejemplo(g.confirmed_lineups, 300));
console.log("home:", forma(g.home), ejemplo(g.home, 600));
console.log("pulse:", forma(g.pulse));

// Jornada con partidos adelantados de hoy (si existe): busca en la lista de jornadas una con partidos en juego/hoy.
const lista = Array.isArray(gw.gameweeks) ? gw.gameweeks : Object.values(gw.gameweeks || {});
for (const w of lista.slice(-40)) {
  if (!w?.id || String(w.id) === String(gwId)) continue;
  const g2 = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: w.id })).games || [];
  const hoy = g2.filter(x => Math.abs((x.date?.ts || 0) * 1000 - Date.now()) < 864e5);
  if (!hoy.length) continue;
  for (const x of hoy) {
    console.log(`\n== jornada ${w.id} partido ${x.id} ${x.status} confirmed_lineups=${ejemplo(x.confirmed_lineups, 200)}`);
    console.log("home:", ejemplo(x.home, 800));
  }
  const full = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: w.id }));
  console.log("preview (jornada adelantada):", ejemplo(full.preview, 2500));
  console.log("players bloque:", Object.keys(full.players || {}).join(","));
  break;
}
