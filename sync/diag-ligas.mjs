// Diagnóstico de solo lectura: puntos de J16 de un jugador y sistema de puntuación en cada liga de prueba de Mister.
// Cambia de liga con la misma sesión y SIEMPRE vuelve a la liga principal al acabar. Sin cookies ni tokens.
import { ajax, getHtml, sleep, unwrap } from "./lib/mister-client.mjs";

const PRINCIPAL = "2533359";
const PRUEBA = { "2568368": "AS", "2568370": "Marca", "2568371": "MD", "2568372": "SofaScore" };
const GW = "4057", PARTIDO = "39709", JUGADOR = "340";
try {
  for (const [id, nombre] of Object.entries(PRUEBA)) {
    await getHtml(`/action/change?id_community=${id}`).catch(() => {});   // responde con una redirección normal
    const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: GW }));
    const todos = Object.values(gw.players?.[PARTIDO]?.all || {}).flat();
    const isco = todos.find(p => String(p.id) === JUGADOR);
    console.log(`${nombre} (${id}): sistema ${JSON.stringify([...new Set(todos.map(p => p.scoring_system_id))])} · ${todos.length} jugadores · Isco J16 = ${isco?.points} · con puntos ${todos.filter(p => p.points != null).length}`);
    await sleep(400);
  }
} finally {
  await getHtml(`/action/change?id_community=${PRINCIPAL}`).catch(() => {});
  const html = await getHtml("/feed");
  console.log("liga activa al acabar:", [...html.matchAll(/<li id="c-(\d+)"><a class="btn active/g)].map(m => m[1]).join(",") || "ninguna");
}
