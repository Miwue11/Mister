// Diagnóstico de solo lectura: imprime la ESTRUCTURA de respuestas de Mister (nunca tokens ni cookies).
import { ajax, getHtml, unwrap } from "./lib/mister-client.mjs";

const clean = s => String(s).replace(/[A-Za-z0-9_-]{32,}/g, "«token»");
const shape = (o, depth = 0, max = 2) => {
  if (o === null || typeof o !== "object") return typeof o === "string" ? JSON.stringify(clean(o).slice(0, 40)) : String(o);
  if (depth >= max) return Array.isArray(o) ? `[${o.length}]` : `{${Object.keys(o).length}}`;
  if (Array.isArray(o)) return `[${o.length}: ${o.length ? shape(o[0], depth + 1, max) : ""}]`;
  return "{" + Object.entries(o).slice(0, 40).map(([k, v]) => `${k}:${shape(v, depth + 1, max)}`).join(", ") + "}";
};
const grepKeys = (html, words) => {
  const out = new Set();
  for (const w of words) for (const m of html.matchAll(new RegExp(`.{0,90}${w}.{0,90}`, "gi"))) out.add(clean(m[0].replace(/\s+/g, " ")));
  return [...out].slice(0, 40);
};

const feed = await getHtml("/feed");
const gwId = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
console.log("gwId", gwId);
console.log("FEED líneas premio:\n" + grepKeys(feed, ["ideal", "premio", "bonus", "recompensa", "ganado", "reward", "prize"]).join("\n"));
const cfg = (feed.match(/_FG_cfg\s*=\s*\{[\s\S]{0,6000}?\};/) || [""])[0];
console.log("CFG claves:", clean(cfg.replace(/auth["']?\s*:\s*["'][^"']+["']/, "auth:«x»")).slice(0, 2500));
const comm = (feed.match(/_FG_community\s*=\s*\{[\s\S]{0,6000}?\};/) || [""])[0];
console.log("COMMUNITY:", clean(comm).slice(0, 3000));

const gw = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gwId }));
console.log("GW claves:", shape(gw, 0, 1));
for (const k of Object.keys(gw)) if (!["games", "players"].includes(k)) console.log("GW", k, "=", shape(gw[k], 0, 3).slice(0, 1500));

const prev = String(Number(gwId) - 1);
const gwPrev = unwrap(await ajax("/ajax/sw/gameweek", { post: "gameweek", id: prev }));
console.log("GW anterior claves:", shape(gwPrev, 0, 1), "status", shape(gwPrev.gameweekStatus, 0, 2));
for (const k of Object.keys(gwPrev)) if (!["games", "players"].includes(k)) console.log("GWprev", k, "=", shape(gwPrev[k], 0, 3).slice(0, 1500));

for (const path of ["/gameweek", "/feed?type=gameweek", "/ideal", "/rankings", "/standings"]) {
  try {
    const h = await getHtml(path);
    console.log(`HTML ${path}: ${h.length} bytes`);
    console.log(grepKeys(h, ["ideal", "premio", "bonus", "ganad", "€ por punto", "por punto"]).join("\n"));
  } catch (e) { console.log(`HTML ${path}: ${e.message}`); }
}

for (const [p, d] of [
  ["/ajax/sw/rankings", { post: "rankings" }],
  ["/ajax/sw/feed", { post: "feed" }],
  ["/ajax/sw/gameweek-ideal", { post: "gameweek-ideal", id: prev }],
  ["/ajax/sw/standings", { post: "standings" }],
  ["/ajax/community-info", {}],
  ["/ajax/sw/community", { post: "community" }]
]) {
  try { const r = unwrap(await ajax(p, d)); console.log("AJAX", p, shape(r, 0, 2).slice(0, 2000)); }
  catch (e) { console.log("AJAX", p, e.message); }
}
