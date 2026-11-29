// Evolución del valor de mercado (últimos meses), línea con área como en Mister.
import { formatMillions } from "../../lib/format.js";

const W = 320, H = 110, PAD = 6;

export function ValueChart({ values }) {
  const pts = (values || []).filter(v => v.v != null);
  if (pts.length < 2) return null;
  const vs = pts.map(p => p.v);
  const min = Math.min(...vs), max = Math.max(...vs);
  const span = max - min || 1;
  const x = i => PAD + (i / (pts.length - 1)) * (W - 2 * PAD);
  const y = v => H - PAD - ((v - min) / span) * (H - 2 * PAD);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const up = vs[vs.length - 1] >= vs[0];
  return (
    <div className="ps-chart">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={up ? "up" : "dn"}>
        <path d={`${line} L${x(pts.length - 1)},${H} L${x(0)},${H} Z`} className="area" />
        <path d={line} className="line" />
      </svg>
      <div className="ps-chart-l">
        <span>{pts[0].f}</span>
        <span>máx {formatMillions(max)} · mín {formatMillions(min)}</span>
        <span>{pts[pts.length - 1].f}</span>
      </div>
    </div>
  );
}
