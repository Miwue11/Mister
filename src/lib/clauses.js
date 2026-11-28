// Reglas de cláusulas, subidas y clausulazos. Funciones puras, sin red.
import { ADMINS, DEBT_FRACTION, SELF_VALIDATORS } from "../config/constants.js";

export const realClause = p => +p.real || 0;
export const virtualClause = p => +p.virtual || 0;
export const effectiveClause = p => Math.max(realClause(p), virtualClause(p));
export const hasVirtual = p => virtualClause(p) > realClause(p);
export const isAdmin = name => ADMINS.includes(name);

// En Mister la cláusula suele ser valor × multiplicador (1,5 · 2 · 2,5…) y se mueve con el precio.
// Si no cuadra con un multiplicador redondo, es una cláusula fija.
export function linkedMultiplier(real, valor) {
  if (!(real > 0) || !(valor > 0)) return null;
  const m = Math.round((real / valor) * 4) / 4;
  return Math.abs(real - valor * m) <= 2 ? m : null;
}

// Cláusula virtual que corresponde al valor actual, si va ligada al precio.
export const scaledVirtual = (valor, mult) => Math.round(valor * mult);

export const maxBid = (saldo, valorEquipo) => Math.round((+saldo || 0) + (+valorEquipo || 0) * DEBT_FRACTION);

const canSelfValidate = name => ADMINS.includes(name) && SELF_VALIDATORS.includes(name);

// Admins que pueden validar: no quien la pide (salvo SELF_VALIDATORS); en clausulazos, tampoco el vendedor si hay otro.
export function validatorsFor(op) {
  const strict = ADMINS.filter(a => a !== op.solicitante && a !== op.vendedor);
  const base = strict.length ? strict : ADMINS.filter(a => a !== op.solicitante);
  return canSelfValidate(op.solicitante) ? [...base, op.solicitante] : base;
}

// mode "objetivo": amount = cláusula final; mode "pago": amount = dinero a invertir.
export function calcSubida({ player, mode, amount, ratio, budget = null }) {
  const from = effectiveClause(player);
  let cost, to;
  if (mode === "pago") {
    cost = amount;
    to = from + Math.round(amount * ratio);
  } else {
    to = amount;
    cost = Math.max(0, Math.round((amount - from) / ratio));
  }
  const affordable = budget == null || cost <= budget;
  return { from, to, cost, affordable, valid: to > from && cost > 0 && affordable };
}

export function calcClausulazo(player, budget = null) {
  const real = realClause(player);
  const total = effectiveClause(player);
  return { real, total, difference: total - real, affordable: budget == null || total <= budget };
}
