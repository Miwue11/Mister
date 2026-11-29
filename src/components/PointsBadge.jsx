import { pointsTier } from "../lib/points.js";

export const PointsBadge = ({ pts, big = false }) => (
  <span className={`pb pb-${pointsTier(pts)}${big ? " pb-big" : ""}`}>{pts == null ? "–" : pts}</span>
);
