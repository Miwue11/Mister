// Diagnóstico: ¿responde la API pública de SofaScore desde GitHub Actions?
const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", Accept: "application/json", Referer: "https://www.sofascore.com/", Origin: "https://www.sofascore.com" };
const get = async u => { const r = await fetch(u, { headers: H }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t: t.slice(0, 200) }; };
const day = new Date().toISOString().slice(0, 10);
const ev = await get(`https://api.sofascore.com/api/v1/sport/football/scheduled-events/${day}`);
console.log("scheduled", ev.s, ev.j ? "" : ev.t);
const liga = (ev.j?.events || []).filter(e => e.tournament?.uniqueTournament?.id === 8);
for (const e of liga) console.log(e.id, e.homeTeam.name, "-", e.awayTeam.name, e.status?.type, e.homeScore?.current, e.awayScore?.current, e.status?.description);
const live = liga.find(e => e.status?.type === "inprogress") || liga.find(e => e.status?.type === "finished");
if (live) {
  const l = await get(`https://api.sofascore.com/api/v1/event/${live.id}/lineups`);
  console.log("lineups", l.s, l.j ? "" : l.t);
  for (const side of ["home", "away"]) for (const p of (l.j?.[side]?.players || []).slice(0, 14))
    console.log(side, p.player?.name, p.position, p.substitute ? "sub" : "", p.statistics?.rating, p.statistics?.minutesPlayed, p.statistics?.goals || "");
  const inc = await get(`https://api.sofascore.com/api/v1/event/${live.id}/incidents`);
  console.log("incidents", inc.s, (inc.j?.incidents || []).map(i => `${i.incidentType}/${i.incidentClass || ""} ${i.time}' ${i.player?.name || ""}`).join(" | "));
}
