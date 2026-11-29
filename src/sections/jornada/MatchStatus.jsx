import { isLive, isPlayed } from "../../lib/points.js";

// Marcador si ya empezó; hora si no.
export function MatchScore({ match }) {
  const started = isPlayed(match.estado) || isLive(match.estado);
  if (!started) return <div className="ms-time">{match.texto}</div>;
  return <div className={`ms-score${isLive(match.estado) ? " live" : ""}`}>{match.golesLocal ?? "–"} - {match.golesVisitante ?? "–"}</div>;
}

export function MatchLabel({ match }) {
  if (isLive(match.estado)) return <span className="ms-chip live">En juego · {match.texto}</span>;
  if (isPlayed(match.estado)) return <span className="ms-chip">Final</span>;
  return <span className="ms-chip soon">{match.texto}</span>;
}
