// ‹ Jornada 13 ›  para moverse entre jornadas.
export function GameweekNav({ numero, current, onGo }) {
  return (
    <div className="gw-nav">
      <button className="gw-arrow" disabled={!numero || numero <= 1} onClick={() => onGo(numero - 1)} aria-label="Jornada anterior">‹</button>
      <h2>Jornada {numero ?? "—"}</h2>
      <button className="gw-arrow" disabled={!numero || numero >= current} onClick={() => onGo(numero + 1)} aria-label="Jornada siguiente">›</button>
    </div>
  );
}
