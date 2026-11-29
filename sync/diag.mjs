// Diagnóstico de solo lectura: premios de jornada vs. once ideal y goles.
import { ajax, getHtml, unwrap, sleep } from "./lib/mister-client.mjs";
const feed = await getHtml("/feed");
console.log("endpoints:", [...new Set([...feed.matchAll(/["'](\/?ajax\/[a-zA-Z0-9_\-\/]+)["']/g)].map(m => m[1]))].join(" "));
const fjs = await (await fetch("https://app-mister.mundodeportivo.com/file/forge-app/9df2e7a3/app/dist/js/views/feed.js")).text();
console.log("feed.js ajax:", [...new Set([...fjs.matchAll(/["'`]([^"'`]*(?:ajax|feed)[^"'`]{0,40})["'`]/g)].map(m => m[1]))].slice(0, 40).join(" | "));
//console.log("js:", [...new Set([...feed.matchAll(/src="([^"]+\.js[^"]*)"/g)].map(m => m[1].replace(/\?.*/, "")))].join(" "));
const standings = await getHtml("/standings");
const ids = [...new Set([...standings.matchAll(/users\/(\d+)/g)].map(m => m[1]))];
console.log("managers", ids.length);
for (const gw of ["4054", "4053", "4052"]) {
  const g = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gw }));
  const ideal = (g.best_lineup?.selection?.cards || []).map(c => c.cardId);
  console.log(`GW ${gw} J${g.gameweekStatus?.gameweek} once ideal:`, JSON.stringify(g.best_lineup?.selection?.cards?.[0]).slice(0, 300));
  for (const id of ids) {
    let u; try { u = unwrap(await ajax("/ajax/sw/users", { post: "users", id, gameweek: gw })); } catch { continue; }
    const xi = [];
    for (const [k, slots] of Object.entries(u.lineup?.positions || {})) if (k !== "count") for (const p of Object.values(slots || {})) if (p?.id) xi.push(p);
    const w = u.userGameWeeks?.[gw] || {};
    const goals = xi.reduce((s, p) => s + (p.events || []).filter(e => e.category === "goal").length, 0);
    const bx = xi.filter(p => p.best_xi).length;
    const inIdeal = xi.filter(p => ideal.includes(p.id)).length;
    console.log(`  ${u.name || u.user?.name || id}: pts ${w.points} · bestxi ${bx} · enIdeal ${inIdeal} · goles ${goals} · claves gw ${Object.keys(w).join(",")}`);
    await sleep(250);
  }
}
