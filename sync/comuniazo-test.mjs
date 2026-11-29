// Prueba: ¿se puede leer Comuniazo desde GitHub Actions?
const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "es-ES,es;q=0.9" };
for (const u of ["https://www.comuniazo.com/comunio-apuestas/puntos", "https://www.comuniazo.com/laliga/5452/deportivo-barcelona"]) {
  const r = await fetch(u, { headers: H });
  const t = await r.text();
  const txt = t.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  console.log(u, r.status, t.length, /Yamal/.test(t) ? "con jugadores" : "sin jugadores");
  const i = txt.indexOf("Yamal"); if (i >= 0) console.log("  ...", txt.slice(Math.max(0, i - 120), i + 120));
  console.log("  scripts/api:", [...new Set([...t.matchAll(/["'](\/(?:api|ajax)[^"']{0,60})["']/g)].map(m => m[1]))].slice(0, 10).join(" "));
}
