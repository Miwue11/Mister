import { getHtml } from "./lib/mister-client.mjs";
const t = await (await fetch("https://app-mister.mundodeportivo.com/file/forge-app/9df2e7a3/app/dist/js/views/feed.functions.js")).text();
console.log(t);
const f = await (await fetch("https://app-mister.mundodeportivo.com/file/forge-app/9df2e7a3/app/dist/js/functions.js")).text();
const i = f.indexOf("function ajax("); console.log(f.slice(Math.max(0, f.search(/function (ajax|api|request)\w*\(/)), 0) + 0 || 0, 0));
for (const m of f.matchAll(/function (\w*(?:ajax|Ajax|api|Api)\w*)\s*\([^)]*\)\s*\{[\s\S]{0,700}/g)) console.log("----", m[0].slice(0, 700));
