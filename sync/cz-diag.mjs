const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "es-ES,es;q=0.9" };
const t = await (await fetch("https://www.comuniazo.com/comunio-apuestas/puntos", { headers: H })).text();
const i = t.indexOf("Lamine Yamal");
console.log(t.slice(i - 3000, i + 600).replace(/\s+/g, " "));
const j = t.indexOf("Puntos provisionales"); console.log("PROV", j, t.slice(j - 1500, j + 300).replace(/\s+/g, " "));
