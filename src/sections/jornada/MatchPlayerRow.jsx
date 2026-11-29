import { EventChips } from "../../components/EventChips.jsx";
import { PointsBadge } from "../../components/PointsBadge.jsx";
import { POSITIONS } from "../../config/constants.js";
import { displayName } from "../../lib/format.js";
import { shownPoints } from "../../lib/points.js";
import { useSheet } from "../../state/SheetProvider.jsx";

export function MatchPlayerRow({ player }) {
  const { open } = useSheet();
  return (
    <div className={`mp clickable${player.dueno ? " mine" : ""}`} onClick={() => open(player)}>
      <span className={`pos pos${player.pos} pos-sm`}>{POSITIONS[player.pos] || "?"}</span>
      <div className="mp-n">
        <div className="mp-name">{player.nombre}</div>
        <div className="mp-sub">
          {player.dueno && <span className="tag own">{displayName(player.dueno)}</span>}
          <EventChips events={player.eventos} />
        </div>
      </div>
      <PointsBadge pts={shownPoints(player)} live={player.vivo} />
    </div>
  );
}
