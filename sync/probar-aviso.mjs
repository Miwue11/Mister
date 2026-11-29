// Envía un aviso de prueba a un miembro (o a todos) para comprobar que llegan al móvil.
import { initDb } from "./lib/firebase.mjs";
import { ALL, notify } from "./lib/avisos.mjs";

const db = initDb();
const who = (process.env.MIEMBRO || "").trim();
const targets = who && who !== "todos" ? [who] : ALL;
await notify(db, targets, { title: "Aviso de prueba", body: "Si ves esto, los avisos de la app de cláusulas funcionan 👍", tag: "prueba", tab: "jornada" });
