// Diagnóstico de solo lectura: liga activa de la sesión de Mister y sistema de puntuación de sus datos. Sin cookies ni tokens.
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";

const html = await getHtml("/feed");
for (const m of html.matchAll(/<li id="c-(\d+)"><a class="([^"]*)"/g)) console.log(`liga ${m[1]}: clases «${m[2].trim()}»`);
const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: "4057" }));
const todos = Object.values(gw.players?.["39709"]?.all || {}).flat();
console.log(`datos actuales: sistema ${JSON.stringify([...new Set(todos.map(p => p.scoring_system_id))])} · Isco J16 = ${todos.find(p => String(p.id) === "340")?.points}`);
