// Diagnóstico de solo lectura: qué trae Mister de un jugador durante un partido en juego.
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";
const feed = await getHtml("/feed");
const gwId = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
for (const g of gw.games || []) console.log("game", g.id, g.status, JSON.stringify(Object.keys(g)));
const live = (gw.games || []).find(g => !["played", "fixture"].includes(g.status)) || (gw.games || []).find(g => g.status === "played");
const block = gw.players?.[live.id] || {};
console.log("block keys", Object.keys(block));
const list = Object.values(block.all || {})[0] || [];
console.log("player keys", JSON.stringify(Object.keys(list[0] || {})));
for (const p of list.slice(0, 6)) {
  const s = { ...p }; delete s.photoUrl; delete s.teamLogoUrl;
  console.log(JSON.stringify(s).replace(/https?:\/\/[^"]+/g, "url").slice(0, 900));
}
// Ficha de jugador en directo
const r = unwrap(await ajax("/ajax/sw/players", { post: "players", id: list[0].id }));
const last = (r.points || []).find(j => j.number === gw.gameweekStatus?.gameweek);
console.log("ficha jornada", JSON.stringify(last).slice(0, 800));
console.log("ficha claves", Object.keys(r).join(","));
