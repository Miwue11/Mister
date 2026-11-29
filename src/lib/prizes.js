// Premios de jornada: base por puesto + 1 M por jugador en el once ideal.
import { IDEAL_BONUS, PRIZE_BY_RANK } from "../config/constants.js";

export const basePrize = rank => PRIZE_BY_RANK[rank - 1] ?? PRIZE_BY_RANK[PRIZE_BY_RANK.length - 1];

// Jugadores en el once ideal que Mister ha pagado (lo que sobra sobre la base del puesto).
export const idealPaid = p => Math.max(0, Math.round(((p?.pago || 0) - basePrize(p?.puesto)) / IDEAL_BONUS));

export const estimatePrize = (rank, enIdeal) => basePrize(rank) + (enIdeal || 0) * IDEAL_BONUS;
