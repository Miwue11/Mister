import { isLive, isPlayed } from "../../lib/points.js";

// Hora de inicio calculada en el móvil (el texto de Mister «Hoy 14:00» se queda viejo).
function kickoff(match) {
  const ts = Number(match.ts);
  if (!ts) return { dia: "", hora: match.texto || "—" };
  const d = new Date(ts < 1e12 ? ts * 1000 : ts);
  const hoy = new Date();
  const manana = new Date(); manana.setDate(hoy.getDate() + 1);
  const mismoDia = (a, b) => a.toDateString() === b.toDateString();
  const dia = mismoDia(d, hoy) ? "Hoy" : mismoDia(d, manana) ? "Mañana"
    : d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric" });
  const hora = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return { dia, hora };
}

// Marcador si ya empezó; día y hora si no.
export function MatchScore({ match }) {
  const started = isPlayed(match.estado) || isLive(match.estado);
  if (!started) {
    const { dia, hora } = kickoff(match);
    return <div className="ms-time">{hora}{dia && <small>{dia}</small>}</div>;
  }
  return <div className={`ms-score${isLive(match.estado) ? " live" : ""}`}>{match.golesLocal ?? "–"}<i>:</i>{match.golesVisitante ?? "–"}</div>;
}

export function MatchLabel({ match }) {
  if (isLive(match.estado)) {
    // El texto de Mister es el fiable («En juego 33’», «En juego HT’»); su campo minute va por partes.
    const t = String(match.minutoTexto || match.texto || "").replace(/^en juego\s*/i, "").trim();
    const label = /^(ht|desc|med|half)/i.test(t) ? "Descanso" : t ? `En juego ${t}` : "En juego";
    return <span className="ms-chip live">{label}</span>;
  }
  if (isPlayed(match.estado)) return <span className="ms-chip">Final</span>;
  return <span className="ms-chip soon">Por jugar</span>;
}
