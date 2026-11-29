// Diagnóstico de solo lectura: premio de Mister vs. goles y once ideal de cada alineación.
import { getHtml, ajax, unwrap, sleep } from "./lib/mister-client.mjs";
await getHtml("/feed");
const pay = {};
for (let off = 0; off <= 100; off += 20) {
  const j = await ajax("/ajax/feed", { end: false, loading: false, offset: off, cardsPerPage: 20 });
  if (j.status !== "ok") break;
  for (const c of j.data || []) if (c.category === "gameweek_end")
    for (const p of c.data.ranking.ranking.positions) (pay[c.data.id_gameweek] ||= {})[p.idUc] = p;
}
for (const gw of Object.keys(pay)) {
  const g = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gw }));
  const ideal = new Set((g.best_lineup?.selection?.cards || []).map(c => String(c.cardId)));
  const ev = {};
  for (const blk of Object.values(g.players || {})) for (const list of Object.values(blk.all || {})) for (const p of list || []) ev[String(p.id)] = { e: (p.events || []).map(e => e.category), bx: p.best_xi };
  console.log(`J${g.gameweekStatus?.gameweek} categorías eventos:`, [...new Set(Object.values(ev).flatMap(v => v.e))].join(","));
  for (const [uc, p] of Object.entries(pay[gw])) {
    const u = unwrap(await ajax("/ajax/sw/users", { post: "users", id: uc, gameweek: gw }));
    const xi = [];
    for (const [k, s] of Object.entries(u.lineup?.positions || {})) if (k !== "count") for (const x of Object.values(s || {})) if (x?.id) xi.push(String(x.id));
    const goals = xi.reduce((s, id) => s + (ev[id]?.e || []).filter(c => c === "goal").length, 0);
    const assists = xi.reduce((s, id) => s + (ev[id]?.e || []).filter(c => c === "assist").length, 0);
    const idl = xi.filter(id => ideal.has(id)).length;
    const bx = xi.filter(id => ev[id]?.bx).length;
    console.log(`  rank ${p.rank} ${p.user.name}: pts ${p.points} pago ${p.payment / 1e6}M · goles ${goals} · asist ${assists} · ideal ${idl} · best_xi ${bx} · puntuaron ${p.scoredLinedUpPlayers}`);
    await sleep(200);
  }
}
