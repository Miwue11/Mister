// Respaldo de valores: los valores de Mister Fantasy que publica FutbolFantasy en una página pública
// (futbolfantasy.com/analytics/mister/mercado), sin usar la sesión de Mister. Se usan solo si falla la
// lectura de Mister, emparejando cada jugador por nombre, puesto y equipo con los de pool/actual.
const URL = "https://www.futbolfantasy.com/analytics/mister/mercado";
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "Accept-Language": "es-ES,es;q=0.9"
};
const POS = { portero: 1, defensa: 2, centrocampista: 3, mediocampista: 3, delantero: 4 };
const decode = s => String(s || "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
export const norm = s => decode(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const tokens = s => norm(s).split(" ").filter(w => w.length > 1);

// Lee la tabla: [{ ffId, nombre, pos, equipo, valor, valorAnt }]
export async function fetchValoresFF() {
  const r = await fetch(URL, { headers: HEADERS, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`FutbolFantasy respondió ${r.status}`);
  const html = await r.text();
  const out = [];
  for (const t of html.split('<tr class="elemento_jugador').slice(1)) {
    const at = k => (t.match(new RegExp(`data-${k}="([^"]*)"`)) || [])[1];
    const valor = +at("valor"), valorAnt = +at("valor1");
    if (!Number.isFinite(valor) || valor <= 0) continue;
    out.push({
      ffId: at("id"), nombre: decode(at("nombre")), pos: POS[norm(at("posicion"))] || 0,
      equipo: decode((t.match(/<div class="player-equipo">[\s\S]*?alt="([^"]+)"/) || [])[1]),
      valor, valorAnt: Number.isFinite(valorAnt) && valorAnt > 0 ? valorAnt : valor,
      historia: [2, 3, 7].map(d => +at("valor" + d) || 0)
    });
  }
  return out;
}

// ¿Es el mismo equipo? Compara nombres normalizados («Real Sociedad» ~ «Real Sociedad de Fútbol», «Atlético» ~ «Atlético de Madrid»).
const mismoEquipo = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x) || tokens(x)[0] === tokens(y)[0]); };

// Empareja cada jugador de Mister con uno de FutbolFantasy: mismo puesto y equipo, y todos los trozos del
// nombre corto de Mister dentro del nombre completo de FutbolFantasy (o al revés). Si hay dudas, no empareja.
export function emparejarValores(pool, ff, nombreEquipo) {
  const parejas = new Map();
  for (const p of pool) {
    const tp = tokens(p.n);
    if (!tp.length) continue;
    const eq = nombreEquipo(p.eq);
    const cand = ff.filter(f => (!p.pos || !f.pos || f.pos === p.pos) && (!eq || mismoEquipo(eq, f.equipo)))
      .filter(f => { const tf = tokens(f.nombre); return tp.every(w => tf.includes(w)) || (tf.length && tf.every(w => tp.includes(w))); });
    if (cand.length === 1) { parejas.set(p.id, cand[0]); continue; }
    // Segunda oportunidad: el apellido (último trozo) dentro del nombre de FutbolFantasy, único en su equipo y puesto.
    const ap = tp[tp.length - 1];
    const porApellido = ff.filter(f => (!p.pos || f.pos === p.pos) && (!eq || mismoEquipo(eq, f.equipo)) && tokens(f.nombre).includes(ap));
    if (!cand.length && porApellido.length === 1) parejas.set(p.id, porApellido[0]);
  }
  return parejas;
}
