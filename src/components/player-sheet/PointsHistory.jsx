// Puntos del jugador jornada a jornada (barras de color por nivel, como en Mister).
import { pointsTier } from "../../lib/points.js";

export function PointsHistory({ jornadas }) {
  const rows = (jornadas || []).filter(j => j.n != null);
  if (!rows.length) return null;
  const max = Math.max(4, ...rows.map(j => j.pts || 0));
  return (
    <div className="ps-pts">
      {rows.map(j => (
        <div key={j.n} className="ps-pt" title={`J${j.n}: ${j.pts ?? "sin jugar"}`}>
          <span className="ps-pt-v">{j.pts ?? (j.jugo ? "–" : "·")}</span>
          <i className={`pb-${pointsTier(j.pts)}`} style={{ height: `${Math.max(3, (Math.max(0, j.pts || 0) / max) * 54)}px` }} />
          <span className="ps-pt-n">{j.n}</span>
        </div>
      ))}
    </div>
  );
}
