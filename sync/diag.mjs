// Diagnóstico de solo lectura: tarjetas de fin de jornada vía /ajax/feed.
import { getHtml, ajax } from "./lib/mister-client.mjs";
await getHtml("/feed");
for (let off = 0; off <= 200; off += 20) {
  let j;
  try { j = await ajax("/ajax/feed", { end: false, loading: false, offset: off, cardsPerPage: 20 }); }
  catch (e) { console.log("off", off, e.message); break; }
  if (off === 0) console.log("raw", JSON.stringify(j).replace(/https?:\/\/[^"]+/g, "url").slice(0, 600));
  const d = j.data || j;
  const cards = d.cards || d.feed || (Array.isArray(d) ? d : []);
  console.log(`off ${off} status ${j.status} n=${cards.length}:`, cards.map(c => c.category).join(","));
  for (const c of cards) if (c.category === "gameweek_end") console.log("GW_END", JSON.stringify(c).replace(/https?:\/\/[^"]+/g, "url").slice(0, 2500));
  if (j.status !== "ok") break;
}
