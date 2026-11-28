// Reglas de cláusulas, subidas y clausulazos. Funciones puras, sin red.
import { ADMINS, BASE_MULT, DEBT_FRACTION, MAX_FREE_MULT, SELF_VALIDATORS, STEP_MULT } from "../config/constants.js";

export const realClause = p => +p.real || 0;
export const virtualClause = p => +p.virtual || 0;
export const effectiveClause = p => Math.max(realClause(p), virtualClause(p));
export const hasVirtual = p => virtualClause(p) > realClause(p);
export const isAdmin = name => ADMINS.includes(name);

// Cláusula de Mister = suelo × multiplicador. La virtual = max(suelo, suelo virtual) × multiplicador virtual.
export const virtualFrom = (suelo, sueloVirtual, mult) => Math.round(Math.max(+suelo || 0, +sueloVirtual || 0) * mult);

export const hasMisterData = p => +p.suelo > 0 && +p.mult > 0;
export const freeStepsUsed = p => Math.round(((+p.mult || BASE_MULT) - BASE_MULT) / STEP_MULT);
export const freeStepsTotal = Math.round((MAX_FREE_MULT - BASE_MULT) / STEP_MULT);
export const atFreeCap = p => hasMisterData(p) && +p.mult >= MAX_FREE_MULT - 1e-9;

// Lo que manda ahora: la virtual si está por encima de la de Mister, si no la de Mister.
export function clauseBase(p) {
  if (+p.virtualMult > 0 && hasVirtual(p)) {
    return { suelo: Math.max(+p.suelo || 0, +p.sueloVirtual || 0), mult: +p.virtualMult, sueloVirtual: +p.sueloVirtual || null };
  }
  return { suelo: +p.suelo || 0, mult: +p.mult || 0, sueloVirtual: null };
}

// Por qué no se puede subir de forma virtual (o null si se puede).
export function virtualBlockReason(p) {
  if (!hasMisterData(p)) return "Faltan los datos de Mister de este jugador.";
  if (!atFreeCap(p)) return `Aún puede subir gratis en Mister (×${String(p.mult).replace(".", ",")} de ×${MAX_FREE_MULT}): súbela allí primero.`;
  return null;
}

export const maxBid = (saldo, valorEquipo) => Math.round((+saldo || 0) + (+valorEquipo || 0) * DEBT_FRACTION);

const canSelfValidate = name => ADMINS.includes(name) && SELF_VALIDATORS.includes(name);

// Admins que pueden validar: no quien la pide (salvo SELF_VALIDATORS); en clausulazos, tampoco el vendedor si hay otro.
export function validatorsFor(op) {
  const strict = ADMINS.filter(a => a !== op.solicitante && a !== op.vendedor);
  const base = strict.length ? strict : ADMINS.filter(a => a !== op.solicitante);
  return canSelfValidate(op.solicitante) ? [...base, op.solicitante] : base;
}

// Subida virtual en saltos de +0,5 sobre el multiplicador que manda ahora, como en Mister.
export function calcSubida({ player, steps, ratio, budget = null }) {
  const base = clauseBase(player);
  const from = effectiveClause(player);
  const multTo = base.mult + steps * STEP_MULT;
  const to = Math.round(base.suelo * multTo);
  const cost = Math.max(0, Math.round((to - from) / ratio));
  const affordable = budget == null || cost <= budget;
  return { from, to, cost, multFrom: base.mult, multTo, suelo: base.suelo, sueloVirtual: base.sueloVirtual, affordable, valid: steps > 0 && to > from && cost > 0 && affordable };
}

export function calcClausulazo(player, budget = null) {
  const real = realClause(player);
  const total = effectiveClause(player);
  return { real, total, difference: total - real, affordable: budget == null || total <= budget };
}
