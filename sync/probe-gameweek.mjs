// Diagnóstico temporal: estructura de la jornada en Mister (no imprime tokens).
const BASE = "https://mister.mundodeportivo.com";
const COOKIE = process.env.MISTER_COOKIE || "";
let xAuth = "";
const H = () => ({ "User-Agent": "Mozilla/5.0 Chrome/131", Cookie: COOKIE, Origin: BASE, Referer: BASE + "/feed", ...(xAuth ? { "x-auth": xAuth } : {}) });
const html = async p => { const t = await (await fetch(BASE + p, { headers: H() })).text(); const m = t.match(/_FG_cfg\s*=\s*\{[\s\S]{0,4000}?["']?auth["']?\s*:\s*["']([^"']+)["']/); if (m) xAuth = m[1]; return t; };
const ajax = async (p, data) => { const r = await fetch(BASE + p, { method: "POST", body: new URLSearchParams(data), headers: { ...H(), "X-Requested-With": "XMLHttpRequest", "Content-Type": "application/x-www-form-urlencoded" } }); return r.json().catch(() => ({ status: r.status })); };
const shape = (v, d = 0) => { if (d > 3) return typeof v; if (Array.isArray(v)) return v.length ? [shape(v[0], d + 1), `len=${v.length}`] : []; if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v).slice(0, 25)) o[k] = shape(v[k], d + 1); return o; } return typeof v === "string" ? `str:${v.slice(0, 30)}` : v; };
const out = (label, v) => console.log("PROBE", label, JSON.stringify(v).slice(0, 3500));
const feed = await html("/feed");
const gw = (feed.match(/data-sw="gameweek\/(\d+)"/) || [])[1];
out("gw id", gw);
const g = await ajax("/ajax/sw/gameweek", { post: "gameweek", id: gw });
const d = g.data || g;
out("top keys", Object.keys(d));
for (const k of Object.keys(d)) out("shape " + k, shape(d[k]));
const st = await html("/standings");
out("standings gameweek markers", [...new Set([...st.matchAll(/data-sw="([^"]+)"/g)].map(m => m[1]))].slice(0, 30));
out("standings tabs", [...new Set([...st.matchAll(/class="(tab[^"]*|[^"]*gameweek[^"]*)"/g)].map(m => m[1]))].slice(0, 20));
const user = (st.match(/href=["'](users\/\d+\/[^"']+)["']/) || [])[1];
if (user) {
  const u = await html("/" + user);
  out("user data-sw", [...new Set([...u.matchAll(/data-sw="([^"]+)"/g)].map(m => m[1]))].slice(0, 30));
  out("user classes lineup", [...new Set([...u.matchAll(/class="([^"]*(lineup|gameweek|points)[^"]*)"/g)].map(m => m[1]))].slice(0, 30));
  const uid = (user.match(/users\/(\d+)/) || [])[1];
  for (const p of [["/ajax/sw/users", { post: "users", id: uid, gameweek: gw }], ["/ajax/sw/user", { post: "user", id: uid }], ["/ajax/sw/gameweek", { post: "gameweek", id: gw, id_user: uid }]]) {
    const r = await ajax(p[0], p[1]); out("try " + p[0] + JSON.stringify(p[1]), shape(r.data || r));
  }
}
