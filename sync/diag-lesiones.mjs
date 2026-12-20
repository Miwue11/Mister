// Diagnóstico de solo lectura: ¿cómo marca Mister a los lesionados y a los que están en duda?
// Pide la primera página de jugadores con el filtro «lesionados» y la lista completa y cuenta qué tipos de
// estado aparecen en `injury`. Imprime solo claves, tipos y textos de lesión (nunca nombres, ids, cookies ni tokens).
import { ajax } from "./lib/mister-client.mjs";

const PAGINA = { post: "players", offset: 0, order: 0, name: "", "filters[position]": 0, "filters[value_from]": 0, "filters[value_to]": 100000000, "filters[team]": 0, "filters[favs]": 0, "filters[owner]": 0, "filters[benched]": 0, "filters[stealable]": 0 };
const cuenta = (m, k) => m.set(k, (m.get(k) || 0) + 1);
const tapar = s => String(s).replace(/[A-Za-z0-9_\-.]{40,}/g, "***").slice(0, 80);

async function leer(lesionados) {
  const raw = await ajax("/ajax/sw/players", { ...PAGINA, "filters[injured]": lesionados });
  return raw?.data?.players || [];
}

const lesionados = await leer(1);
console.log(`Con filtro de lesionados: ${lesionados.length} jugadores en la primera página`);
const claves = new Map(), valores = new Map(), forma = new Map(), campos = new Map();
for (const p of lesionados) {
  cuenta(forma, Array.isArray(p.injury) ? `lista de ${p.injury.length}` : typeof p.injury);
  for (const k of Object.keys(p)) if (/injur|status|doubt|dud|suspen|sanc|available/i.test(k)) cuenta(campos, `${k}=${tapar(typeof p[k] === "object" ? JSON.stringify(p[k]) : p[k])}`);
  for (const i of Array.isArray(p.injury) ? p.injury : []) {
    for (const [k, v] of Object.entries(i || {})) { cuenta(claves, k); if (typeof v !== "object") cuenta(valores, `${k}=${tapar(v)}`); }
  }
}
console.log("forma de injury:", [...forma].map(([k, n]) => `${k} (${n})`).join(" · "));
console.log("claves dentro de injury:", [...claves].map(([k, n]) => `${k} (${n})`).join(", "));
console.log("valores más repetidos en injury:"); [...valores].sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([k, n]) => console.log(`  ${k} ×${n}`));
console.log("otros campos de estado del jugador:"); [...campos].sort((a, b) => b[1] - a[1]).slice(0, 20).forEach(([k, n]) => console.log(`  ${k} ×${n}`));
