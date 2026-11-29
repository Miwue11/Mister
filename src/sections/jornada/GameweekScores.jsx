// Tira con los puntos de los 5 en la jornada, de más a menos.
import { displayName } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";

export function GameweekScores({ onOpen }) {
  const { equipos, me } = useLiga();
  const rows = Object.entries(equipos?.equipos || {}).map(([m, e]) => ({ m, pts: e.puntos })).sort((a, b) => b.pts - a.pts);
  if (!rows.length) return null;
  return (
    <div className="gw-scores">
      {rows.map((r, i) => (
        <button key={r.m} className={`gw-score${r.m === me ? " me" : ""}`} onClick={onOpen}>
          <span className="gw-rank">{i + 1}</span>
          <span className="gw-name">{displayName(r.m)}</span>
          <b>{r.pts}</b>
        </button>
      ))}
    </div>
  );
}
