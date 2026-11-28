// Peticiones de subida y clausulazo, y su validación por los admins.
import { addDoc, collection, doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { BASE_MULT } from "../config/constants.js";
import { clauseBase, validatorsFor, virtualBlockReason, virtualFrom } from "../lib/clauses.js";
import { UserError } from "../lib/errors.js";

const opRef = id => doc(db, "operaciones", id);
const playerRef = id => doc(db, "jugadores", id);

function assertNoPending(pending, playerId) {
  if (pending.some(o => o.jugadorId === playerId)) throw new UserError("Ese jugador ya tiene una operación pendiente");
}

export async function requestSubida({ player, me, calc, steps, pending }) {
  const blocked = virtualBlockReason(player);
  if (blocked) throw new UserError(blocked);
  assertNoPending(pending, player.id);
  await addDoc(collection(db, "operaciones"), {
    tipo: "subida", jugadorId: player.id, jugador: player.nombre, solicitante: me,
    pasos: steps, multDesde: calc.multFrom, multHasta: calc.multTo, sueloVirtual: calc.sueloVirtual ?? null,
    desde: calc.from, hasta: calc.to, coste: calc.cost, valor: +player.valor || 0, estado: "pendiente", creado: Date.now()
  });
}

export async function requestClausulazo({ player, me, calc, pending }) {
  assertNoPending(pending, player.id);
  await addDoc(collection(db, "operaciones"), {
    tipo: "clausulazo", jugadorId: player.id, jugador: player.nombre, solicitante: me, vendedor: player.dueno,
    real: calc.real, virtual: calc.total, diferencia: calc.difference, estado: "pendiente", creado: Date.now()
  });
}

// La virtual se guarda como multiplicador sobre el suelo de Mister, así sigue al precio igual que la real.
async function applySubida(op, player) {
  if (player.dueno !== op.solicitante) throw new UserError("El jugador ha cambiado de dueño: recházala");
  const blocked = virtualBlockReason(player);
  if (blocked) throw new UserError(blocked + " Recházala.");
  if (op.multDesde != null && Math.abs(clauseBase(player).mult - op.multDesde) > 1e-6)
    throw new UserError("La cláusula ha cambiado desde la petición (en Mister o por otra subida): recházala y que la pidan otra vez");
  const sueloVirtual = op.sueloVirtual || null;
  await updateDoc(playerRef(op.jugadorId), {
    virtualMult: op.multHasta, sueloVirtual, virtual: virtualFrom(player.suelo, sueloVirtual, op.multHasta), act: Date.now()
  });
}

// El comprador paga la cláusula virtual completa. En Mister, quien clausula se queda el jugador con suelo = lo pagado,
// así que la app le da una virtual de max(valor, lo pagado) × 1,5, como haría Mister.
// La sincronización con Mister puede haber movido ya el jugador al comprador.
async function applyClausulazo(op, player, newReal) {
  const alreadyMoved = player.dueno === op.solicitante;
  if (player.dueno !== op.vendedor && !alreadyMoved)
    throw new UserError("El jugador ya no es del vendedor: recházala");
  const real = newReal || (alreadyMoved ? +player.real : op.real);
  const withVirtual = +op.diferencia > 0;
  const suelo = alreadyMoved ? +player.suelo || +player.valor || 0 : +player.valor || 0;
  await updateDoc(playerRef(op.jugadorId), {
    dueno: op.solicitante, real,
    virtual: withVirtual ? virtualFrom(suelo, op.virtual, BASE_MULT) : 0,
    virtualMult: withVirtual ? BASE_MULT : null,
    sueloVirtual: withVirtual ? +op.virtual : null,
    traspasoVirtual: alreadyMoved ? null : { comprador: op.solicitante, vendedor: op.vendedor, fecha: Date.now() },
    act: Date.now()
  });
}

export async function validateOperation(op, me, newReal = 0) {
  if (!validatorsFor(op).includes(me)) throw new UserError("No puedes validar esta operación");
  const snap = await getDoc(playerRef(op.jugadorId));
  if (!snap.exists()) throw new UserError("El jugador ya no está registrado: recházala");
  const player = { id: snap.id, ...snap.data() };
  if (op.tipo === "subida") await applySubida(op, player);
  else await applyClausulazo(op, player, newReal);
  await updateDoc(opRef(op.id), { estado: "validada", validador: me, resuelto: Date.now() });
}

export async function rejectOperation(op, me) {
  if (!validatorsFor(op).includes(me)) throw new UserError("No puedes rechazar esta operación");
  await updateDoc(opRef(op.id), { estado: "rechazada", validador: me, resuelto: Date.now() });
}

export async function cancelOperation(op, me) {
  if (op.solicitante !== me) throw new UserError("Solo puede cancelarla quien la pidió");
  await updateDoc(opRef(op.id), { estado: "cancelada", resuelto: Date.now() });
}
