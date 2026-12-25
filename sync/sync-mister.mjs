// Lee Mister (solo lectura) y copia a Firebase lo que usa La Liguilla: jugadores, fichas, LaLiga y premios.
// Usa los endpoints internos de la web de Mister con la sesión de una cuenta de la liga.
// Nunca escribe nada en Mister.
import { ajax, getHtml, hasCookie, sleep } from "./lib/mister-client.mjs";
import { initDb } from "./lib/firebase.mjs";
import { syncLeagueTable, syncPremios } from "./jornada.mjs";
import { playerInfo } from "./lib/player-info.mjs";

import { emparejarValores, fetchValoresFF } from "./lib/ff-valores.mjs";
const COMMUNITY = (process.env.MISTER_COMMUNITY_ID || "").trim();
const MEMBERS = ["Miguel", "Agustin", "Jaime", "Carlos", "David"];
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function parseStandings(html) {
  const out = [], seen = new Set();
  const blocks = html.match(/<div class="player-row">[\s\S]*?<\/a>\s*<\/div>/g) || [];
  for (const b of blocks) {
    const id = (b.match(/users\/(\d+)\//) || [])[1];
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const raw = (b.match(/class="name\b[^"]*"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || "";
    const name = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || `Manager ${id}`;
    const played = (b.match(/class="played">([\s\S]*?)<\/div>/) || [])[1] || "";
    const vm = played.replace(/<[^>]+>/g, " ").match(/([\d.]{5,})/);
    out.push({ id, name, valor: vm ? Number(vm[1].replace(/\./g, "")) : null });
  }
  return out;
}

async function playerPool() {
  const all = [];
  for (let offset = 0; offset <= 3000; offset += 50) {
    const raw = await ajax("/ajax/sw/players", {
      post: "players", offset, order: 0, name: "",
      "filters[position]": 0, "filters[value_from]": 0, "filters[value_to]": 100000000, "filters[team]": 0,
      "filters[injured]": 0, "filters[favs]": 0, "filters[owner]": 0, "filters[benched]": 0, "filters[stealable]": 0
    });
    const batch = raw?.data?.players;
    if (!Array.isArray(batch) || !batch.length) break;
    all.push(...batch);
    if (batch.length < 50) break;
    await sleep(400);
  }
  return all;
}

// Estado médico del jugador. Mister lo da en `status` («injury» lesionado, «doubt» duda; los demás valores son
// sanciones o ausencias que no se cuentan aquí). Si trae el detalle de la lesión (`injury`), se usa como texto.
function estadoMedico(p) {
  const texto = Array.isArray(p.injury) ? p.injury[0]?.description : null;
  if (p.status === "injury" || (Array.isArray(p.injury) && p.injury.length) || p.injured) return texto || "Lesionado";
  if (p.status === "doubt") return texto || "Duda";
  return null;
}

function autoMap(managers, saved) {
  const map = { ...saved };
  const used = new Set(Object.values(map));
  for (const m of managers) {
    if (map[m.id]) continue;
    const n = norm(m.name);
    const hit = MEMBERS.find(x => !used.has(x) && (n === norm(x) || n.startsWith(norm(x) + " ")));
    if (hit) { map[m.id] = hit; used.add(hit); }
  }
  return map;
}

// Solo lee la fecha de caducidad del token (campo exp); el token no se imprime nunca.
function tokenExpiry() {
  const t = ((process.env.MISTER_COOKIE || "").match(/(?:^|;\s*)token=([^;]+)/) || [])[1];
  if (!t) return null;
  try {
    const p = JSON.parse(Buffer.from(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return typeof p.exp === "number" ? p.exp * 1000 : null;
  } catch { return null; }
}

// Fichas para Mister-Juego (Cantal League): los jugadores del mercado y de las plantillas de TODAS las ligas,
// más los que alguien ha abierto (fichasPedidas). Se rehace cada ficha que tenga más de 12 h. Solo lectura en Mister.
async function fichasJuego(db, gwNum, pool) {
  const ids = new Set();
  const ligas = (await db.collection("ligas").get()).docs;
  for (const l of ligas) {
    const m = await db.doc(`ligas/${l.id}/juego/mercado`).get();
    (m.exists ? m.data().items || [] : []).forEach(i => ids.add(String(i.id)));
    (await db.collection(`ligas/${l.id}/juegoFichajes`).get()).docs.forEach(d => ids.add(d.id));
  }
  const pedidas = (await db.collection("fichasPedidas").limit(80).get()).docs;
  const pedidasIds = new Set(pedidas.map(d => d.id));
  const nombre = Object.fromEntries((pool || []).map(p => [String(p.id), String(p.name || "").trim()]));
  const now = Date.now();
  // Primero las pedidas y las que no existen; luego las más viejas.
  const lista = [];
  for (const id of new Set([...pedidasIds, ...ids])) {
    const d = await db.doc("fichas/m" + id).get();
    const edad = d.exists ? now - (+d.data().sync || 0) : Infinity;
    if (pedidasIds.has(id) || edad > 12 * 36e5) lista.push([id, pedidasIds.has(id) ? Infinity : edad]);
  }
  lista.sort((a, b) => b[1] - a[1]);
  let n = 0;
  for (const [id] of lista.slice(0, 150)) {
    const c = await playerInfo(id, gwNum).catch(() => null);
    if (c?.ficha) { await db.doc("fichas/m" + id).set({ nombre: nombre[id] || "", ...c.ficha, sync: Date.now() }); n++; }
    await sleep(250);
  }
  for (const d of pedidas) await d.ref.delete();
  console.log(`Fichas del juego: ${n} de ${lista.length} pendientes (${ids.size} jugadores en ligas, ${pedidas.length} pedidas)`);
}

async function main() {
  const db = initDb();
  const estado = db.doc("mister/estado");
  try {
    if (!hasCookie()) throw new Error("Falta el secreto MISTER_COOKIE");
    const exp = tokenExpiry();
    console.log("La sesión de Mister caduca:", exp ? new Date(exp).toISOString() : "no se sabe (el token no trae fecha)");
    if (COMMUNITY) await getHtml(`/action/change?id_community=${encodeURIComponent(COMMUNITY)}`).catch(() => {});
    const stHtml = await getHtml("/standings");
    const managers = parseStandings(stHtml);
    // El nombre de la propia cuenta a veces no viene en su fila: se toma de _FG_user.
    const me = stHtml.match(/_FG_user\s*=\s*\{[\s\S]{0,3000}?["']?id["']?\s*:\s*["']?(\d+)[\s\S]{0,3000}?["']?name["']?\s*:\s*["']([^"']+)["']/);
    for (const m of managers) if (/^Manager \d+$/.test(m.name) && me && me[1] === m.id) m.name = me[2];
    if (!managers.length) throw new Error("SESION: no se ha podido leer la clasificación (¿sesión caducada o liga distinta?)");
    console.log(`Clasificación: ${managers.length} mánagers`);

    const mapaSnap = await db.doc("mister/mapa").get();
    const savedMap = mapaSnap.exists ? (mapaSnap.data().mapa || {}) : {};
    const map = autoMap(managers, savedMap);
    if (JSON.stringify(map) !== JSON.stringify(savedMap)) await db.doc("mister/mapa").set({ mapa: map }, { merge: true });

    const pool = await playerPool();
    if (process.env.DIAG && pool[0]) console.log("DIAG pool campos:", JSON.stringify(Object.fromEntries(Object.entries(pool[0]).filter(([k, v]) => typeof v !== "object"))).slice(0, 900));
    console.log(`Jugadores en la competición: ${pool.length}`);
    // Todos los jugadores de LaLiga, compactos, para el juego propio (Mister-Juego).
    const compact = pool.filter(p => p && p.id).map(p => ({
      id: String(p.id), n: String(p.name || "").trim(), eq: Number(p.id_team ?? p.team_id ?? p.idTeam ?? p.team?.id) || 0, pos: Number(p.position) || 0,
      f: /^https:\/\//.test(String(p.photoUrl || p.photo_url || p.photo || "")) ? String(p.photoUrl || p.photo_url || p.photo) : null,
      esc: /^https:\/\//.test(String(p.teamLogoUrl || "")) ? String(p.teamLogoUrl) : null,
      r: Array.isArray(p.streak) ? p.streak.slice(-5).map(x => (x === "-" || x === null || x === "" || isNaN(+x)) ? null : +x) : [],
      les: estadoMedico(p),
      v: Math.round(+p.value || 0), vp: Math.round(+p.prev_value || 0), pts: Number(p.points) || 0, avg: Number(p.avg) || 0
    }));
    if (compact.length > 100) await db.doc("pool/actual").set({ jugadores: compact, fecha: Date.now(), fuente: "mister" })
      .catch(e => console.warn("Pool no guardado:", e.message));

    const gwSnap = await db.doc("jornada/actual").get();
    const gwNum = gwSnap.exists ? gwSnap.data().numero ?? null : null;
    const now = Date.now();
    await estado.set({ ok: true, fecha: now, ultimaOk: now, error: null, caduca: tokenExpiry() });
    await fichasJuego(db, gwNum, pool).catch(e => console.warn("Fichas del juego:", e.message));
    await syncLeagueTable(db).catch(e => console.warn("Tabla de LaLiga no disponible:", e.message));
    await syncPremios(db).catch(e => console.warn("Premios no disponibles:", e.message));
    console.log("Hecho");
  } catch (e) {
    console.error("ERROR:", e.message);
    await estado.set({ ok: false, fecha: Date.now(), error: String(e.message).slice(0, 300) }, { merge: true });
    // Sin Mister, los valores del juego se toman de FutbolFantasy para que no se congelen.
    await respaldoValores(db).catch(err => console.warn("Respaldo de valores no disponible:", err.message));
    process.exitCode = 1;
  }
}

// Respaldo: si no se puede leer Mister, los valores de pool/actual siguen moviéndose con FutbolFantasy.
// Sus cifras de Mister no son idénticas a las de la API (difieren un poco), así que no se copian: a cada valor
// se le aplica la subida o bajada del día que marca FutbolFantasy (hoy / ayer). Una vez al día, tras su
// actualización de madrugada. Cuando vuelve Mister, sus valores sustituyen a estos.
async function respaldoValores(db) {
  const ref = db.doc("pool/actual");
  const pool = (await ref.get()).data();
  if (!pool?.jugadores?.length) return;
  const dia = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  const hora = +new Date().toLocaleString("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hour12: false });
  if (pool.respaldoDia === dia || hora < 7) { console.log("Respaldo de valores: ya aplicado hoy o aún no ha actualizado FutbolFantasy"); return; }
  const ff = await fetchValoresFF();
  if (ff.length < 200) throw new Error(`solo ${ff.length} jugadores en FutbolFantasy`);
  const equipos = (await db.doc("jornada/laliga").get()).data()?.equipos || {};
  const parejas = emparejarValores(pool.jugadores, ff, eq => equipos[eq]?.nombre || "");
  let cambios = 0;
  const jugadores = pool.jugadores.map(p => {
    const f = parejas.get(p.id);
    if (!f || !f.valorAnt || f.valor === f.valorAnt) return { ...p, vp: p.v };
    cambios++;
    return { ...p, vp: p.v, v: Math.max(100000, Math.round((p.v * f.valor) / f.valorAnt / 1000) * 1000) };
  });
  console.log(`Respaldo de valores (FutbolFantasy): ${ff.length} leídos, ${parejas.size} de ${pool.jugadores.length} emparejados, ${cambios} con subida o bajada`);
  await ref.set({ jugadores, fecha: Date.now(), fuente: "futbolfantasy", respaldoDia: dia });
}

main();
