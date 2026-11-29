// Eventos del partido de un jugador (gol, asistencia, tarjetas, cambios…).
const LABELS = {
  goal: ["Gol", "ev-goal"], assist: ["Asist.", "ev-assist"], penalty: ["Penalti", "ev-goal"], own_goal: ["P. propia", "ev-bad"],
  penalty_saved: ["Para pen.", "ev-assist"], penalty_failed: ["Falla pen.", "ev-bad"],
  yellow: ["Amarilla", "ev-yellow"], second_yellow: ["2ª amarilla", "ev-red"], red: ["Roja", "ev-red"],
  sub_in: ["Entra", "ev-sub"], sub_out: ["Sale", "ev-sub"]
};

export function EventChips({ events }) {
  if (!events?.length) return null;
  return (
    <span className="evs">
      {events.filter(e => LABELS[e.c]).map((e, i) => (
        <span key={i} className={`ev ${LABELS[e.c][1]}`}>{LABELS[e.c][0]}{e.m != null ? ` ${e.m}'` : ""}</span>
      ))}
    </span>
  );
}
