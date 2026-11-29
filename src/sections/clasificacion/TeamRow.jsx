// Fila de la clasificación que se despliega con el once de la jornada.
import { displayName, formatDecimal, formatMoney } from "../../lib/format.js";
import { useFinance } from "../../hooks/useFinance.js";
import { Bench } from "./Bench.jsx";
import { HistoryBars } from "./HistoryBars.jsx";
import { Pitch } from "./Pitch.jsx";

export function TeamRow({ rank, member, team, numero, isMe }) {
  const fin = useFinance(member);
  const pending = (team.alineacion || []).filter(p => !p.jugado).length;
  return (
    <details className={`card team${isMe ? " me" : ""}`}>
      <summary>
        <span className="t-rank">{rank}</span>
        <span className="t-avatar">{displayName(member)[0]}</span>
        <span className="t-name">
          <b>{displayName(member)}</b>
          <span className="sub">{team.total != null ? `${team.total} pts` : ""}{fin?.valor ? ` · ${formatMoney(fin.valor)}` : ""}</span>
        </span>
        <span className="t-gw"><small>J{numero}</small><b>{team.puntos}</b></span>
      </summary>
      <div className="t-body">
        <div className="sub">
          {pending ? `${pending} titular${pending === 1 ? "" : "es"} por jugar` : "Todos sus titulares han jugado"}
          {team.media != null ? ` · media ${formatDecimal(team.media)} por jornada` : ""}
          {team.enIdeal ? ` · ★ ${team.enIdeal} en el once ideal` : ""}
        </div>
        <Pitch lineup={team.alineacion} formation={team.formacion} />
        <Bench bench={team.banquillo} />
        <div className="sub" style={{ marginTop: 12 }}>Puntos por jornada</div>
        <HistoryBars history={team.historial} current={numero} />
      </div>
    </details>
  );
}
