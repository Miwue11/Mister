// Prueba de solo lectura del respaldo de valores: lee FutbolFantasy, empareja con pool/actual y cuenta
// cuántos casan y cuánto difieren los valores (no escribe nada).
import { initDb } from "./lib/firebase.mjs";
import { emparejarValores, fetchValoresFF } from "./lib/ff-valores.mjs";
const db = initDb();
const pool = (await db.doc("pool/actual").get()).data()?.jugadores || [];
const equipos = (await db.doc("jornada/laliga").get()).data()?.equipos || {};
const ff = await fetchValoresFF();
const parejas = emparejarValores(pool, ff, eq => equipos[eq]?.nombre || "");
const conValor = pool.filter(p => p.v > 0);
let iguales = 0, cerca = 0, lejos = [], conAnt = 0; const hist = [0, 0, 0];
for (const [id, f] of parejas) {
  const p = pool.find(x => x.id === id);
  const d = Math.abs(f.valor - p.v) / Math.max(p.v, 1);
  if (f.valorAnt === p.v) conAnt++;
  f.historia.forEach((v, i) => { if (v === p.v) hist[i]++; });
  if (d === 0) iguales++; else if (d < 0.03) cerca++; else lejos.push(`${p.n}: Mister ${p.v} · FF ${f.valor}`);
}
console.log(`FutbolFantasy: ${ff.length} jugadores · pool: ${pool.length} (${conValor.length} con valor)`);
console.log(`Emparejados: ${parejas.size} · valor idéntico: ${iguales} · <3 %: ${cerca} · más diferencia: ${lejos.length}`);
console.log(`El valor de Mister coincide con el «anterior» de FutbolFantasy en ${conAnt} (FutbolFantasy va un día por delante)`);
console.log(`Coincide con hace 2 / 3 / 7 días: ${hist.join(" / ")}`);
console.log(`Mister guardado: ${new Date((await db.doc("pool/actual").get()).data()?.fecha).toISOString()}`);
console.log("Ejemplos con diferencia:", lejos.slice(0, 8).join(" | "));
const caros = conValor.filter(p => p.v >= 5e6 && !parejas.has(p.id)).map(p => `${p.n} (${p.eq})`);
console.log(`Sin emparejar con valor ≥5 M: ${caros.length}:`, caros.slice(0, 20).join(", "));
process.exit(0);
