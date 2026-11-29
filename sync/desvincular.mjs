// Herramienta de admin: desvincula a un miembro de todos los móviles (app y avisos)
// para que vuelva a pulsar «Soy yo» y active los avisos de nuevo. No toca jugadores ni operaciones.
import { initDb } from "./lib/firebase.mjs";

const MEMBERS = ["Miguel", "Agustin", "Jaime", "Carlos", "David"];
const who = (process.env.MIEMBRO || "").trim();
if (!MEMBERS.includes(who)) { console.error(`Miembro no válido: «${who}». Usa uno de: ${MEMBERS.join(", ")}`); process.exit(1); }

const db = initDb();
const m = await db.doc("miembros/" + who).get();
console.log(`Antes: ${who} ${m.exists && m.data().uid ? "vinculado a un móvil" : "sin vincular"}`);
await db.doc("miembros/" + who).set({ uid: null, desde: Date.now() });
const a = await db.doc("avisos/" + who).get();
const n = a.exists ? (a.data().tokens || []).length : 0;
if (a.exists) await db.doc("avisos/" + who).set({ tokens: [], actualizado: Date.now() }, { merge: true });
console.log(`Hecho: ${who} desvinculado de la app y ${n} móvil(es) quitado(s) de los avisos.`);
