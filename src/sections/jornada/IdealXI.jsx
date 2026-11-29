// Once ideal de la jornada según Mister, con los jugadores de la liga marcados.
import { Pitch } from "../clasificacion/Pitch.jsx";
import { displayName, formatMillions } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";

export function IdealXI({ ideal }) {
  const { players } = useLiga();
  if (!ideal?.jugadores?.length) return null;
  // Dueño: el que lo alineó esa jornada o, si no, quien lo tiene ahora en la plantilla.
  const ownerNow = id => players.find(p => String(p.misterId) === id)?.dueno || null;
  const lineup = ideal.jugadores.map(p => ({ ...p, dueno: p.dueno || ownerNow(p.id), jugado: true, showOwner: true }));
  const counts = {};
  for (const p of lineup) if (p.dueno) counts[p.dueno] = (counts[p.dueno] || 0) + 1;
  const owners = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return (
    <details className="card ideal">
      <summary>
        <span className="ideal-t">★ Once ideal</span>
        <span className="sub">{ideal.puntos} pts{ideal.valor ? ` · ${formatMillions(ideal.valor)}` : ""}</span>
      </summary>
      <div className="sub" style={{ margin: "6px 0 8px" }}>
        {owners.length ? <>De la liga: {owners.map(([m, n]) => `${displayName(m)} ${n}`).join(" · ")}</> : "Ningún jugador de la liga esta vez."}
      </div>
      <Pitch lineup={lineup} formation={ideal.formacion} />
    </details>
  );
}
