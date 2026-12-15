// Jornada de Mister: partidos en directo, puntos por jugador, alineación de cada mánager,
// once ideal, premios y archivo de jornadas pasadas. Se ejecuta cada 5 minutos (sync-jornada.yml).
// Solo lectura en Mister.
import { ajax, getHtml, hasCookie, sleep, unwrap } from "./lib/mister-client.mjs";
import { initDb } from "./lib/firebase.mjs";
import { FieldValue } from "firebase-admin/firestore";
import { notifyGameweekStart, notifyOperations, notifyPrizes } from "./lib/avisos.mjs";
import { eventPoints, fetchComuniazo, fetchMinute, matchRatings, ratingPoints } from "./lib/comuniazo.mjs";
import { playerInfo } from "./lib/player-info.mjs";
import { asegurarPrincipal, leerFuentes, partidoCerrado as fuentesCerradas } from "./lib/fuentes.mjs";

const num = v => (v === null || v === undefined || v === "" || v === "-" || v === "?" || isNaN(+v) ? null : +v);
const EVENT_KEYS = new Set(["goal", "assist", "penalty", "penalty_saved", "saved_penalty", "penalty_failed", "missed_penalty", "own_goal", "yellow", "second_yellow", "double", "red", "sub_in", "sub_out", "saves"]);
const BACKFILL_PER_RUN = 3;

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
    // En juego: Mister da puntos en directo (nota de SofaScore + eventos) en livePoints.
    vivo: p.status === "playing" || p.match_status === "playing",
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

async function leagueContext(db) {
  const [estadoSnap, mapaSnap] = await Promise.all([db.doc("mister/estado").get(), db.doc("mister/mapa").get()]);
  const estado = estadoSnap.exists ? estadoSnap.data() : {};
  const mapa = mapaSnap.exists ? mapaSnap.data().mapa || {} : {};
  const byName = {};
  for (const m of estado.managers || []) if (mapa[m.id]) byName[m.name] = mapa[m.id];
  return { estado, mapa, memberOf: name => byName[name] || null };
}

// Dueño (miembro de la app) de cada jugador alineado en la jornada.
function ownersOf(gw, memberOf) {
  const owners = {};
  for (const block of Object.values(gw.players || {}))
    for (const team of Object.values(block?.league || {}))
      for (const [manager, list] of Object.entries(team || {}))
        for (const p of list || []) { const m = memberOf(manager); if (m) owners[String(p.id)] = m; }
  return owners;
}

let diagHecho = false;
function buildMatches(gw, owners) {
  return (gw.games || []).map(g => {
    const block = gw.players?.[g.id] || {};
    if (process.env.DIAG && !diagHecho) {
      const uno = Object.values(block.all || {}).flat().find(p => p?.played);
      if (uno) { diagHecho = true; console.log("DIAG jugador partido:", JSON.stringify(uno).slice(0, 2500)); console.log("DIAG bloque claves:", Object.keys(block).join(","), "| partido claves:", Object.keys(g).join(",")); }
    }
    const jugadores = {};
    for (const [teamId, list] of Object.entries(block.all || {}))
      jugadores[teamId] = (list || []).map(p => ({ ...slimPlayer(p), dueno: owners[String(p.id)] || null }));
    // Alineaciones antes del partido: Mister da la probable y, ~1 h antes, la confirmada (preview de la jornada).
    const prev = gw.preview?.[g.id];
    const once = prev?.players ? Object.fromEntries(Object.entries(prev.players).map(([eq, l]) =>
      [eq, (l || []).map(p => ({ id: String(p.id), pos: num(p.position), nombre: p.short || p.name || "" }))])) : null;
    return {
      id: String(g.id),
      local: num(g.id_home), visitante: num(g.id_away),
      ...(once ? { once, onceConfirmado: !!prev.confirmed || Object.values(prev.players).flat().every(p => p.confirmed) } : {}),
      golesLocal: num(g.goals_home), golesVisitante: num(g.goals_away),
      estado: g.status, ts: (num(g.date?.ts) || 0) * 1000, texto: g.date?.text || "", minuto: num(g.minute),
      jugadores
    };
  }).sort((a, b) => a.ts - b.ts);
}

