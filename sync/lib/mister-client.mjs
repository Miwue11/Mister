// Cliente de solo lectura para la web de Mister (endpoints internos con la sesión de una cuenta).
export const BASE = "https://mister.mundodeportivo.com";
const COOKIE = (process.env.MISTER_COOKIE || "").trim();
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
let xAuth = (process.env.MISTER_X_AUTH || "").trim();

export const sleep = ms => new Promise(r => setTimeout(r, ms));

// Mister a veces responde un error de servidor (502/503/504) o corta la conexión durante unos segundos:
// se repite la petición hasta 3 veces, esperando 3 s y 6 s, antes de dar el fallo por bueno.
export async function pedir(url, opciones, intentos = 3) {
  for (let i = 1; ; i++) {
    let r = null, fallo = null;
    try { r = await fetch(url, opciones); } catch (e) { fallo = e; }
    if (r && r.status < 500) return r;
    if (i >= intentos) { if (r) return r; throw fallo; }
    await sleep(3000 * i);
  }
}
export const hasCookie = () => !!COOKIE;

function headers(extra = {}) {
  const h = { "User-Agent": UA, Origin: BASE, Referer: BASE + "/feed", Cookie: COOKIE, ...extra };
  if (xAuth) h["x-auth"] = xAuth;
  return h;
}

export async function getHtml(path) {
  const r = await pedir(BASE + path, { headers: headers({ Accept: "text/html,*/*" }), redirect: "manual" });
  if (r.status >= 300 && r.status < 400) throw new Error(`SESION: ${path} redirige a ${r.headers.get("location") || "?"} (la sesión ha caducado)`);
  if (!r.ok) throw new Error(`${path} → HTTP ${r.status}`);
  const html = await r.text();
  const m = html.match(/_FG_cfg\s*=\s*\{[\s\S]{0,4000}?["']?auth["']?\s*:\s*["']([^"']+)["']/);
  if (m) xAuth = m[1];
  return html;
}

export async function ajax(path, data = {}) {
  const body = new URLSearchParams(Object.entries(data).map(([k, v]) => [k, String(v)]));
  for (let i = 0; i < 2; i++) {
    const r = await pedir(BASE + path, {
      method: "POST", body,
      headers: headers({ Accept: "*/*", "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest" })
    });
    if (r.status === 401 && i === 0) { await getHtml("/team"); continue; }
    if (r.status === 429) { await sleep(5000); continue; }
    if (!r.ok) throw new Error(`${path} → HTTP ${r.status}`);
    const t = await r.text();
    if (!t) return {};
    try { return JSON.parse(t); } catch { throw new Error(`${path} no devolvió JSON (¿sesión caducada?)`); }
  }
  throw new Error(`${path} → sin respuesta válida`);
}

// Devuelve data si la respuesta viene envuelta en { data }.
export const unwrap = raw => (raw && typeof raw.data === "object" ? raw.data : raw);
