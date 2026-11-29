// Jornada: puntos de la liga, premios de Mister, once ideal y partidos con marcador en directo.
// Con las flechas se ven las jornadas pasadas.
import { Card, Empty } from "../../components/Card.jsx";
import { formatWhen } from "../../lib/format.js";
import { isLive } from "../../lib/points.js";
import { GameweekNav } from "./GameweekNav.jsx";
import { GameweekScores } from "./GameweekScores.jsx";
import { IdealXI } from "./IdealXI.jsx";
import { MatchCard } from "./MatchCard.jsx";
import { useGameweek } from "./useGameweek.js";

const STATUS = { ongoing: "En juego", finished: "Finalizada", pending: "Próxima", upcoming: "Próxima" };

function PrizeNote({ data, isCurrent }) {
  if (data.premios) return <div className="note">Premios pagados por Mister: 1º 7 M · 2º 6,5 M · 3º 6 M · 4º 5,5 M · 5º 5 M, y +1 M por cada jugador en el once ideal (★).</div>;
  if (isCurrent && data.estado !== "finished") return <div className="note">Premio estimado (≈) con la clasificación y el once ideal de ahora: puesto (7 · 6,5 · 6 · 5,5 · 5 M) + 1 M por jugador en el once ideal. El real lo paga Mister al acabar.</div>;
  return <div className="note">Mister aún no ha publicado los premios de esta jornada (o ya no están en el muro).</div>;
}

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
          <div className="note">{loading ? "Cargando jornada…" : "Esta jornada aún no está guardada. Se van archivando solas en los próximos minutos."}</div>
        ) : (
          <>
            <GameweekScores equipos={data.equipos} premios={data.premios} live={isCurrent && !data.premios && data.estado !== "finished"} onOpen={() => goTo("clasificacion")} />
            <PrizeNote data={data} isCurrent={isCurrent} />
            {isCurrent && <div className="note">Puntos de Mister. Con el partido en juego salen los puntos en directo según la nota de SofaScore (con borde que late); al acabar quedan los definitivos. Con partidos en juego se actualiza cada minuto más o menos · última lectura {formatWhen(data.actualizado)}.</div>}
          </>
        )}
      </Card>
      {data && !partidos.length && <div className="note">Los partidos y alineaciones de esta jornada se están guardando; estarán en unos minutos.</div>}
      {data && <IdealXI ideal={data.ideal} />}
      {partidos.map(m => <MatchCard key={m.id} match={m} />)}
    </>
  );
}