// Once ideal de la jornada según Mister (best_lineup), con el dueño si es de la liga.
function buildIdeal(gw, owners) {
  const sel = gw.best_lineup?.selection;
  if (!sel?.cards?.length) return null;
  return {
    formacion: sel.formation || null, puntos: num(sel.score), valor: num(sel.marketValue),
    jugadores: sel.cards.map(c => ({
      id: String(c.cardId), nombre: c.cardName || "", pos: num(c.position), pts: num(c.score),
      equipo: num(c.teamId), valor: num(c.marketValue), dueno: owners[String(c.cardId)] || null
    }))
  };
}

function flattenLineup(lineup, ideal) {
  const rows = [];
  for (const [pos, slots] of Object.entries(lineup?.positions || {})) {
    if (pos === "count" || !slots || typeof slots !== "object") continue;
    for (const p of Object.values(slots)) if (p && p.id)
      rows.push({ ...slimPlayer(p), pos: num(p.position) ?? num(pos), foto: p.photoUrl || null, escudo: p.teamLogoUrl || null, ideal: ideal.has(String(p.id)) });
  }
  return rows;
}

async function readManager(managerId, gwId, ideal) {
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
    alineacion: flattenLineup(u.lineup, ideal),
    banquillo: (u.bench || []).map(p => ({ ...slimPlayer(p), foto: p.photoUrl || null, escudo: p.teamLogoUrl || null })),
    historial
  };
}

// Lee una jornada completa (partidos, once ideal y equipos de la liga).
async function readGameweek(gwId, ctx) {
  const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
  const status = gw.gameweekStatus || {};
  const owners = ownersOf(gw, ctx.memberOf);
  const ideal = buildIdeal(gw, owners);
  const idealIds = new Set((ideal?.jugadores || []).map(p => p.id));
  const equipos = {};
  for (const m of ctx.estado.managers || []) {
    const member = ctx.mapa[m.id];
    if (!member) continue;
    try { equipos[member] = { manager: m.name, ...(await readManager(m.id, gwId, idealIds)) }; }
    catch (e) { console.warn(`Alineación de ${m.name}: ${e.message}`); }
    await sleep(300);
  }
  for (const e of Object.values(equipos)) e.enIdeal = (e.alineacion || []).filter(p => p.ideal).length;
  return { gw, status, partidos: buildMatches(gw, owners), ideal, equipos };
}

// Partidos en juego: nota de SofaScore (vía Comuniazo, cada ~60 s) → puntos con la tabla de Mister + goles y tarjetas.
// Al acabar el partido mandan los puntos oficiales de Mister. Si Comuniazo falla, se quedan los de Mister.
// Devuelve { idJugador: nota decimal } de lo leído ahora (para guardarla: al acabar Mister solo deja los puntos).
async function applyLiveRatings(partidos, equipos) {
  const live = partidos.filter(p => !["played", "fixture"].includes(p.estado));
  if (!live.length) return {};
  let boxes;
  try { boxes = await fetchComuniazo(); } catch (e) { console.warn("Comuniazo:", e.message); return {}; }
  const override = {};
  for (const match of live) {
    const players = Object.values(match.jugadores || {}).flat();
    const found = matchRatings(boxes, players);
    if (!found) { console.warn(`Comuniazo: sin datos para el partido ${match.id}`); continue; }
    let n = 0;
    for (const p of players) {
      const nota = found.map[p.id];
      if (nota == null) continue;
      const pts = ratingPoints(nota) + eventPoints(p.eventos, p.pos);
      Object.assign(p, { nota, ptsMister: p.pts, pts, fuente: "sofascore" });
      override[p.id] = { pts, nota };
      n++;
    }
    match.fuenteDirecto = "sofascore";
    match.minutoTexto = await fetchMinute(found.box.url).catch(() => null);
    console.log(`Comuniazo: ${n} notas en directo para el partido ${match.id}`);
    if (process.env.DIAG) console.log("DIAG directo:", players.slice(0, 8).map(p => `${p.nombre} nota=${p.nota} pts=${p.pts} mister=${p.ptsMister} jugado=${p.jugado} vivo=${p.vivo} ev=${(p.eventos || []).length}`).join(" | "), "| box:", found.box.local, "-", found.box.visitante, found.box.jugadores.slice(0, 4).map(j => `${j.nombre}:${j.nota}`).join(","));
  }
  // El once de cada uno y sus totales siguen a esos puntos en directo.
  for (const e of Object.values(equipos)) {
    let delta = 0;
    for (const p of e.alineacion || []) {
      const o = override[p.id];
      if (!o) continue;
      delta += o.pts - (p.pts || 0);
      Object.assign(p, { ptsMister: p.pts, pts: o.pts, nota: o.nota, vivo: true, fuente: "sofascore" });
    }
    for (const p of e.banquillo || []) if (override[p.id]) Object.assign(p, { pts: override[p.id].pts, nota: override[p.id].nota, vivo: true });
    if (delta) { e.puntos = (e.puntos || 0) + delta; if (e.total != null) e.total += delta; }
  }
  return Object.fromEntries(Object.entries(override).map(([id, o]) => [id, o.nota]));
}

