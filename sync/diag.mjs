import { getHtml, ajax, unwrap } from "./lib/mister-client.mjs";
await getHtml("/feed");
const r = unwrap(await ajax("/ajax/sw/players", { post: "players", id: 29167 }));
const s = x => JSON.stringify(x).replace(/https?:\/\/[^"]+/g, "url");
console.log("points[12]", s(r.points[12])); console.log("points[13]", s(r.points[13])); console.log("points[0]", s(r.points[0]));
console.log("chart", s(r.values_chart.points.slice(-3)), s(r.values_chart.points[0]));
console.log("values", s(r.values)); console.log("owners0", s(r.owners[0])); console.log("next", s(r.next_match));
console.log("bio", s(r.player.bio), "injury", s(r.player.injury));
