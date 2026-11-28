// Franja inferior: estado de la cláusula del jugador.
import { LockIcon, ShieldIcon } from "../../../components/Icons.jsx";
import { MAX_FREE_MULT } from "../../../config/constants.js";
import { atFreeCap, hasMisterData, hasVirtual } from "../../../lib/clauses.js";
import { formatDecimal, formatMoney } from "../../../lib/format.js";

const mult = m => `×${formatDecimal(m, 2)}`;

function clauseText(p) {
  if (+p.blindaje > 0) return [<LockIcon key="i" />, <span key="t">Blindado en Mister: ahora no se puede clausular</span>];
  if (hasVirtual(p)) {
    return [<ShieldIcon key="i" />, <span key="t">Cláusula virtual <b>{formatMoney(p.virtual)}</b>{p.virtualMult ? ` (${mult(p.virtualMult)}, sigue al precio)` : ""} · en Mister {formatMoney(p.real)}</span>];
  }
  if (!hasMisterData(p)) return [<ShieldIcon key="i" />, <span key="t">Cláusula de Mister</span>];
  if (atFreeCap(p)) return [<ShieldIcon key="i" />, <span key="t">Tope gratis de Mister ({mult(p.mult)}): ya solo sube con la app</span>];
  return [<ShieldIcon key="i" />, <span key="t">Cláusula de Mister {mult(p.mult)} · aún puede subir gratis hasta ×{MAX_FREE_MULT}</span>];
}

export function ClauseFooter({ player, children }) {
  return <div className="pc-f">{clauseText(player)}{children}</div>;
}
