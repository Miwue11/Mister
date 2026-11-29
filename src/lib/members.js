// Estilo con el color del miembro (--mc), para que cada uno y sus jugadores se distingan.
import { MEMBER_COLORS } from "../config/constants.js";

export const memberColor = m => MEMBER_COLORS[m] || "#8a6b70";
export const memberStyle = m => (m ? { "--mc": memberColor(m) } : undefined);
