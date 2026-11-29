// Avisos al móvil (Firebase Cloud Messaging). Cada móvil guarda su token en avisos/{miembro}.
import { getMessaging } from "firebase-admin/messaging";
import { FieldValue } from "firebase-admin/firestore";

const MEMBERS = ["Miguel", "Agustin", "Jaime", "Carlos", "David"];
export const ADMINS = ["Agustin", "David"];
export const ALL = MEMBERS;

// Envía el mismo aviso a varios miembros. Nunca rompe la lectura de Mister si falla.
export async function notify(db, members, { title, body, tag, tab }) {
  const targets = [...new Set(members)].filter(m => MEMBERS.includes(m));
  for (const m of targets) {
    try {
      const ref = db.doc("avisos/" + m);
      const snap = await ref.get();
      const tokens = snap.exists ? (snap.data().tokens || []) : [];
      if (!tokens.length) continue;
      const res = await getMessaging().sendEachForMulticast({
        tokens,
        data: { title, body, tag: tag || "", tab: tab || "" },
        webpush: { headers: { Urgency: "high", TTL: "86400" } }
      });
      const dead = res.responses
        .map((r, i) => (!r.success && /registration-token-not-registered|invalid-registration-token|invalid-argument/.test(r.error?.code || "") ? tokens[i] : null))
        .filter(Boolean);
      if (dead.length) await ref.update({ tokens: FieldValue.arrayRemove(...dead) });
      console.log(`Aviso a ${m}: ${res.successCount}/${tokens.length} móviles`);
    } catch (e) {
      console.warn(`Aviso a ${m} falló: ${e.message}`);
    }
  }
}

const fmtM = n => (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " M";
const OP_TEXT = op => op.tipo === "clausulazo"
  ? `clausulazo virtual a ${op.jugador} (${op.vendedor})`
  : `subida de cláusula de ${op.jugador}`;

// Operaciones de la app: nueva pendiente → admins que pueden validarla; resuelta → quien la pidió.
export async function notifyOperations(db) {
  const st = db.doc("avisos/_estado");
  const stSnap = await st.get();
  const first = !stSnap.exists || !stSnap.data().iniciado;
  const since = Date.now() - 14 * 864e5;
  const ops = (await db.collection("operaciones").where("creado", ">", since).get()).docs;
  for (const d of ops) {
    const op = d.data();
    if (op.avisado === op.estado) continue;
    if (!first) {
      if (op.estado === "pendiente") {
        const validators = ADMINS.filter(a => a !== op.solicitante);
        await notify(db, validators, { title: "Operación por validar", body: `${op.solicitante} pide ${OP_TEXT(op)}`, tag: "op-" + d.id, tab: "pendientes" });
      } else if (op.estado === "validada" || op.estado === "rechazada") {
        const coste = op.tipo === "subida" && op.coste ? ` · descuenta ${fmtM(op.coste)} en Mister` : "";
        await notify(db, [op.solicitante], { title: op.estado === "validada" ? "Operación validada" : "Operación rechazada", body: `${op.validador || "Un admin"} ha ${op.estado === "validada" ? "validado" : "rechazado"} tu ${OP_TEXT(op)}${op.estado === "validada" ? coste : ""}`, tag: "op-" + d.id, tab: "historial" });
        if (op.estado === "validada" && op.tipo === "clausulazo" && op.vendedor)
          await notify(db, [op.vendedor], { title: "¡Clausulazo virtual!", body: `${op.solicitante} se lleva a ${op.jugador}`, tag: "op-v-" + d.id, tab: "historial" });
      }
    }
    await d.ref.update({ avisado: op.estado });
  }
  if (first) await st.set({ iniciado: Date.now() }, { merge: true });
}

// Recordatorio: la jornada empieza en menos de 3 horas.
export async function notifyGameweekStart(db, { numero, start }) {
  if (!numero || !start) return;
  const left = start - Date.now();
  if (!(left > 0 && left < 3 * 36e5)) return;
  const st = db.doc("avisos/_estado");
  const snap = await st.get();
  if (snap.exists && snap.data().inicioAvisado === numero) return;
  await st.set({ inicioAvisado: numero }, { merge: true });
  const h = new Date(start).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  await notify(db, ALL, { title: `Jornada ${numero}`, body: `Empieza a las ${h}. Revisa tu alineación en Mister.`, tag: "inicio-" + numero, tab: "jornada" });
}

// Fin de jornada: premios que ha pagado Mister.
export async function notifyPrizes(db, numero, premios) {
  const rows = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto);
  if (!rows.length) return;
  const [win, w] = rows[0];
  for (const [m, p] of rows) {
    const mine = m === win ? `¡Has ganado la jornada con ${p.pts} pts!` : `Ganó ${win} (${w.pts} pts). Tú: ${p.puesto}º con ${p.pts} pts.`;
    const base = [7e6, 6.5e6, 6e6, 5.5e6, 5e6][p.puesto - 1] ?? 5e6;
    const stars = Math.max(0, Math.round((p.pago - base) / 1e6));
    const extra = stars ? ` (${fmtM(base)} por puesto + ${stars} M por el once ideal)` : "";
    await notify(db, [m], { title: `Premios jornada ${numero}`, body: `${mine} Mister te paga ${fmtM(p.pago)}${extra}.`, tag: "premios-" + numero, tab: "jornada" });
  }
}