// Guarda en notasSofa/j{n} la última nota decimal de SofaScore de cada jugador vista en directo: es la que usará la
// puntuación propia del juego (FutbolFantasy solo la da ya convertida en puntos y Mister no la conserva al acabar).
async function guardarNotasSofa(db, numero, notas) {
  if (!numero || !Object.keys(notas).length) return;
  await db.doc("notasSofa/j" + numero).set({ jugadores: notas, actualizado: Date.now() }, { merge: true });
}

export async function syncJornada(db, { quick = false } = {}) {
  const ctx = await leagueContext(db);
  const gwId = await currentGameweekId();
  const { gw, status, partidos, ideal, equipos } = await readGameweek(gwId, ctx);
  const notasSofa = await applyLiveRatings(partidos, equipos);
  const now = Date.now();
  const numero = status.gameweek ?? null;
  await guardarNotasSofa(db, numero, notasSofa).catch(e => console.warn("Notas SofaScore:", e.message));

  await db.doc("jornada/actual").set({
    gwId, numero, estado: status.status || null, enDirecto: !!status.isLive,
    inicio: status.firstMatchDate || null, fin: status.lastMatchDate || null,
    partidos, ideal, actualizado: now
  });
  await db.doc("jornada/equipos").set({ gwId, numero, equipos, actualizado: now });
  if (numero) await db.doc("jornadas/" + numero).set({ gwId, numero, estado: status.status || null, partidos, ideal, equipos, actualizado: now }, { merge: true });

  let live = (gw.games || []).filter(g => !["played", "fixture"].includes(g.status)).length;
  // Partidos adelantados de otra jornada que se juegan estos días: se guardan en su jornada (jornadas/{n})
  // con los puntos de cada jugador, también en directo, para que La Liguilla los puntúe en su jornada.
  live += await syncAdelantados(db, ctx, numero).catch(e => { console.warn("Adelantados:", e.message); return 0; });
  console.log(`Jornada ${numero} (${status.status}): ${gw.games?.length || 0} partidos, ${live} en juego, ${Object.keys(equipos).length} equipos`);
  if (process.env.DIAG) console.log("DIAG claves jornada:", Object.keys(gw).join(","), "| preview:", gw.preview ? Object.keys(gw.preview).length + " partidos " + JSON.stringify(Object.values(gw.preview)[0] || {}).slice(0, 600) : "no");

  // Inicio real de la jornada: sin los partidos adelantados (o aplazados) a más de 5 días del grueso.
  const firstTs = inicioPrincipal(partidos);
  if (Number.isFinite(firstTs)) await notifyGameweekStart(db, { numero, start: firstTs }).catch(e => console.warn("Aviso de inicio:", e.message));

  if (!quick) {
    await backfill(db, ctx, gw.gameweeks || [], numero);
    await syncNotasCerradas(db, gw.gameweeks || [], numero);
    await syncCalendario(db, gw.gameweeks || []).catch(e => console.warn("Calendario:", e.message));
    await syncFuentes(db, gw.gameweeks || [], numero);
  }
  return { numero, gameweeks: gw.gameweeks || [], live };
}

async function syncAdelantados(db, ctx, actual) {
  const cal = (await db.doc("jornada/calendario").get()).data()?.jornadas || {};
  const now = Date.now();
  let live = 0;
  for (const [k, c] of Object.entries(cal)) {
    if (+k === actual || !c?.gwId) continue;
    // Solo jornadas con algún partido empezado hace poco (o a punto) y que no sea la actual.
    const cerca = (c.partidos || []).some(p => p.ts && p.ts <= now + 15 * 6e4 && p.ts >= now - 3 * 864e5);
    if (!cerca) continue;
    const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: c.gwId }));
    const partidos = buildMatches(gw, ownersOf(gw, ctx.memberOf));
    await guardarNotasSofa(db, +k, await applyLiveRatings(partidos, {})).catch(e => console.warn("Notas SofaScore:", e.message));
    const status = gw.gameweekStatus || {};
    await db.doc("jornadas/" + k).set({ gwId: String(c.gwId), numero: +k, estado: status.status || null, partidos, actualizado: now }, { merge: true });
    const enJuego = partidos.filter(p => !["played", "fixture"].includes(p.estado)).length;
    live += enJuego;
    console.log(`Jornada ${k} (adelantados): ${partidos.filter(p => p.estado !== "fixture").length} partidos empezados, ${enJuego} en juego`);
  }
  return live;
}

