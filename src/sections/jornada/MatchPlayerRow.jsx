import { EventChips } from "../../components/EventChips.jsx";
import { PointsBadge } from "../../components/PointsBadge.jsx";
import { OwnerTag } from "../../components/OwnerTag.jsx";
import { memberStyle } from "../../lib/members.js";
import { shownPoints } from "../../lib/points.js";
import { useSheet } from "../../state/SheetProvider.jsx";

export function MatchPlayerRow({ player }) {
  const { open } = useSheet();
  return (
    <div className={`mp clickable${player.dueno ? " mine" : ""}`} style={memberStyle(player.dueno)} onClick={() => open(player)}>
      <div className="mp-n">
        <div className="mp-name">{player.nombre}</div>
        <div className="mp-sub">
          <OwnerTag member={player.dueno} />
          <EventChips events={player.eventos} />
        </div>
      </div>
      <PointsBadge pts={shownPoints(player)} live={player.vivo} />
    </div>
  );
}
