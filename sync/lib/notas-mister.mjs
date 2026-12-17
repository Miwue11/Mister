// Escribe en Firestore (fuentes/j{n}) los puntos por fuente de las jornadas recientes que leen las 4 ligas de prueba de Mister.
import { leerFuentes } from "./fuentes.mjs";

// Puntos por fuente (AS, Marca, MD, SofaScore) de las 2 jornadas más recientes, desde las 4 ligas de prueba de Mister, en
// fuentes/j{n}. Se relee como mucho cada 20 min y se da por completa cuando todos los partidos están puntuados por las
// cuatro fuentes desde hace 3 h (los cronistas corrigen a veces). Va la última del sync: deja la liga principal activa.
const FUENTES_CADA = 20 * 6e4, FUENTES_ESPERA = 3 * 36e5;
export async function syncFuentes(db, gameweeks, current) {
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
