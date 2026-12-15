// Puntos de cada fuente (AS, Marca, MD, SofaScore) por jugador, leídos de 4 ligas privadas de Mister que solo se usan para esto:
// cada una puntúa con una sola fuente, así que Mister da el desglose que no da por ajax en la liga principal.
// Se cambia de liga con la misma sesión y SIEMPRE se vuelve a la principal (el resto del sync lee la liga activa).
import { ajax, getHtml, sleep, unwrap } from "./mister-client.mjs";

export const LIGAS_FUENTES = { as: "2568368", marca: "2568370", md: "2568371", sofascore: "2568372" };
export const LIGA_PRINCIPAL = "2533359";
const FUENTES = Object.keys(LIGAS_FUENTES);

// Mister responde al cambio de liga con una redirección normal (getHtml la toma por sesión caducada): se ignora.
const cambiarLiga = id => getHtml(`/action/change?id_community=${id}`).catch(() => {});

// Deja activa la liga principal (el sync lee la liga activa de la sesión).
export const asegurarPrincipal = () => cambiarLiga(LIGA_PRINCIPAL);

// ¿Han puntuado ya las cuatro fuentes en este partido? Mister lo avisa con una fecha por fuente.
export const partidoCerrado = g => !!(g.as_graded_date && g.marca_graded_date && g.mundodeportivo_graded_date && g.sofascore_graded_date);

// { idJugador: puntos } de los que han jugado en los partidos dados (ids) de una jornada leída.
export function puntosDe(gw, partidos) {
  const out = {};
  for (const id of partidos)
    for (const p of Object.values(gw.players?.[id]?.all || {}).flat())
      if (p?.played && p.points != null && Number.isFinite(+p.points)) out[String(p.id)] = +p.points;
  return out;
}

// Une las cuatro lecturas: { idJugador: { as, marca, md, sofascore } } de los que tienen las cuatro.
export function unirFuentes(porFuente) {
  const out = {};
  for (const id of Object.keys(porFuente.as || {}))
    if (FUENTES.every(k => porFuente[k]?.[id] != null)) out[id] = Object.fromEntries(FUENTES.map(k => [k, porFuente[k][id]]));
  return out;
}

// Lee los puntos de las cuatro fuentes de una jornada (solo de los partidos ya cerrados). Devuelve { jugadores, partidos, total }.
export async function leerFuentes(gwId) {
  const porFuente = {};
  let cerrados = [], total = 0;
  try {
    for (const k of FUENTES) {
      await cambiarLiga(LIGAS_FUENTES[k]);
      const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: String(gwId) }));
      const juegos = gw.games || [];
      total = juegos.length;
      cerrados = juegos.filter(partidoCerrado).map(g => String(g.id));
      porFuente[k] = puntosDe(gw, cerrados);
      await sleep(300);
    }
  } finally {
    await cambiarLiga(LIGA_PRINCIPAL);
  }
  return { jugadores: unirFuentes(porFuente), partidos: cerrados, total };
}
