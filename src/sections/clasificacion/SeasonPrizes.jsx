// Dinero que ha pagado Mister en premios de jornada a cada uno (lo que se ha podido leer del muro).
import { Card } from "../../components/Card.jsx";
import { displayName, formatMillions } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";

export function SeasonPrizes() {
  const { premios, me } = useLiga();
  const gws = Object.keys(premios || {}).map(Number).sort((a, b) => a - b);
  if (!gws.length) return null;
  const totals = {};
  for (const n of gws) for (const [m, p] of Object.entries(premios[n])) {
    const t = (totals[m] ||= { pago: 0, ganadas: 0, ideal: 0 });
    t.pago += p.pago || 0;
    if (p.puesto === 1) t.ganadas++;
  }
  const rows = Object.entries(totals).sort((a, b) => b[1].pago - a[1].pago);
  const max = Math.max(...rows.map(([, t]) => t.pago), 1);
  return (
    <Card>
      <div className="row"><h2>Premios de jornada</h2><span className="sub">J{gws[0]}–J{gws[gws.length - 1]}</span></div>
      {rows.map(([m, t]) => (
        <div key={m} className={`prize-row${m === me ? " me" : ""}`}>
          <span className="prize-n">{displayName(m)}</span>
          <span className="prize-bar"><i style={{ width: `${(t.pago / max) * 100}%` }} /></span>
          <b>{formatMillions(t.pago)}</b>
          <small>{t.ganadas ? `${t.ganadas} 🏆` : ""}</small>
        </div>
      ))}
      <div className="note">Lo que paga Mister al acabar cada jornada (por puesto y jugadores en el once ideal). Solo cuenta las jornadas que siguen en el muro de la liga; a partir de ahora se guardan todas.</div>
    </Card>
  );
}