// Primer partido del bloque principal de una jornada (los adelantados/aplazados a más de 5 días no cuentan).
export function inicioPrincipal(partidos) {
  const ts = partidos.map(p => p.ts).filter(t => t > 0).sort((a, b) => a - b);
  if (!ts.length) return Infinity;
  const med = ts[Math.floor((ts.length - 1) / 2)];
  return Math.min(...ts.filter(t => Math.abs(t - med) <= 5 * 864e5));
}

// Calendario de LaLiga según Mister (jornada/calendario): todas las jornadas con sus partidos, fechas y
// resultados, incluidos los adelantados y aplazados en la jornada a la que pertenecen. Cada 6 h como mucho;
// las jornadas ya acabadas y guardadas no se vuelven a pedir.
const CALENDARIO_CADA = 6 * 36e5;
async function syncCalendario(db, gameweeks) {
  if (!gameweeks.length) return;
  const ref = db.doc("jornada/calendario");
  const prev = (await ref.get()).data() || {};
  if (prev.actualizado && Date.now() - prev.actualizado < CALENDARIO_CADA) return;
  const jornadas = { ...(prev.jornadas || {}) };
  let pedidas = 0;
  for (const w of [...gameweeks].sort((a, b) => a.gameweek - b.gameweek)) {
    const n = String(w.gameweek);
    const ya = jornadas[n];
    if (ya && w.status === "finished" && (ya.partidos || []).every(p => p.estado === "played")) continue;
    try {
      const g = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: w.id }));
      jornadas[n] = {
        gwId: String(w.id), numero: w.gameweek, estado: g.gameweekStatus?.status || w.status || null,
        partidos: (g.games || []).map(x => ({
          id: String(x.id), local: num(x.id_home), visitante: num(x.id_away),
          golesLocal: num(x.goals_home), golesVisitante: num(x.goals_away),
          estado: x.status, ts: (num(x.date?.ts) || 0) * 1000, texto: x.date?.text || ""
        })).sort((a, b) => a.ts - b.ts)
      };
      pedidas++;
    } catch (e) { console.warn(`Calendario J${n}: ${e.message}`); }
    await sleep(300);
  }
  await ref.set({ jornadas, actualizado: Date.now() });
  console.log(`Calendario: ${Object.keys(jornadas).length} jornadas (${pedidas} leídas ahora)`);
}

// Anota en jornadas/{n}.cerradas qué partidos tienen ya todas sus fuentes puntuadas (el juego lo usa para dar sus notas por
// completas sin esperar a que FutbolFantasy rellene a los cronistas). Mira las 2 jornadas más recientes sin terminar de anotar;
// la lista de las ya completas se guarda en jornada/meta.notasCerradas.
async function syncNotasCerradas(db, gameweeks, current) {
  const metaRef = db.doc("jornada/meta");
  const hechas = new Set(((await metaRef.get()).data()?.notasCerradas || []).map(Number));
  const pendientes = gameweeks.filter(w => (w.status === "finished" || w.gameweek === current) && !hechas.has(w.gameweek))
    .sort((a, b) => b.gameweek - a.gameweek).slice(0, 2);
  for (const w of pendientes) {
    try {
      const g = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: String(w.id) }));
      const juegos = g.games || [];
      const cerradas = Object.fromEntries(juegos.filter(fuentesCerradas).map(x => [String(x.id), true]));
      if (Object.keys(cerradas).length) await db.doc("jornadas/" + w.gameweek).set({ cerradas }, { merge: true });
      if (juegos.length && Object.keys(cerradas).length === juegos.length) await metaRef.set({ notasCerradas: FieldValue.arrayUnion(w.gameweek) }, { merge: true });
      console.log(`Notas cerradas J${w.gameweek}: ${Object.keys(cerradas).length}/${juegos.length} partidos`);
    } catch (e) { console.warn(`Notas cerradas J${w.gameweek}: ${e.message}`); }
    await sleep(300);
  }
}

