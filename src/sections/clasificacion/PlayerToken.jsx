// Jugador sobre el campo: foto, nombre corto y puntos.
import { PointsBadge } from "../../components/PointsBadge.jsx";
import { PlayerPhoto } from "../../components/PlayerPhoto.jsx";
import { EventChips } from "../../components/EventChips.jsx";
import { shownPoints } from "../../lib/points.js";
import { useSheet } from "../../state/SheetProvider.jsx";

export function PlayerToken({ player }) {
  const pts = shownPoints(player);
  const { open } = useSheet();
  return (
    <div className="tok clickable" onClick={() => open(player)}>
      <div className="tok-ph">
        <PlayerPhoto player={{ foto: player.foto, misterId: player.id }} className="tok-img" />
        <span className="tok-pts"><PointsBadge pts={pts} live={player.vivo} /></span>
      </div>
      <div className="tok-n">{player.ideal && <span className="star" title="En el once ideal">★</span>}{player.nombre}</div>
      {player.dueno && player.showOwner && <span className="tag own">{player.dueno === "Agustin" ? "Agustín" : player.dueno}</span>}
      <EventChips events={player.eventos?.filter(e => !["sub_in", "sub_out"].includes(e.c))} />
    </div>
  );
}
