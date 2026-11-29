// Tarjeta de un jugador de la liga en un partido, como en Mister: dueño, posición, nombre y puntos.
import { POSITIONS } from "../../config/constants.js";
import { displayName } from "../../lib/format.js";
import { pointsTier, shownPoints } from "../../lib/points.js";
import { useSheet } from "../../state/SheetProvider.jsx";
import { memberStyle } from "../../lib/members.js";

// «Stole Dimitrievski» → «S. Dimitrievski»
export const shortName = n => {
  const w = String(n || "").trim().split(/\s+/);
  return w.length > 1 ? `${w[0][0]}. ${w[w.length - 1]}` : w[0] || "";
};

const ICONS = { goal: "⚽", penalty: "⚽", own_goal: "⚽", assist: "🅰️", penalty_saved: "🧤", sub_in: "▲", sub_out: "▼" };

export function EventIcons({ events }) {
  const list = (events || []).filter(e => ICONS[e.c] || ["yellow", "second_yellow", "red"].includes(e.c));
  if (!list.length) return null;
  return (
    <span className="evi">
      {list.map((e, i) => ["yellow", "second_yellow", "red"].includes(e.c)
        ? <i key={i} className={`card-ic ${e.c === "yellow" ? "y" : "r"}`} title={`${e.c === "yellow" ? "Amarilla" : "Roja"}${e.m != null ? ` ${e.m}'` : ""}`} />
        : <span key={i} className={`ic ic-${e.c}`} title={`${e.c}${e.m != null ? ` ${e.m}'` : ""}`}>{ICONS[e.c]}</span>)}
    </span>
  );
}

export function LeaguePlayerCard({ player }) {
  const { open } = useSheet();
  const pts = shownPoints(player);
  return (
    <button className="lpc" style={memberStyle(player.dueno)} onClick={() => open(player)}>
      <span className="lpc-owner">{displayName(player.dueno)}</span>
      <span className="lpc-row">
        <span className={`pos pos${player.pos} lpc-pos`}>{POSITIONS[player.pos] || "?"}</span>
        <span className="lpc-n">
          <b>{shortName(player.nombre)}</b>
          <EventIcons events={player.eventos} />
        </span>
        <span className="lpc-r">
          <span className={`lpc-pts t-${pointsTier(pts)}${player.vivo ? " live" : ""}`}>{pts ?? "–"}</span>
          {player.nota != null && <small className="lpc-nota" title="Nota de SofaScore">{String(player.nota).replace(".", ",")}</small>}
        </span>
      </span>
    </button>
  );
}