// Puntos por fuente (AS, Marca, MD, SofaScore) de las 2 jornadas más recientes, desde las 4 ligas de prueba de Mister, en
// fuentes/j{n}. Se relee como mucho cada 20 min y se da por completa cuando todos los partidos están puntuados por las
// cuatro fuentes desde hace 3 h (los cronistas corrigen a veces). Va la última del sync: deja la liga principal activa.
const FUENTES_CADA = 20 * 6e4, FUENTES_ESPERA = 3 * 36e5;
async function syncFuentes(db, gameweeks, current) {
  const candidatas = gameweeks.filter(w => w.status === "finished" || w.gameweek === current)
    .sort((a, b) => b.gameweek - a.gameweek).slice(0, 2);
  for (const w of candidatas) {
    const ref = db.doc("fuentes/j" + w.gameweek);
    const prev = (await ref.get()).data() || {};
    if (prev.completa || Date.now() - (prev.actualizado || 0) < FUENTES_CADA) continue;
    try {
      const { jugadores, partidos, total } = await leerFuentes(w.id);
      const todos = total > 0 && partidos.length === total;
      const desde = todos ? prev.completaDesde || Date.now() : null;
      await ref.set({ numero: w.gameweek, jugadores, partidos, total, completaDesde: desde, completa: !!desde && Date.now() - desde >= FUENTES_ESPERA, actualizado: Date.now() });
      console.log(`Fuentes J${w.gameweek}: ${Object.keys(jugadores).length} jugadores con las 4 fuentes · ${partidos.length}/${total} partidos`);
    } catch (e) { console.warn(`Fuentes J${w.gameweek}: ${e.message}`); }
  }
}

// Guarda poco a poco las jornadas ya jugadas que aún no están en Firestore.
// La lista de archivadas se guarda en jornada/meta: así cada pasada (cada 5 min) lee 1 documento en
// vez de todas las jornadas (la cuota gratis de Firestore es de 50.000 lecturas al día).
async function backfill(db, ctx, gameweeks, current) {
  const metaRef = db.doc("jornada/meta");
  const acabadas = gameweeks.filter(w => w.status === "finished" && w.gameweek !== current);
  let have = new Set(((await metaRef.get()).data()?.archivadas || []).map(String));
  if (acabadas.every(w => have.has(String(w.gameweek)))) return;
  have = new Set((await db.collection("jornadas").select("cerrada").get()).docs.filter(d => d.data().cerrada).map(d => d.id));
  await metaRef.set({ archivadas: [...have].map(Number).sort((a, b) => a - b) }, { merge: true });
  const todo = acabadas.filter(w => !have.has(String(w.gameweek)))
    .sort((a, b) => b.gameweek - a.gameweek).slice(0, BACKFILL_PER_RUN);
  for (const w of todo) {
    try {
      const { status, partidos, ideal, equipos } = await readGameweek(String(w.id), ctx);
      await db.doc("jornadas/" + w.gameweek).set({ gwId: String(w.id), numero: w.gameweek, estado: status.status || "finished", partidos, ideal, equipos, cerrada: true, actualizado: Date.now() }, { merge: true });
      await metaRef.set({ archivadas: FieldValue.arrayUnion(w.gameweek) }, { merge: true });
      console.log(`Archivada la jornada ${w.gameweek}`);
    } catch (e) { console.warn(`Jornada ${w.gameweek}: ${e.message}`); }
  }
}

