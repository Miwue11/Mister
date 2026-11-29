// Diagnóstico de solo lectura: ficha de un jugador en Mister.
import { getHtml, ajax, unwrap } from "./lib/mister-client.mjs";
const shape = (o, d = 0, max = 3) => {
  if (o === null || typeof o !== "object") return typeof o === "string" ? JSON.stringify(o.replace(/https?:\/\/\S+/g, "url").slice(0, 30)) : String(o);
  if (d >= max) return Array.isArray(o) ? `[${o.length}]` : `{${Object.keys(o).length}}`;
  if (Array.isArray(o)) return `[${o.length}: ${o.length ? shape(o[0], d + 1, max) : ""}]`;
  return "{" + Object.entries(o).slice(0, 45).map(([k, v]) => `${k}:${shape(v, d + 1, max)}`).join(", ") + "}";
};
await getHtml("/feed");
const id = 29167; // Á. Fortuño
for (const [p, data] of [["/ajax/sw/players", { post: "players", id }], ["/ajax/sw/player", { post: "player", id }], ["/ajax/sw/players", { post: "player", id }]]) {
  try { const r = unwrap(await ajax(p, data)); console.log("OK", p, JSON.stringify(data), shape(r).slice(0, 4000)); }
  catch (e) { console.log("NO", p, JSON.stringify(data), e.message); }
}
try { const h = await getHtml(`/players/${id}`); console.log("HTML /players/id", h.length, (h.match(/_FG_data[\s\S]{0,300}/) || [""])[0].replace(/\s+/g, " ")); } catch (e) { console.log("HTML", e.message); }
