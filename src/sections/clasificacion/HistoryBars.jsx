// Puntos por jornada de un equipo (barras), con la mejor destacada.
export function HistoryBars({ history, current }) {
  if (!history?.length) return null;
  const max = Math.max(1, ...history.map(h => h.pts));
  return (
    <div className="hist">
      <div className="hist-bars">
        {history.map(h => (
          <div key={h.n} className={`hist-b${h.n === current ? " cur" : ""}${h.pts === max ? " best" : ""}`} title={`J${h.n}: ${h.pts}`}>
            <span className="hist-v">{h.pts}</span>
            <i style={{ height: `${Math.max(4, (h.pts / max) * 60)}px` }} />
            <span className="hist-n">{h.n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
