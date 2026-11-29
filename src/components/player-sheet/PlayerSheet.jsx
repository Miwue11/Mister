// Ficha de un jugador: valor, cláusula, puntos por jornada, evolución, próximo partido y traspasos.
import "./PlayerSheet.css";
import { POSITIONS } from "../../config/constants.js";
import { useDoc } from "../../hooks/useDoc.js";
import { effectiveClause, hasVirtual } from "../../lib/clauses.js";
import { displayName, formatDecimal, formatMillions, formatMoney, formatSigned } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";
import { EventChips } from "../EventChips.jsx";
import { OwnerTag } from "../OwnerTag.jsx";
import { PlayerPhoto } from "../PlayerPhoto.jsx";
import { PointsBadge } from "../PointsBadge.jsx";
import { TeamCrest, teamName } from "../TeamCrest.jsx";
import { PointsHistory } from "./PointsHistory.jsx";
import { ValueChart } from "./ValueChart.jsx";

function Stat({ label, children }) {
  return <div className="ps-stat"><small>{label}</small><b>{children}</b></div>;
}

function NextMatch({ next, laliga }) {
  if (!next?.ts) return null;
  const when = new Date(next.ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="ps-next">
      <TeamCrest teamId={next.local} laliga={laliga} size={26} />
      <span>{teamName(next.local, laliga)} – {teamName(next.visitante, laliga)}</span>
      <TeamCrest teamId={next.visitante} laliga={laliga} size={26} />
      <small>{when}</small>
    </div>
  );
}

function Transfers({ list }) {
  if (!list?.length) return null;
  return (
    <div className="ps-list">
      {list.map((t, i) => (
        <div className="ps-tr" key={i}>
          <span>{t.de} → <b>{t.a}</b><small>{t.tipo} · {t.fecha}</small></span>
          {t.precio ? <b>{formatMoney(t.precio)}</b> : null}
        </div>
      ))}
    </div>
  );
}

export function PlayerSheet({ player, onClose }) {
  const { players, laliga } = useLiga();
  const { data: ficha, loading } = useDoc(player.id ? `fichas/m${player.id}` : null);
  const own = players.find(p => String(p.misterId) === player.id);
  const pos = own?.posicion ?? player.pos;
  const equipo = ficha?.equipo ?? player.equipo;
  const cambios = ficha?.cambios || [];
  const dueno = own?.dueno || player.dueno;

  return (
    <div className="ps-back" onClick={onClose}>
      <div className="ps" role="dialog" aria-label={`Ficha de ${player.nombre}`} onClick={e => e.stopPropagation()}>
        <button className="ps-x" onClick={onClose} aria-label="Cerrar">×</button>
        <header className="ps-h">
          <PlayerPhoto player={{ foto: own?.foto || player.foto, misterId: player.id }} className="ps-ph" />
          <div>
            <div className="ps-n">{own?.nombre || ficha?.nombre || player.nombre}</div>
            <div className="ps-meta">
              {pos && <span className={`pos pos${pos} pos-sm`}>{POSITIONS[pos]}</span>}
              {equipo && <><TeamCrest teamId={equipo} laliga={laliga} size={18} /> {teamName(equipo, laliga)}</>}
            </div>
            <div className="ps-meta">
              {ficha?.pais} {ficha?.edad ? `${ficha.edad} años` : ""}{ficha?.altura ? ` · ${ficha.altura} cm` : ""}
              <OwnerTag member={dueno} />
              {own?.cedido && <span className="tag c">cedido</span>}
            </div>
          </div>
        </header>

        {ficha?.lesion && <div className="ps-warn">🩹 {ficha.lesion}</div>}

        {player.pts != null && (
          <div className="ps-row">
            <span>Esta jornada</span>
            <EventChips events={player.eventos} />
            <PointsBadge pts={player.jugado === false && !player.vivo ? null : player.pts} big live={player.vivo} />
          </div>
        )}

        <div className="ps-stats">
          {own?.valor ? <Stat label="Valor">{formatMoney(own.valor)}</Stat> : null}
          {own ? <Stat label={hasVirtual(own) ? "Cláusula virtual" : "Cláusula"}>{formatMoney(effectiveClause(own))}</Stat> : null}
          {own ? <Stat label="Puntos">{own.puntos}</Stat> : null}
          {own ? <Stat label="Media">{formatDecimal(own.media)}</Stat> : null}
          {ficha?.partidos != null && <Stat label="Partidos">{ficha.partidos}</Stat>}
          {ficha?.goles != null && <Stat label="Goles">{ficha.goles}</Stat>}
        </div>

        {cambios.length > 0 && (
          <div className="ps-chg">
            {cambios.map(c => <span key={c.t} className={c.c > 0 ? "up" : c.c < 0 ? "dn" : ""}><small>{c.t}</small>{formatSigned(c.c)}</span>)}
          </div>
        )}

        {ficha ? (
          <>
            <h3>Puntos por jornada</h3>
            <PointsHistory jornadas={ficha.jornadas} />
            {ficha.casa && ficha.fuera && (
              <div className="sub">En casa {ficha.casa.points} pts (media {formatDecimal(ficha.casa.avg)}) · Fuera {ficha.fuera.points} pts (media {formatDecimal(ficha.fuera.avg)})</div>
            )}
            <h3>Valor de mercado</h3>
            <ValueChart values={ficha.valores} />
            {ficha.proximo && <><h3>Próximo partido</h3><NextMatch next={ficha.proximo} laliga={laliga} /></>}
            {ficha.traspasos?.length > 0 && <><h3>Traspasos</h3><Transfers list={ficha.traspasos} /></>}
            <div className="note">Datos de Mister · {own?.valor ? `valor ${formatMillions(own.valor)} · ` : ""}se actualizan cada 3 horas.</div>
          </>
        ) : (
          <div className="note">{loading ? "Cargando ficha…" : "Mister solo nos da la ficha completa de los jugadores de la liga."}</div>
        )}
      </div>
    </div>
  );
}
