// Builds src/data/worlddots.json, the dotted world map in the "asked" scene: one dot per grid point on land.
// Data: Natural Earth land, 50 m (public domain), through the world-atlas package. Run once; the JSON is committed.
//   npm i --no-save world-atlas@2 topojson-client@3 d3-geo@3 && node scripts/worlddots.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";
const require = createRequire(import.meta.url);
const topo = JSON.parse(fs.readFileSync(require.resolve("world-atlas/land-50m.json"), "utf8"));
const land = feature(topo, topo.objects.land);
const LON = [-170, 190], LAT = [-56, 76], STEP = 2.0;   // equirectangular; rows offset by half a step
const dots = [];
let row = 0;
for (let lat = LAT[1]; lat >= LAT[0]; lat -= STEP * 0.866, row++) {
  for (let lon = LON[0] + (row % 2 ? STEP / 2 : 0); lon <= LON[1]; lon += STEP) {
    const L = lon > 180 ? lon - 360 : lon;
    if (geoContains(land, [L, lat])) dots.push([+((lon - LON[0]) / (LON[1] - LON[0])).toFixed(4), +((LAT[1] - lat) / (LAT[1] - LAT[0])).toFixed(4)]);
  }
}
const out = new URL("../src/data/worlddots.json", import.meta.url);
fs.writeFileSync(out, JSON.stringify({ source: "Natural Earth land 50m (world-atlas), equirectangular", lon: LON, lat: LAT, step: STEP, dots }) + "\n");
console.log(dots.length, "dots");
