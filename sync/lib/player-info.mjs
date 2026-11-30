// Ficha completa de un jugador en Mister (/ajax/sw/players con id): cláusula, dueño e historial.
// Una sola petición por jugador da lo mismo que player-community-info y además la ficha.
import { ajax, unwrap } from "./mister-client.mjs";

const pos = x => (Number.isFinite(+x) && +x > 0 ? +x : null);
const n = x => (x === null || x === undefined || x === "" || isNaN(+x) ? null : +x);

function clauseFrom(d) {
  const c = d?.clause || {};
  return {
    clause: pos(c.value) ? Math.round(+c.value) : null,
    owner: d?.owner?.id != null ? String(d.owner.id) : null,
    suelo: pos(c.floor),
    mult: pos(c.multiplier),
    saltos: Number.isFinite(+c.default) ? +c.default : null,
    cedido: d?.transfer?.origin === "loan",
    origen: d?.transfer?.origin || null
  };
}

let diagHecho = false;
function fichaFrom(r, currentGw) {
  const p = r.player || {};
  // Diagnóstico (solo con DIAG): qué trae cada jornada de un jugador (puntos por fuente, etc.). Sin datos de cuentas.
  if (process.env.DIAG && !diagHecho && (r.points || []).length) {
    diagHecho = true;
    const ult = [...r.points].reverse().find(j => j.teamPlayed) || r.points[r.points.length - 1];
    console.log("DIAG ficha claves:", Object.keys(r).join(","));
    console.log("DIAG ficha jornada:", JSON.stringify(ult).slice(0, 1500));
    console.log("DIAG ficha points_history:", JSON.stringify(r.points_history).slice(0, 1500));
  }
  const jornadas = (r.points || [])
    .filter(j => currentGw == null || j.number <= currentGw)
    .map(j => ({ n: j.number, pts: n(j.points?.points), jugo: !!j.teamPlayed, rival: n(j.rivalId) }));
  const chart = r.values_chart?.points || [];
  const next = Object.values(r.next_match || {})[0];
  return {
    edad: n(p.bio?.age), pais: p.bio?.country?.flag || null, altura: n(p.bio?.height),
    equipo: n(p.team?.id), lesion: (p.injury || [])[0]?.description || null,
    jornadas,
    valores: chart.slice(-120).map(v => ({ f: v.date, v: n(v.value) })),
    maximo: r.values_chart?.max || null, minimo: r.values_chart?.min || null,
    cambios: (r.values || []).map(v => ({ t: v.time, v: n(v.value), c: n(String(v.change).replace(/\./g, "")) })),
    traspasos: (r.owners || []).slice(0, 8).map(o => ({ de: o.from, a: o.to, precio: n(o.price), fecha: o.date, tipo: o.transferType || o.type })),
    proximo: next ? { local: n(next.id_home), visitante: n(next.id_away), ts: (n(next.date?.ts) || 0) * 1000 } : null,
    partidos: n(r.player_extra?.matches), goles: n(r.player_extra?.goals), tarjetas: n(r.player_extra?.cards),
    casa: Object.values(r.home || {})[0] || null, fuera: Object.values(r.away || {})[0] || null
  };
}

export async function playerInfo(id, currentGw) {
  try {
    const r = unwrap(await ajax("/ajax/sw/players", { post: "players", id }));
    if (r?.player?.clause) return { ...clauseFrom(r.player), ficha: fichaFrom(r, currentGw) };
  } catch (e) {
    console.warn(`ficha ${id}: ${e.message}`);
  }
  // Plan B: la ficha de comunidad de siempre (solo cláusula).
  const d = unwrap(await ajax("/ajax/player-community-info", { id_player: id }));
  return { ...clauseFrom(d), ficha: null };
}
