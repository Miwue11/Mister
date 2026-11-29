// Jornada: puntos de la liga, premios de Mister, once ideal y partidos con marcador en directo.
// Con las flechas se ven las jornadas pasadas.
import { Card, Empty } from "../../components/Card.jsx";
import { isLive } from "../../lib/points.js";
import { GameweekNav } from "./GameweekNav.jsx";
import { GameweekScores } from "./GameweekScores.jsx";
import { IdealXI } from "./IdealXI.jsx";
import { MatchCard } from "./MatchCard.jsx";
import { useGameweek } from "./useGameweek.js";

const STATUS = { ongoing: "En juego", finished: "Finalizada", pending: "Próxima", upcoming: "Próxima" };

export function JornadaSection({ goTo }) {
  const { numero, current, isCurrent, data, loading, go } = useGameweek();
  if (!current) return <Empty>Aún no hay datos de la jornada. Llegan en la próxima lectura de Mister.</Empty>;
  const partidos = data?.partidos || [];
  const live = partidos.filter(p => isLive(p.estado)).length;
  return (
    <>
      <Card>
        <div className="row">
          <GameweekNav numero={numero} current={current} onGo={go} />
          {data && <span className={`ms-chip${data.enDirecto ? " live" : ""}`}>{STATUS[data.estado] || data.estado || (data.premios ? "Finalizada" : "—")}{live ? ` · ${live} en juego` : ""}</span>}
        </div>
        {!data ? (
          <div className="note">{loading ? "Cargando jornada…" : "Aún sin datos"}</div>
        ) : (
          <>
            <GameweekScores equipos={data.equipos} premios={data.premios} live={isCurrent && !data.premios && data.estado !== "finished"} onOpen={() => goTo("clasificacion")} />
          </>
        )}
      </Card>
      {data && !partidos.length && <div className="note">Cargando partidos…</div>}
      {data && <IdealXI ideal={data.ideal} />}
      {partidos.map(m => <MatchCard key={m.id} match={m} />)}
    </>
  );
}
