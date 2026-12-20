// Lee la liga de Mister (solo lectura) y copia jugadores, dueños y cláusulas a Firebase.
// Usa los endpoints internos de la web de Mister con la sesión de una cuenta de la liga.
// Nunca escribe nada en Mister.
import { ajax, getHtml, hasCookie, sleep } from "./lib/mister-client.mjs";
import { initDb } from "./lib/firebase.mjs";
import { syncLeagueTable, syncPremios } from "./jornada.mjs";
import { playerInfo } from "./lib/player-info.mjs";
import { notify } from "./lib/avisos.mjs";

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

// Virtual = max(suelo de Mister, suelo virtual) × multiplicador virtual (misma regla que src/lib/clauses.js).
const virtualFrom = (suelo, sueloVirtual, mult) => Math.round(Math.max(+suelo || 0, +sueloVirtual || 0) * mult);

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
async function fichasJuego(db, hechas, gwNum, pool) {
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
    if (hechas.has("m" + id)) continue;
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
    const ucm = stHtml.match(/_FG_user\s*=\s*\{[\s\S]{0,20000}?["']?id_uc["']?\s*:\s*["']?(\d+)/);
    const meId = ucm ? ucm[1] : (me ? me[1] : null);
    let saldo = null;
    try {
      const b = await ajax("/ajax/balance");
      const d = b && b.data;
      if (d && d.current != null) saldo = { id: meId, actual: Math.round(+d.current), futuro: d.future != null ? Math.round(+d.future) : null, fecha: Date.now() };
    } catch (e) { console.warn("Saldo no disponible:", e.message); }
    console.log("Saldo de la cuenta conectada:", saldo ? "leído" : "no disponible");
    console.log("Mánagers:", managers.map(m => m.name).join(", "));
    if (!managers.length) throw new Error("SESION: no se ha podido leer la clasificación (¿sesión caducada o liga distinta?)");
    console.log(`Clasificación: ${managers.length} mánagers`);

    const mapaSnap = await db.doc("mister/mapa").get();
    const savedMap = mapaSnap.exists ? (mapaSnap.data().mapa || {}) : {};
    const map = autoMap(managers, savedMap);
    if (JSON.stringify(map) !== JSON.stringify(savedMap)) await db.doc("mister/mapa").set({ mapa: map }, { merge: true });

    if (process.env.DIAG) {
      const u = stHtml.match(/_FG_user\s*=\s*\{[\s\S]{0,20000}?\};/);
      const keys = u ? [...u[0].matchAll(/["']?([a-zA-Z_]+)["']?\s*:/g)].map(m => m[1]).slice(0, 80) : [];
      console.log("DIAG _FG_user claves:", keys.join(","));
      for (const k of ["id", "id_uc", "id_user", "uc"]) { const m = u && u[0].match(new RegExp('["\']?' + k + '["\']?\\s*:\\s*["\']?(\\d+)')); console.log("DIAG", k, "=", m ? m[1] : "-"); }
      console.log("DIAG ids clasificación:", managers.map(m => m.id + ":" + m.name).join(" | "));
      const team = await getHtml("/team");
      console.log("DIAG imgs /team:", [...new Set([...team.matchAll(/<img[^>]+src=["']([^"']+)["']/g)].map(m => m[1].replace(/\d{3,}/g, "{n}")))].slice(0, 12).join(" | "));
    }
    const ids = new Set(managers.map(m => m.id));
    const pool = await playerPool();
    if (process.env.DIAG && pool[0]) console.log("DIAG pool campos:", JSON.stringify(Object.fromEntries(Object.entries(pool[0]).filter(([k, v]) => typeof v !== "object"))).slice(0, 900));
    const owned = pool.filter(p => p && p.id && ids.has(String(p.id_uc || "")));
    console.log(`Jugadores en la competición: ${pool.length}, con dueño en la liga: ${owned.length}`);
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

    if (process.env.DIAG) {
      const u = stHtml.match(/_FG_user\s*=\s*\{[\s\S]{0,30000}?\};/);
      const keys = ["type","mode","clauses","clauses_block","clauses_signs","clauses_gameweek","clauses_daily","max_inbound_clauses","clauses_max","clauses_min","clause_increase","clauses_increase","clause_limit","max_debt","show_balances","loans","loans_floor","market_speed","market_stay","transfer_wait","direct_transfer","sale_limit","custom_rules"];
      for (const k of keys) { const m = u && u[0].match(new RegExp('["\']?' + k + '["\']?\\s*:\\s*([^,}\\n]{1,120})')); if (m) console.log("DIAG regla", k, "=", m[1].trim()); }
      const ck = u ? [...new Set([...u[0].matchAll(/["']?([a-zA-Z_]*claus[a-zA-Z_]*)["']?\s*:/gi)].map(m => m[1]))] : [];
      console.log("DIAG claves con 'claus':", ck.join(","));
      for (const name of ["Félix Correia", "Álvaro Valles", "Angeliño", "Kylian Mbappé", "Valentin Rosier", "Diego Rico", "Lucas Torró"]) {
        const pl = pool.find(x => x.name === name);
        if (!pl) continue;
        const raw = await ajax("/ajax/player-community-info", { id_player: pl.id });
        const d = raw && typeof raw.data === "object" ? raw.data : raw;
        const c = d?.clause || {}; const safe = `valor ${d?.value} · suelo ${c.floor} · mult ${c.multiplier} · default ${c.default} · cláusula ${c.value} · % ${c.percentage} · tier ${c.tier} · transfer ${JSON.stringify(d?.transfer || null).slice(0, 200)}`;
        console.log("DIAG ficha", name, safe);
      }
    }
    if (process.env.DIAG) for (const p of owned) console.log(`DIAG ratio ${p.name}: valor ${p.value} · cláusula ${p.clause} · x${(p.clause / p.value).toFixed(4)} · prev ${p.prev_value}`);
    const gwSnap = await db.doc("jornada/actual").get();
    const gwNum = gwSnap.exists ? gwSnap.data().numero ?? null : null;
    const found = [], fichas = [];
    for (const p of owned) {
      const c = await playerInfo(p.id, gwNum).catch(e => {
        console.warn(`cláusula ${p.id}: ${e.message}`);
        return { clause: Number(p.clause) > 0 ? Math.round(+p.clause) : null, owner: String(p.id_uc), suelo: null, mult: null, saltos: null, cedido: false };
      });
      const owner = c.owner && ids.has(c.owner) ? c.owner : String(p.id_uc);
      if (c.ficha) fichas.push(["m" + p.id, { nombre: String(p.name || "").trim(), ...c.ficha, sync: Date.now() }]);
      const foto = String(p.photoUrl || p.photo_url || p.photo || "").trim();
      found.push({ id: String(p.id), nombre: String(p.name || "").trim(), owner, clause: c.clause, valor: Number(p.value) || 0,
        puntos: Number(p.points) || 0, media: Number(p.avg) || 0, blindaje: Number(p.shield) || 0, posicion: Number(p.position) || 0,
        valorPrev: Number(p.prev_value) || 0,
        escudo: /^https:\/\//.test(String(p.teamLogoUrl || "")) ? String(p.teamLogoUrl) : (p.id_team ? `https://cdn-mister.mundodeportivo.com/file/cdn-common/teams/${p.id_team}.png` : ""),
        suelo: c.suelo, mult: c.mult, saltos: c.saltos, cedido: !!c.cedido, origen: c.origen || null,
        racha: Array.isArray(p.streak) ? p.streak.slice(-5).map(x => (x === "-" || x === null || x === "" || isNaN(+x)) ? null : +x) : [],
        foto: /^https:\/\//.test(foto) ? foto : `https://cdn-mister.mundodeportivo.com/file/cdn-common/players/${p.id}.png` });
      await sleep(300);
    }

    const jSnap = await db.collection("jugadores").get();
    const existing = new Map(jSnap.docs.map(d => [d.id, d.data()]));
    const pend = (await db.collection("operaciones").where("estado", "==", "pendiente").get()).docs;
    const pendIds = new Set(pend.map(d => d.data().jugadorId));
    const now = Date.now();
    let nuevos = 0, cambios = 0, sinDueno = 0;
    const seenDocs = new Set();

    for (const f of found) {
      const dueno = map[f.owner] || null;
      if (!dueno) { sinDueno++; continue; }
      const docId = "m" + f.id;
      seenDocs.add(docId);
      const ref = db.doc("jugadores/" + docId);
      const cur = existing.get(docId);
      const base = { nombre: f.nombre, dueno, misterId: f.id, misterOwner: f.owner, valor: f.valor, foto: f.foto,
        puntos: f.puntos, media: f.media, blindaje: f.blindaje, posicion: f.posicion,
        valorPrev: f.valorPrev, escudo: f.escudo, racha: f.racha,
        suelo: f.suelo, mult: f.mult, saltos: f.saltos, cedido: f.cedido, sync: now };
      if (f.clause) base.real = f.clause;
      if (process.env.DIAG && cur && cur.dueno === dueno && (cur.real !== base.real || cur.valor !== base.valor))
        console.log(`DIAG cambio ${f.nombre}: cláusula ${cur.real} → ${base.real} · valor ${cur.valor} → ${base.valor} · virtual ${cur.virtual || 0} · último sync ${new Date(cur.sync || 0).toISOString()}`);
      if (cur) {
        // Clausulazo virtual ya validado en la app pero aún no hecho en Mister: no se deshace.
        const tv = cur.traspasoVirtual;
        if (cur.dueno !== dueno && tv && tv.vendedor === dueno && tv.comprador === cur.dueno && now - (+tv.fecha || 0) < 3 * 864e5) {
          const { dueno: _ignored, ...rest } = base;
          await ref.set(rest, { merge: true });
          continue;
        }
        if (cur.dueno !== dueno) {
          await ref.set({ ...base, virtual: 0, virtualMult: null, sueloVirtual: null, act: now }, { merge: true });
          cambios++;
          const how = f.origen === "clause" ? "te ha clausulado a" : f.origen === "loan" ? "se ha llevado cedido a" : "se ha quedado a";
          await notify(db, [cur.dueno], { title: f.origen === "clause" ? "¡Clausulazo!" : "Cambio de dueño", body: `${dueno} ${how} ${f.nombre}`, tag: "dueno-" + docId, tab: "plantillas" });
          await notify(db, [dueno], { title: "Nuevo jugador", body: `${f.nombre} ya es tuyo en Mister`, tag: "dueno-" + docId, tab: "plantillas" });
        }
        else {
          const extra = {};
          let vm = +cur.virtualMult || 0;
          // Virtual antigua sin multiplicador: se convierte con el suelo actual.
          if (!vm && +cur.virtual > 0 && f.suelo) { vm = +cur.virtual / f.suelo; extra.virtualMult = vm; }
          if (vm && f.suelo) {
            const v = virtualFrom(f.suelo, cur.sueloVirtual, vm);
            if (v !== +cur.virtual) { extra.virtual = v; console.log(`Virtual de ${f.nombre}: ${cur.virtual} → ${v} (suelo ${f.suelo} × ${vm.toFixed(3)})`); }
          }
          await ref.set({ ...base, ...extra }, { merge: true });
        }
        continue;
      }
      // ¿Ya estaba metido a mano? Se pasa su cláusula virtual al registro sincronizado.
      const manual = jSnap.docs.find(d => !d.data().misterId && d.data().dueno === dueno && norm(d.data().nombre) === norm(f.nombre));
      const virtual = manual ? (+manual.data().virtual || 0) : 0;
      await ref.set({ ...base, real: f.clause || (manual ? +manual.data().real || 0 : 0), virtual, act: now });
      if (manual) {
        for (const o of pend.filter(o => o.data().jugadorId === manual.id)) await o.ref.update({ jugadorId: docId });
        await manual.ref.delete();
      }
      nuevos++;
    }
    let quitados = 0;
    for (const [id, d] of existing) {
      if (d.misterId && !seenDocs.has(id) && !pendIds.has(id) && map[d.misterOwner]) { await db.doc("jugadores/" + id).delete(); quitados++; }
    }
    await estado.set({
      ok: true, fecha: now, ultimaOk: now, error: null, caduca: tokenExpiry(),
      managers, saldo, jugadores: found.length, sinDueno, nuevos, cambios, quitados
    });
    for (const [id, ficha] of fichas) await db.doc("fichas/" + id).set(ficha);
    console.log(`Fichas guardadas: ${fichas.length}`);
    await fichasJuego(db, new Set(fichas.map(([id]) => id)), gwNum, pool).catch(e => console.warn("Fichas del juego:", e.message));
    await syncLeagueTable(db).catch(e => console.warn("Tabla de LaLiga no disponible:", e.message));
    await syncPremios(db).catch(e => console.warn("Premios no disponibles:", e.message));
    console.log(`Hecho: ${nuevos} nuevos, ${cambios} cambios de dueño, ${quitados} quitados, ${sinDueno} de mánagers sin asignar`);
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
