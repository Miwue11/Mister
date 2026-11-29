// Tira con los puntos de los 5 en la jornada, de más a menos, y el premio de Mister si ya se ha pagado.
import { displayName, formatMillions } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";

export function GameweekScores({ equipos, premios, onOpen }) {
  const { me } = useLiga();
  const rows = Object.entries(equipos || {}).map(([m, e]) => ({ m, pts: e.puntos, ideal: e.enIdeal || 0 }));
  for (const [m, p] of Object.entries(premios || {})) if (!rows.some(r => r.m === m)) rows.push({ m, pts: p.pts, ideal: 0 });
  rows.sort((a, b) => (premios?.[a.m]?.puesto ?? 99) - (premios?.[b.m]?.puesto ?? 99) || b.pts - a.pts);
  if (!rows.length) return null;
  return (
    <div className="gw-scores">
      {rows.map((r, i) => (
        <button key={r.m} className={`gw-score${r.m === me ? " me" : ""}${premios?.[r.m] ? " prized" : ""}`} onClick={onOpen}>
          <span className="gw-rank">{premios?.[r.m]?.puesto ?? i + 1}</span>
          <span className="gw-name">{displayName(r.m)}{r.ideal ? <span className="star" title={`${r.ideal} en el once ideal`}>★{r.ideal}</span> : null}</span>
          <b>{premios?.[r.m]?.pts ?? r.pts}</b>
          {premios?.[r.m] && <span className="gw-prize">+{formatMillions(premios[r.m].pago)}</span>}
        </button>
      ))}
    </div>
  );
}
