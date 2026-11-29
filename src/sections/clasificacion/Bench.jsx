import { PointsBadge } from "../../components/PointsBadge.jsx";
import { POSITIONS } from "../../config/constants.js";
import { useSheet } from "../../state/SheetProvider.jsx";
import { shownPoints } from "../../lib/points.js";

export function Bench({ bench }) {
  const { open } = useSheet();
  if (!bench?.length) return null;
  return (
    <div className="bench">
      <div className="sub">Banquillo (no puntúa)</div>
      {bench.map(p => (
        <div className="mp clickable" key={p.id} onClick={() => open(p)}>
          <span className={`pos pos${p.pos} pos-sm`}>{POSITIONS[p.pos] || "?"}</span>
          <div className="mp-n"><div className="mp-name">{p.nombre}</div></div>
          <PointsBadge pts={shownPoints(p)} live={p.vivo} />
        </div>
      ))}
    </div>
  );
}
