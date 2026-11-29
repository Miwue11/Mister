// Jornada de Mister: partidos en directo, puntos por jugador y alineación de cada mánager.
// Se ejecuta cada 10 minutos (sync-jornada.yml). Solo lectura en Mister.
import { ajax, getHtml, hasCookie, sleep, unwrap } from "./lib/mister-client.mjs";
import { initDb } from "./lib/firebase.mjs";

const num = v => (v === null || v === undefined || v === "" || v === "-" || v === "?" || isNaN(+v) ? null : +v);
const EVENT_KEYS = new Set(["goal", "assist", "penalty", "penalty_saved", "penalty_failed", "own_goal", "yellow", "second_yellow", "red", "sub_in", "sub_out", "saves"]);

const slimEvents = events =>
  Array.isArray(events) ? events.filter(e => EVENT_KEYS.has(e?.category)).map(e => ({ c: e.category, m: num(e.minute) })) : [];

function slimPlayer(p) {
  return {
    id: String(p.id),
    nombre: p.short || p.name || "",
    pos: num(p.position),
    equipo: num(p.id_team),
    pts: num(p.livePoints) ?? num(p.points),
    jugado: !!p.played,
    estado: p.match_status || p.status || null,
    eventos: slimEvents(p.events)
  };
}

// Tabla de LaLiga (nombres y escudos de equipos). Cambia poco: la escribe la lectura de cada 3 horas.
export async function syncLeagueTable(db) {
  const c = unwrap(await ajax("/ajax/sw/competition", { post: "competition" }));
  const table = Array.isArray(c?.table) ? c.table : [];
  if (!table.length) return;
  const equipos = {};
  for (const t of table) {
    equipos[t.id] = { nombre: t.name, escudo: String(t.teamLogoUrl || "").split("?")[0], pos: t.pos, pts: t.points, pj: t.played, dif: t.diff };
  }
  await db.doc("jornada/laliga").set({ equipos, actualizado: Date.now() });
}

async function currentGameweekId() {
  const feed = await getHtml("/feed");
  const id = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
  if (!id) throw new Error("No se encuentra la jornada en el feed (¿sesión caducada?)");
  return id;
}

// Nombre de mánager en Mister → miembro de la app.
function memberResolver(estado, mapa) {
  const byName = {};
  for (const m of estado?.managers || []) if (mapa[m.id]) byName[m.name] = mapa[m.id];
  return name => byName[name] || null;
}

function buildMatches(gw, memberOf) {
  return (gw.games || []).map(g => {
    const block = gw.players?.[g.id] || {};
    const owners = {};
    for (const team of Object.values(block.league || {}))
      for (const [manager, list] of Object.entries(team || {}))
        for (const p of list || []) { const m = memberOf(manager); if (m) owners[p.id] = m; }
    const jugadores = {};
    for (const [teamId, list] of Object.entries(block.all || {}))
      jugadores[teamId] = (list || []).map(p => ({ ...slimPlayer(p), dueno: owners[p.id] || null }));
    return {
      id: String(g.id),
      local: num(g.id_home), visitante: num(g.id_away),
      golesLocal: num(g.goals_home), golesVisitante: num(g.goals_away),
      estado: g.status, ts: (num(g.date?.ts) || 0) * 1000, texto: g.date?.text || "",
      jugadores
    };
  }).sort((a, b) => a.ts - b.ts);
}

function flattenLineup(lineup) {
  const rows = [];
  for (const [pos, slots] of Object.entries(lineup?.positions || {})) {
    if (pos === "count" || !slots || typeof slots !== "object") continue;
    for (const p of Object.values(slots)) if (p && p.id) rows.push({ ...slimPlayer(p), pos: num(p.position) ?? num(pos), foto: p.photoUrl || null, escudo: p.teamLogoUrl || null });
  }
  return rows;
}

async function readManager(managerId, gwId) {
  const u = unwrap(await ajax("/ajax/sw/users", { post: "users", id: managerId, gameweek: gwId }));
  const numberOf = Object.fromEntries((u.gameWeeks || []).map(w => [String(w.id), w.number]));
  const historial = Object.values(u.userGameWeeks || {})
    .filter(w => w && w.id_gameweek)
    .map(w => ({ n: numberOf[String(w.id_gameweek)] ?? null, pts: num(w.points) ?? 0 }))
    .filter(w => w.n != null)
    .sort((a, b) => a.n - b.n);
  const thisGw = u.userGameWeeks?.[gwId] || {};
  return {
    puntos: num(thisGw.points) ?? 0,
    formacion: thisGw.formation || null,
    total: num(u.season?.points) ?? null,
    media: num(u.season?.avg) ?? null,
    alineacion: flattenLineup(u.lineup),
    banquillo: (u.bench || []).map(p => ({ ...slimPlayer(p), foto: p.photoUrl || null, escudo: p.teamLogoUrl || null })),
    historial
  };
}

export async function syncJornada(db) {
  const gwId = await currentGameweekId();
  const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
  const status = gw.gameweekStatus || {};
  const [estadoSnap, mapaSnap] = await Promise.all([db.doc("mister/estado").get(), db.doc("mister/mapa").get()]);
  const estado = estadoSnap.exists ? estadoSnap.data() : {};
  const mapa = mapaSnap.exists ? mapaSnap.data().mapa || {} : {};
  const now = Date.now();

  await db.doc("jornada/actual").set({
    gwId, numero: status.gameweek ?? null, estado: status.status || null, enDirecto: !!status.isLive,
    inicio: status.firstMatchDate || null, fin: status.lastMatchDate || null,
    partidos: buildMatches(gw, memberResolver(estado, mapa)), actualizado: now
  });

  const equipos = {};
  for (const m of estado.managers || []) {
    const member = mapa[m.id];
    if (!member) continue;
    try { equipos[member] = { manager: m.name, ...(await readManager(m.id, gwId)) }; }
    catch (e) { console.warn(`Alineación de ${m.name}: ${e.message}`); }
    await sleep(300);
  }
  await db.doc("jornada/equipos").set({ gwId, numero: status.gameweek ?? null, equipos, actualizado: now });
  const live = (gw.games || []).filter(g => !["played", "fixture"].includes(g.status)).length;
  console.log(`Jornada ${status.gameweek} (${status.status}): ${gw.games?.length || 0} partidos, ${live} en juego, ${Object.keys(equipos).length} equipos`);
}

async function main() {
  const db = initDb();
  try {
    if (!hasCookie()) throw new Error("Falta el secreto MISTER_COOKIE");
    await syncJornada(db);
  } catch (e) {
    console.error("ERROR:", e.message);
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
