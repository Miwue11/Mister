// Fila de la clasificación que se despliega con el once de la jornada.
import { memberStyle } from "../../lib/members.js";
import { displayName, formatDecimal, formatMoney } from "../../lib/format.js";
import { useFinance } from "../../hooks/useFinance.js";
import { Bench } from "./Bench.jsx";
import { HistoryBars } from "./HistoryBars.jsx";
import { Pitch } from "./Pitch.jsx";

function Move({ n }) {
  if (!n) return <span className="t-move eq">=</span>;
  return <span className={`t-move ${n > 0 ? "up" : "dn"}`}>{n > 0 ? "▲" : "▼"}{Math.abs(n)}</span>;
}

export function TeamRow({ rank, member, team, numero, isMe, view = "general", move = 0, gap = 0 }) {
  const general = view === "general";
  const fin = useFinance(member);
  const pending = (team.alineacion || []).filter(p => !p.jugado && !p.vivo).length;
  const playing = (team.alineacion || []).filter(p => p.vivo).length;
  return (
    <details className={`card team${isMe ? " me" : ""}`} style={memberStyle(member)}>
      <summary>
        <span className="t-rank">{rank}{general && <Move n={move} />}</span>
        <span className="t-avatar">{displayName(member)[0]}</span>
        <span className="t-name">
          <b>{displayName(member)}</b>
          <span className="sub">
            {general ? (gap > 0 ? `a ${gap} pts del líder` : "líder") : `${team.total ?? "–"} pts en total`}
            {fin?.valor ? ` · ${formatMoney(fin.valor)}` : ""}
          </span>
        </span>
        {general
          ? <span className="t-gw"><small>+{team.puntos} en J{numero}</small><b>{team.total ?? "–"}</b></span>
          : <span className="t-gw"><small>J{numero}</small><b>{team.puntos}</b></span>}
      </summary>
      <div className="t-body">
        <div className="sub">
          {playing ? <span className="live-txt">● {playing} jugando ahora · </span> : null}
          {pending ? `${pending} titular${pending === 1 ? "" : "es"} por jugar` : playing ? "el resto ya ha jugado" : "Todos sus titulares han jugado"}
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
