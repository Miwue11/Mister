// Diagnóstico de solo lectura: ¿qué ligas de Mister ve esta sesión y qué sistema de puntuación tiene cada una?
// Sin cookies ni tokens. Solo se imprime el nombre de una liga si parece de las de prueba (Marca, AS, MD, SofaScore, Mixto).
import { getHtml } from "./lib/mister-client.mjs";

const html = await getHtml("/feed");
console.log(`/feed: ${html.length} caracteres`);
const ids = [...new Set([...html.matchAll(/id_community=(\d+)/g)].map(m => m[1]))];
console.log(`ids de liga en el HTML: ${ids.join(", ") || "ninguno"}`);
const mostrar = n => (/marca|\bas\b|\bmd\b|mundo|sofa|mixto|cronista/i.test(n) ? n : "(otra liga)");
for (const m of html.matchAll(/id_community=(\d+)[^>]*>([^<]{1,60})</g)) console.log(`  liga ${m[1]}: ${mostrar(m[2].trim())}`);
for (const k of ["communit", "scoring", "league"]) {
  const idx = [...html.matchAll(new RegExp(k, "gi"))].length;
  console.log(`menciones de «${k}»: ${idx}`);
}
const cfg = html.match(/_FG_cfg\s*=\s*\{[\s\S]{0,3000}?\}/);
if (cfg) console.log("_FG_cfg claves:", [...cfg[0].matchAll(/["']?(\w+)["']?\s*:/g)].map(m => m[1]).filter(k => !/auth|token/i.test(k)).join(","));
