import { pointsTier } from "../lib/points.js";

// Puntos con el color de Mister. «live» = puntos provisionales de un partido en juego (parpadea).
export const PointsBadge = ({ pts, big = false, live = false }) => (
  <span className={`pb pb-${pointsTier(pts)}${big ? " pb-big" : ""}${live && pts != null ? " pb-live" : ""}`} title={live ? "En directo (SofaScore)" : undefined}>
    {pts == null ? "–" : pts}
  </span>
);
