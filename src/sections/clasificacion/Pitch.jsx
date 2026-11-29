// Once sobre el campo, de delanteros (arriba) a portero (abajo), como en Mister.
import { PlayerToken } from "./PlayerToken.jsx";

const ROWS = [4, 3, 2, 1];

export function Pitch({ lineup, formation }) {
  return (
    <div className="pitch">
      {formation && <div className="pitch-f">{formation.replace(/^1-/, "")}</div>}
      {ROWS.map(pos => {
        const row = (lineup || []).filter(p => p.pos === pos);
        return row.length ? <div className="pitch-row" key={pos}>{row.map(p => <PlayerToken key={p.id} player={p} />)}</div> : null;
      })}
    </div>
  );
}
