// Partido desplegable: marcador y, al abrir, los puntos de cada jugador.
import { TeamCrest, teamName } from "../../components/TeamCrest.jsx";
import { useLiga } from "../../state/LigaProvider.jsx";
import { POSITIONS } from "../../config/constants.js";
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
import { isLive, isPlayed } from "../../lib/points.js";
import { LeaguePlayerCard } from "./LeaguePlayerCard.jsx";
import { MatchPlayerRow } from "./MatchPlayerRow.jsx";
import { MatchLabel, MatchScore } from "./MatchStatus.jsx";

const byPoints = (a, b) => (b.pts ?? -99) - (a.pts ?? -99);
const LINES = [[1, "Portero", "Porteros"], [2, "Defensa", "Defensas"], [3, "Centrocampista", "Centrocampistas"], [4, "Delantero", "Delanteros"]];

// Jugadores de un equipo por líneas: portero, defensas, centrocampistas y delanteros.
function TeamColumn({ teamId, players, laliga }) {
  const all = players || [];
  return (
    <div className="mt-col">
      <div className="mt-head">
        <TeamCrest teamId={teamId} laliga={laliga} size={22} /> {teamName(teamId, laliga)}
      </div>
      {!all.length && <div className="sub">Sin alineación todavía.</div>}
      {LINES.map(([pos, one, many]) => {
        const list = all.filter(p => p.pos === pos).sort(byPoints);
        if (!list.length) return null;
        return (
          <div key={pos} className="mt-line">
            <div className="mt-line-h"><span className={`pos pos${pos} pos-sm`}>{POSITIONS[pos]}</span>{list.length === 1 ? one : many}</div>
            {list.map(p => <MatchPlayerRow key={p.id} player={p} />)}
          </div>
        );
      })}
    </div>
  );
}

// Jugadores de la liga, local a la izquierda y visitante a la derecha.
function LeagueGrid({ match }) {
  const owned = id => (match.jugadores?.[id] || []).filter(p => p.dueno).sort(byPoints);
  const home = owned(match.local), away = owned(match.visitante);
  if (!home.length && !away.length) return <div className="sub mc-empty">Ningún jugador de la liga en este partido.</div>;
  return (
    <div className="lpc-grid">
      <div className="lpc-col">{home.map(p => <LeaguePlayerCard key={p.id} player={p} />)}</div>
      <div className="lpc-col">{away.map(p => <LeaguePlayerCard key={p.id} player={p} />)}</div>
    </div>
  );
}

const VIEWS = [{ value: "liga", label: "Mi liga" }, { value: "todos", label: "Todos" }];

export function MatchCard({ match }) {
  const { laliga } = useLiga();
  const [view, setView] = useState("liga");
  const started = isLive(match.estado) || isPlayed(match.estado);
  return (
    <details className="card match">
      <summary>
        <div className="mc-team"><TeamCrest teamId={match.local} laliga={laliga} size={46} /><span>{teamName(match.local, laliga)}</span></div>
        <div className="mc-mid"><MatchScore match={match} /><MatchLabel match={match} /></div>
        <div className="mc-team"><TeamCrest teamId={match.visitante} laliga={laliga} size={46} /><span>{teamName(match.visitante, laliga)}</span></div>
      </summary>
      <Segmented options={VIEWS} value={view} onChange={setView} />
      {isLive(match.estado) && <div className="sub mc-live live-txt">{match.fuenteDirecto === "sofascore" ? "En directo: nota de SofaScore al minuto (vía Comuniazo) con la tabla de Mister + goles y tarjetas. Al acabar quedan los puntos oficiales de Mister." : "Puntos en directo de Mister: pueden cambiar hasta el final."}</div>}
      {!started && <div className="sub mc-live">Aún no ha empezado: los puntos salen en cuanto ruede el balón.</div>}
      {view === "liga" ? <LeagueGrid match={match} /> : (
        <div className="mt-grid">
          <TeamColumn teamId={match.local} players={match.jugadores?.[match.local]} laliga={laliga} />
          <TeamColumn teamId={match.visitante} players={match.jugadores?.[match.visitante]} laliga={laliga} />
        </div>
      )}
    </details>
  );
}
