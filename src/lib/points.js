// Escala de color de puntos, como en Mister (excellent / good / fair / poor / failing).
export function pointsTier(pts) {
  if (pts == null) return "pending";
  if (pts >= 10) return "excellent";
  if (pts >= 6) return "good";
  if (pts >= 2) return "fair";
  if (pts >= 0) return "poor";
  return "failing";
}

export const isPlayed = status => status === "played";

// Puntos que se enseñan: definitivos si ya jugó, en directo (SofaScore) si está jugando ahora.
export const shownPoints = p => (p?.jugado || p?.vivo ? p.pts ?? null : null);
export const isLive = status => !!status && !["played", "fixture", "postponed", "suspended", "cancelled"].includes(status);

// Puntos de un once (sin capitán en esta liga): suma de lo puntuado.
export const lineupPoints = lineup => (lineup || []).reduce((s, p) => s + (p.pts || 0), 0);
