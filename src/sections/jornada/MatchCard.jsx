// Partido desplegable: marcador y, al abrir, los puntos de cada jugador.
import { TeamCrest, teamName } from "../../components/TeamCrest.jsx";
import { useLiga } from "../../state/LigaProvider.jsx";
import { isLive } from "../../lib/points.js";
import { MatchPlayerRow } from "./MatchPlayerRow.jsx";
import { MatchLabel, MatchScore } from "./MatchStatus.jsx";

const byPoints = (a, b) => (b.pts ?? -99) - (a.pts ?? -99) || (a.pos || 0) - (b.pos || 0);

function TeamColumn({ teamId, players, laliga }) {
  const list = [...(players || [])].sort(byPoints);
  return (
    <div className="mt-col">
      <div className="mt-head"><TeamCrest teamId={teamId} laliga={laliga} size={22} /> {teamName(teamId, laliga)}</div>
      {list.length ? list.map(p => <MatchPlayerRow key={p.id} player={p} />) : <div className="sub">Sin puntos todavía.</div>}
    </div>
  );
}

export function MatchCard({ match }) {
  const { laliga } = useLiga();
  const ownedCount = Object.values(match.jugadores || {}).flat().filter(p => p.dueno).length;
  return (
    <details className="card match">
      <summary>
        <div className="mc-team"><TeamCrest teamId={match.local} laliga={laliga} /><span>{teamName(match.local, laliga)}</span></div>
        <div className="mc-mid"><MatchScore match={match} /><MatchLabel match={match} /></div>
        <div className="mc-team away"><span>{teamName(match.visitante, laliga)}</span><TeamCrest teamId={match.visitante} laliga={laliga} /></div>
      </summary>
      {ownedCount > 0 && <div className="sub mc-owned">{ownedCount} jugador{ownedCount === 1 ? "" : "es"} de la liga en este partido</div>}
      {isLive(match.estado) && <div className="sub mc-owned live-txt">Puntos en directo (nota de SofaScore): pueden cambiar hasta el final.</div>}
      <div className="mt-grid">
        <TeamColumn teamId={match.local} players={match.jugadores?.[match.local]} laliga={laliga} />
        <TeamColumn teamId={match.visitante} players={match.jugadores?.[match.visitante]} laliga={laliga} />
      </div>
    </details>
  );
}
