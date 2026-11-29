// Jugador sobre el campo: foto, nombre corto y puntos.
import { PointsBadge } from "../../components/PointsBadge.jsx";
import { PlayerPhoto } from "../../components/PlayerPhoto.jsx";
import { EventChips } from "../../components/EventChips.jsx";

export function PlayerToken({ player }) {
  const pts = player.jugado ? player.pts : null;
  return (
    <div className="tok">
      <div className="tok-ph">
        <PlayerPhoto player={{ foto: player.foto, misterId: player.id }} className="tok-img" />
        <span className="tok-pts"><PointsBadge pts={pts} /></span>
      </div>
      <div className="tok-n">{player.nombre}</div>
      <EventChips events={player.eventos?.filter(e => !["sub_in", "sub_out"].includes(e.c))} />
    </div>
  );
}
