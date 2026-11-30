// Diagnóstico de solo lectura: ¿qué puntuaciones por fuente (AS, Marca, MD, SofaScore) da Mister de un partido?
// Nunca imprime cookies ni tokens: se tapan las cadenas largas y cualquier línea con "auth".
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";

const tapar = s => String(s).replace(/auth[^,;]{0,200}/gi, "auth:***").replace(/[A-Za-z0-9_\-.]{40,}/g, "***");
const [matchId, playerId] = process.argv.slice(2);

async function probar(nombre, fn) {
  try {
    const r = await fn();
    const txt = typeof r === "string" ? r : JSON.stringify(r);
    console.log(`== ${nombre}: ${txt.length} caracteres`);
    if (typeof r === "object") console.log("claves:", Object.keys(unwrap(r) || {}).join(","));
    const claves = ["sofascore", "cronista", "picas", "marca", "mundodeportivo", "scoring", "rating", "\"as\""];
    let n = 0;
    for (const k of claves) {
      let i = txt.toLowerCase().indexOf(k);
      while (i >= 0 && n < 14) {
        console.log(`  [${k}] …${tapar(txt.slice(Math.max(0, i - 120), i + 220)).replace(/\s+/g, " ")}…`);
        n++;
        i = txt.toLowerCase().indexOf(k, i + 400);
      }
    }
  } catch (e) { console.log(`== ${nombre}: ERROR ${e.message}`); }
}

await probar("ajax sw/match", () => ajax("/ajax/sw/match", { post: "match", id: matchId }));
await probar("ajax sw/game", () => ajax("/ajax/sw/game", { post: "game", id: matchId }));
await probar("html /match", () => getHtml(`/match?id=${matchId}`));
await probar("html /game", () => getHtml(`/game/${matchId}`));
await probar("ajax sw/players puntos", async () => { const r = unwrap(await ajax("/ajax/sw/players", { post: "players", id: playerId })); return { points: (r.points || []).slice(-2), points_history: r.points_history }; });
await probar("html /players", () => getHtml(`/players/${playerId}`));
