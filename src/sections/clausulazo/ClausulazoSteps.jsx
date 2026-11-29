import { displayName, formatMoney } from "../../lib/format.js";

export function ClausulazoSteps({ player, calc, validators }) {
  return (
    <ol className="steps">
      <li>Oferta en Mister: <b>{formatMoney(calc.real)}</b></li>
      {calc.difference > 0 && <li>{validators} pasa <b>{formatMoney(calc.difference)}</b> a {displayName(player.dueno)}</li>}
      <li>Total: <b>{formatMoney(calc.total)}</b></li>
    </ol>
  );
}
