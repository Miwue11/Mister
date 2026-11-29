// Jornada en curso: puntos de la liga y partidos con marcador en directo.
import { Card, Empty } from "../../components/Card.jsx";
import { formatWhen } from "../../lib/format.js";
import { isLive } from "../../lib/points.js";
import { useLiga } from "../../state/LigaProvider.jsx";
import { GameweekScores } from "./GameweekScores.jsx";
import { MatchCard } from "./MatchCard.jsx";

const STATUS = { ongoing: "En juego", finished: "Finalizada", pending: "Próxima" };

export function JornadaSection({ goTo }) {
  const { jornada } = useLiga();
  if (!jornada) return <Empty>Aún no hay datos de la jornada. Llegan en la próxima lectura de Mister.</Empty>;
  const live = (jornada.partidos || []).filter(p => isLive(p.estado)).length;
  return (
    <>
      <Card>
        <div className="row">
          <h2>Jornada {jornada.numero}</h2>
          <span className={`ms-chip${jornada.enDirecto ? " live" : ""}`}>{STATUS[jornada.estado] || jornada.estado}{live ? ` · ${live} en juego` : ""}</span>
        </div>
        <GameweekScores onOpen={() => goTo("clasificacion")} />
        <div className="note">Puntos de Mister. Se actualiza cada 10 minutos · última lectura {formatWhen(jornada.actualizado)}.</div>
      </Card>
      {(jornada.partidos || []).map(m => <MatchCard key={m.id} match={m} />)}
    </>
  );
}
