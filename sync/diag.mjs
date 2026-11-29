// Diagnóstico de solo lectura: tarjetas de fin de jornada del feed de Mister.
import { getHtml } from "./lib/mister-client.mjs";
const clean = s => String(s).replace(/[A-Za-z0-9_\-]{32,}/g, "«token»").replace(/\s+/g, " ");
const feed = await getHtml("/feed");
const parts = feed.split(/(?=<div class="card card-)/);
for (const p of parts) {
  const type = (p.match(/^<div class="card card-([a-z_]+)/) || [])[1];
  if (!["gameweek_end", "payment", "gameweek_start"].includes(type)) continue;
  const html = p.slice(0, 20000);
  const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "\n").split("\n").map(s => s.trim()).filter(Boolean);
  console.log(`== ${type} ==\n` + clean(text.join(" ¦ ")).slice(0, 3500));
  if (type === "gameweek_end") console.log("HTML clases:", clean([...new Set([...html.matchAll(/class="([^"]+)"/g)].map(m => m[1]))].join(" | ")).slice(0, 1500), "\nattrs data-:", clean([...new Set([...html.matchAll(/data-[a-z-]+="[^"]{0,60}"/g)].map(m => m[0]))].join(" ")).slice(0, 800));
}