// Premios de fin de jornada que paga Mister (tarjetas gameweek_end del muro de la liga).
export async function syncPremios(db) {
  const ctx = await leagueContext(db);
  await getHtml("/feed");
  const found = {};
  for (let offset = 0; offset <= 200; offset += 20) {
    const j = await ajax("/ajax/feed", { end: false, loading: false, offset, cardsPerPage: 20 });
    if (j?.status !== "ok" || !Array.isArray(j.data) || !j.data.length) break;
    for (const c of j.data) {
      if (c.category !== "gameweek_end") continue;
      const n = num(c.data?.gameweek);
      const positions = c.data?.ranking?.ranking?.positions || [];
      const premios = {};
      for (const p of positions) {
        const member = ctx.mapa[String(p.idUc)];
        if (member) premios[member] = { puesto: num(p.rank), pts: num(p.points), pago: num(p.payment) ?? 0, puntuaron: num(p.scoredLinedUpPlayers) };
      }
      if (n && Object.keys(premios).length) found[n] = { premios, fecha: c.created || null };
    }
    await sleep(300);
  }
  let nuevos = 0;
  for (const [n, f] of Object.entries(found)) {
    const ref = db.doc("jornadas/" + n);
    const snap = await ref.get();
    const had = snap.exists && snap.data().premios;
    await ref.set({ numero: +n, premios: f.premios, premiosFecha: f.fecha, cerrada: snap.exists ? !!snap.data().cerrada : false }, { merge: true });
    if (!had) {
      nuevos++;
      // Solo se avisa de premios recientes (menos de 2 días), no de los que se recuperan del historial.
      if (f.fecha && Date.now() - Date.parse(f.fecha.replace(" ", "T") + "Z") < 2 * 864e5) await notifyPrizes(db, n, f.premios);
    }
  }
  if (Object.keys(found).length)
    await db.doc("jornada/premios").set({ jornadas: Object.fromEntries(Object.entries(found).map(([n, f]) => [n, f.premios])), actualizado: Date.now() }, { merge: true });
  await db.doc("jornada/meta").set({ premiosLeidos: Date.now() }, { merge: true });
  console.log(`Premios: ${Object.keys(found).length} jornadas en el muro, ${nuevos} nuevas`);
}

// Los premios llegan horas después de acabar la jornada: se buscan como mucho cada 30 minutos
// mientras la última jornada acabada no los tenga.
async function maybePremios(db, gameweeks, current) {
  const last = gameweeks.filter(w => w.status === "finished" && w.gameweek !== current).map(w => w.gameweek).sort((a, b) => b - a)[0];
  if (!last) return;
  const [snap, act] = await Promise.all([db.doc("jornadas/" + last).get(), db.doc("jornada/meta").get()]);
  if (snap.exists && snap.data().premios) return;
  if (Date.now() - (act.data()?.premiosLeidos || 0) < 30 * 6e4) return;
  await syncPremios(db);
}

const LIVE_EVERY_MS = 45_000;
const LIVE_WINDOW_MS = 4.5 * 60_000;

async function liveLoop(db) {
  const end = Date.now() + LIVE_WINDOW_MS;
  while (Date.now() + LIVE_EVERY_MS < end) {
    await sleep(LIVE_EVERY_MS);
    try {
      const { live } = await syncJornada(db, { quick: true });
      if (!live) break;
    } catch (e) { console.warn("Lectura en directo:", e.message); }
  }
}

// Fichas que alguien acaba de abrir en Cantal League y aún no existen: se hacen aquí (cada 5 min).
async function fichasPedidas(db, gwNum) {
  const pedidas = (await db.collection("fichasPedidas").limit(25).get()).docs;
  let n = 0;
  for (const d of pedidas) {
    const c = await playerInfo(d.id, gwNum).catch(() => null);
    if (c?.ficha) { await db.doc("fichas/m" + d.id).set({ ...c.ficha, sync: Date.now() }, { merge: true }); n++; }
    await d.ref.delete();
    await sleep(250);
  }
  if (pedidas.length) console.log(`Fichas pedidas: ${n} de ${pedidas.length}`);
}

async function main() {
  const db = initDb();
  try {
    if (!hasCookie()) throw new Error("Falta el secreto MISTER_COOKIE");
    await asegurarPrincipal();   // por si una pasada anterior se cortó con una liga de prueba activa
    const { numero, gameweeks, live } = await syncJornada(db);
    await fichasPedidas(db, numero).catch(e => console.warn("Fichas pedidas:", e.message));
    await maybePremios(db, gameweeks, numero).catch(e => console.warn("Premios:", e.message));
    // Con partidos en juego, la misma ejecución sigue leyendo cada ~45 s hasta que arranque la siguiente,
    // así los puntos en directo se ven casi al momento (GitHub no deja programar menos de 5 minutos).
    if (live) await liveLoop(db);
  } catch (e) {
    console.error("ERROR:", e.message);
    process.exitCode = 1;
  }
  await notifyOperations(db).catch(e => console.warn("Avisos de operaciones:", e.message));
}

if (import.meta.url === `file://${process.argv[1]}`) main();
