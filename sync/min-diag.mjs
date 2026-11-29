import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";
const feed = await getHtml("/feed");
const gwId = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
for (const g of gw.games || []) if (!["played", "fixture"].includes(g.status)) {
  const x = { ...g }; delete x.home; delete x.away; delete x.tv;
  console.log("LIVE", new Date().toISOString(), JSON.stringify(x).replace(/https?:\/\/[^"]+/g, "url").slice(0, 2500));
}
const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36" };
const t = await (await fetch("https://www.comuniazo.com/laliga/5452/deportivo-barcelona", { headers: H })).text();
const i = t.indexOf('class="score'); console.log("CZ", t.slice(i - 200, i + 900).replace(/\s+/g, " "));
