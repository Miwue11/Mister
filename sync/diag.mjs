const t = await (await fetch("https://app-mister.mundodeportivo.com/file/forge-app/9df2e7a3/app/dist/js/views/feed.functions.js")).text();
console.log(t);
const f = await (await fetch("https://app-mister.mundodeportivo.com/file/forge-app/9df2e7a3/app/dist/js/functions.js")).text();
for (const m of f.matchAll(/function (\w*(?:ajax|Ajax|api|Api)\w*)\s*\([^)]*\)\s*\{[\s\S]{0,600}/g)) console.log("----", m[0].slice(0, 600));
