// Diagnóstico de solo lectura: cómo carga Mister más tarjetas del feed.
import { getHtml, ajax } from "./lib/mister-client.mjs";
const base = "https://app-mister.mundodeportivo.com/file/forge-app/9df2e7a3/app/dist/js/";
for (const f of ["views/feed.js", "views/feed.functions.js", "functions.js"]) {
  const r = await fetch(base + f); const t = await r.text();
  console.log(`== ${f} ${r.status} ${t.length}`);
  for (const m of t.matchAll(/.{0,120}(?:\/ajax\/|"feed|'feed|more|offset|lastId|last_id).{0,120}/g)) console.log("  ", m[0].replace(/\s+/g, " ").slice(0, 250));
}
await getHtml("/feed");
for (const [p, d] of [["/ajax/feed", { post: "feed" }], ["/ajax/sw/feed", {}], ["/ajax/more", { post: "feed" }], ["/ajax/feed/more", {}]]) {
  try { const r = await ajax(p, d); console.log("OK", p, JSON.stringify(r).slice(0, 300)); } catch (e) { console.log("NO", p, e.message); }
}
