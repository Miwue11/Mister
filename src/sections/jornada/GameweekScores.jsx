// Tira con los puntos de los 5 en la jornada, de más a menos, con el premio de Mister
// (pagado si la jornada ya acabó; estimado si está en juego).
import { displayName, formatMillions } from "../../lib/format.js";
import { estimatePrize, idealPaid } from "../../lib/prizes.js";
import { useLiga } from "../../state/LigaProvider.jsx";
import { memberStyle } from "../../lib/members.js";

export function GameweekScores({ equipos, premios, live, onOpen }) {
  const { me } = useLiga();
  const rows = Object.entries(equipos || {}).map(([m, e]) => ({ m, pts: e.puntos, ideal: e.enIdeal || 0 }));
  for (const [m, p] of Object.entries(premios || {})) if (!rows.some(r => r.m === m)) rows.push({ m, pts: p.pts, ideal: 0 });
  rows.sort((a, b) => (premios?.[a.m]?.puesto ?? 99) - (premios?.[b.m]?.puesto ?? 99) || b.pts - a.pts);
  if (!rows.length) return null;
  return (
    <div className="gw-scores">
      {rows.map((r, i) => {
        const paid = premios?.[r.m];
        const rank = paid?.puesto ?? i + 1;
        const stars = paid ? idealPaid(paid) : r.ideal;
        const prize = paid ? `+${formatMillions(paid.pago)}` : live ? `≈ +${formatMillions(estimatePrize(rank, r.ideal))}` : null;
        return (
          <button key={r.m} className={`gw-score${r.m === me ? " me" : ""}${prize ? " prized" : ""}`} style={memberStyle(r.m)} onClick={onOpen}>
            <span className="gw-rank">{rank}</span>
            <span className="gw-name">{displayName(r.m)}</span>
            <b>{paid?.pts ?? r.pts}</b>
            {stars ? <span className="gw-stars" title={`${stars} en el once ideal (+${stars} M)`}>★{stars}</span> : null}
            {prize && <span className={`gw-prize${paid ? "" : " est"}`}>{prize}</span>}
          </button>
        );
      })}
    </div>
  );
}
