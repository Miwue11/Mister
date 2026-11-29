// Clasificación de la liga (puntos de Mister) con el once de cada equipo desplegable.
import { Card, Empty } from "../../components/Card.jsx";
import { formatWhen } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";
import { SeasonPrizes } from "./SeasonPrizes.jsx";
import { TeamRow } from "./TeamRow.jsx";

const byTotal = ([, a], [, b]) => (b.total ?? 0) - (a.total ?? 0) || b.puntos - a.puntos;

export function ClasificacionSection() {
  const { equipos, me } = useLiga();
  const teams = Object.entries(equipos?.equipos || {}).sort(byTotal);
  if (!teams.length) return <Empty>Aún no hay clasificación. Llega en la próxima lectura de Mister.</Empty>;
  return (
    <>
      <Card>
        <div className="row"><h2>Clasificación</h2><span className="sub">Jornada {equipos.numero}</span></div>
        <div className="sub">Toca un equipo para ver su once y sus puntos de la jornada. Última lectura {formatWhen(equipos.actualizado)}.</div>
      </Card>
      {teams.map(([member, team], i) => (
        <TeamRow key={member} rank={i + 1} member={member} team={team} numero={equipos.numero} isMe={member === me} />
      ))}
      <SeasonPrizes />
    </>
  );
}
