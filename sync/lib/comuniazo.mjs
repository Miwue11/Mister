// Notas de SofaScore en directo publicadas por Comuniazo (se actualizan cada ~60 s).
// Solo usamos la nota: los puntos se calculan con la tabla de Mister para que cuadren con vuestra liga.
const URL = "https://www.comuniazo.com/comunio-apuestas/puntos";
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "Accept-Language": "es-ES,es;q=0.9"
};

const decode = s => String(s || "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
export const norm = s => decode(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// Lee todos los partidos de la jornada: [{ id, local, visitante, provisional, jugadores: [{ slug, nombre, pos, nota }] }]
export async function fetchComuniazo() {
  const r = await fetch(URL, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Comuniazo respondió ${r.status}`);
  const html = await r.text();
  const boxes = html.split(/<div class="box box-match"/).slice(1);
  return boxes.map(b => {
    const local = decode((b.match(/<div class="home">[\s\S]*?>\s*([^<]+?)\s*<\/div>/) || [])[1]);
    const visitante = decode((b.match(/<div class="away">\s*([^<]+?)\s*<img/) || [])[1]);
    const jugadores = [];
    for (const m of b.matchAll(/jugadores\/([a-z0-9-]+)"[\s\S]*?player-position pos-(\d)[\s\S]*?<div class="name">([^<]+)<\/div>[\s\S]*?pt-sofascore">([^<]*)<\/span>/g)) {
      const nota = parseFloat(String(m[4]).replace(",", "."));
      jugadores.push({ slug: m[1], nombre: decode(m[3]), pos: +m[2], nota: Number.isFinite(nota) ? nota : null });
    }
    const url = (b.match(/href="(https:\/\/www\.comuniazo\.com\/laliga\/[^"]+)"/) || [])[1] || null;
    return { id: (b.match(/data-id="(\d+)"/) || [])[1], url, local, visitante, provisional: /Puntos provisionales/.test(b), jugadores };
  });
}

// Minuto del partido según Comuniazo («53'», «Descanso»…). El de Mister a veces se queda atrás.
export async function fetchMinute(url) {
  if (!url) return null;
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
  if (!r.ok) return null;
  const html = await r.text();
  const f = (html.match(/class="tz pulse"[^>]*data-format="([^"]*)"/) || html.match(/data-format="([^"]*)"[^>]*class="tz pulse"/) || [])[1];
  return f ? decode(f) : null;
}

// Tabla de Mister (sistema SofaScore): nota → puntos.
export function ratingPoints(r) {
  if (r == null) return null;
  const t = [[9.3, 12], [8.6, 11], [8.0, 10], [7.8, 9], [7.6, 8], [7.4, 7], [7.2, 6], [7.0, 5], [6.8, 4], [6.6, 3], [6.4, 2], [6.2, 1], [6.0, 0], [5.8, -1], [5.4, -2], [5.0, -3]];
  const x = Math.round(r * 10) / 10;
  for (const [min, p] of t) if (x >= min) return p;
  return -4;
}

// Extras de Mister: gol según posición, penalti +3, doble amarilla −3, roja −6.
const GOAL = { 1: 6, 2: 5, 3: 4, 4: 3 };
export function eventPoints(events, pos) {
  let p = 0;
  for (const e of events || []) {
    if (e.c === "goal") p += GOAL[pos] || 3;
    else if (e.c === "penalty") p += 3;
    else if (e.c === "second_yellow" || e.c === "double") p -= 3;
    else if (e.c === "red") p -= 6;
  }
  return p;
}

// ¿Es el mismo jugador? Comuniazo usa slugs («lamine-yamal», «de-jong») y nombres cortos («F. de Jong»).
function sameName(cz, misterName) {
  const tokens = new Set(norm(misterName).split(" "));
  const slug = cz.slug.split("-").filter(Boolean);
  if (slug.length && slug.every(t => tokens.has(t))) return true;
  const n = norm(cz.nombre).split(" ").filter(w => w.length > 1);
  return n.length > 0 && n.every(t => tokens.has(t));
}

// Empareja el partido de Mister con su bloque de Comuniazo y devuelve { idJugadorMister: nota }.
export function matchRatings(boxes, misterPlayers) {
  let best = null;
  for (const box of boxes) {
    const map = {};
    for (const cz of box.jugadores) {
      const cands = misterPlayers.filter(p => sameName(cz, p.nombre) && (!cz.pos || !p.pos || cz.pos === p.pos));
      if (cands.length === 1) map[cands[0].id] = cz.nota;
    }
    const n = Object.keys(map).length;
    if (n >= 3 && (!best || n > best.n)) best = { n, map, box };
  }
  return best;
}
