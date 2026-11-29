// Clasificación de la liga (puntos de Mister) en dos vistas:
// · General: total de la temporada en directo (incluye lo que se lleva en la jornada en curso).
// · Jornada: solo los puntos de esta jornada.
// Cada equipo se despliega con su once de la jornada.
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Segmented } from "../../components/Segmented.jsx";
import { formatWhen } from "../../lib/format.js";
import { useLiga } from "../../state/LigaProvider.jsx";
import { SeasonPrizes } from "./SeasonPrizes.jsx";
import { TeamRow } from "./TeamRow.jsx";

const VIEWS = [{ value: "general", label: "General" }, { value: "jornada", label: "Jornada" }];

const byTotal = ([, a], [, b]) => (b.total ?? 0) - (a.total ?? 0) || b.puntos - a.puntos;
const byGameweek = ([, a], [, b]) => b.puntos - a.puntos || (b.total ?? 0) - (a.total ?? 0);
// Total antes de empezar la jornada, para ver quién sube o baja puestos con lo que lleva hoy.
const before = t => (t.total ?? 0) - (t.puntos ?? 0);

export function ClasificacionSection() {
  const { equipos, me } = useLiga();
  const [view, setView] = useState("general");
  const teams = Object.entries(equipos?.equipos || {});
  if (!teams.length) return <Empty>Aún no hay clasificación. Llega en la próxima lectura de Mister.</Empty>;

  const general = [...teams].sort(byTotal);
  const prevRank = Object.fromEntries([...teams].sort(([, a], [, b]) => before(b) - before(a)).map(([m], i) => [m, i + 1]));
  const leader = general[0][1].total ?? 0;
  const rows = view === "general" ? general : [...teams].sort(byGameweek);

  return (
    <>
      <Card>
        <div className="row"><h2>Clasificación</h2><span className="sub">Jornada {equipos.numero}</span></div>
        <Segmented options={VIEWS} value={view} onChange={setView} />
        <div className="sub" style={{ marginTop: 8 }}>
          {view === "general"
            ? "Puntos de la temporada en directo, sumando lo que lleva cada uno en la jornada. Las flechas comparan con el puesto antes de empezarla."
            : `Solo los puntos de la jornada ${equipos.numero}.`}
          {" "}Toca un equipo para ver su once. Última lectura {formatWhen(equipos.actualizado)}.
        </div>
      </Card>
      {rows.map(([member, team], i) => (
        <TeamRow key={member} rank={i + 1} member={member} team={team} numero={equipos.numero} isMe={member === me}
          view={view} move={prevRank[member] - (i + 1)} gap={leader - (team.total ?? 0)} />
      ))}
      <SeasonPrizes />
    </>
  );
}
