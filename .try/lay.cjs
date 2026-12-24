// Lays an old browser's fingerprints over today's: node lay.cjs <today's folder> <the old one's folder> <out.json>
const fs = require("fs"), path = require("path"), zlib = require("zlib"), [ref, old, out] = process.argv.slice(2);
const read = (f) => { const m = new Map(); for (const e of JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString())) m.set(e[0], e); return m; };
const far = (a, b) => { if (a === b) return false; if (a === "-" || b === "-" || a === "url" || b === "url") return true; const x = a.split(",").map(Number), y = b.split(",").map(Number); if (Math.abs(x[3] - y[3]) > 14) return true; if (x[3] < 6 && y[3] < 6) return false; return x.slice(0, 3).some((v, i) => Math.abs(v - y[i]) > 14); };
const found = {}, per = {};
const put = (file, what, e, was, is) => { const k = what + " | " + e[1].replace(/#.*/, "") + (e[1].includes("#") ? e[1].slice(e[1].indexOf("#")) : "") + " | " + e[2]; const f = (found[k] = found[k] || { what, el: e[1], cls: e[2], n: 0, on: [], was, is, text: e[3] }); f.n++; if (f.on.length < 5 && !f.on.includes(file)) f.on.push(file); per[file] = per[file] || {}; per[file][what] = (per[file][what] || 0) + 1; };
for (const f of fs.readdirSync(old).filter((x) => x.endsWith(".json.gz"))) {
  if (!fs.existsSync(path.join(ref, f))) continue;
  const now = read(path.join(ref, f)), was = read(path.join(old, f)), file = f.replace(".json.gz", "");
  let gone = 0; for (const k of now.keys()) if (!was.has(k)) gone++;
  if (gone > 5) { per[file] = per[file] || {}; per[file].gone = gone; }
  for (const [k, o] of was) {
    const n = now.get(k); if (!n || n[1] !== o[1]) continue;
    const seen = n[6] > 0 && n[7] > 0, up = k.slice(0, k.lastIndexOf(".")), po = was.get(up), pn = now.get(up);
    if (n[15] !== o[15]) { put(file, "display", o, o[15], n[15]); continue; }
    if (!seen && !(o[6] > 0 && o[7] > 0)) continue;
    if (n[16] !== o[16]) put(file, "visibility", o, o[16], n[16]);
    if (Math.abs(n[14] - o[14]) > 0.06) put(file, "opacity", o, o[14], n[14]);
    if (far(o[8], n[8])) put(file, "background", o, o[8], n[8]);
    if (!!o[9] !== !!n[9]) put(file, "picture behind", o, o[9], n[9]);
    if (n[3] && far(o[10], n[10])) put(file, "colour", o, o[10], n[10]);
    if (o[11] !== n[11]) { const a = o[11].split(" "), b = n[11].split(" "); if (!o[11] || !n[11] || Math.abs(a[0] - b[0]) > 0.6 || far(a[1], b[1])) put(file, "border", o, o[11], n[11]); }
    if (n[12] && far(o[12], n[12]) && /^(path|circle|rect|ellipse|polygon|text|tspan|g|use|line|polyline)/.test(o[1])) put(file, "fill", o, o[12], n[12]);
    if (n[13] && far(o[13], n[13])) put(file, "stroke", o, o[13], n[13]);
    if (n[17] !== o[17]) put(file, "position", o, o[17], n[17]);
    const big = (a, b) => Math.abs(a - b) > Math.max(10, 0.1 * Math.max(a, b));
    if (big(o[6], n[6]) && !(po && pn && big(po[6], pn[6]))) put(file, "width", o, o[6], n[6]);
    if (big(o[7], n[7]) && !(po && pn && big(po[7], pn[7]))) put(file, "height", o, o[7], n[7]);
    if (po && pn && Math.abs((o[4] - po[4]) - (n[4] - pn[4])) > 12 && !(big(po[6], pn[6]))) put(file, "sideways", o, o[4] - po[4], n[4] - pn[4]);
  }
}
const list = Object.values(found).sort((a, b) => b.on.length - a.on.length || b.n - a.n);
fs.writeFileSync(out, JSON.stringify({ per, list: list.slice(0, 700) }, null, 1));
const all = {}; for (const f of list) all[f.what] = (all[f.what] || 0) + f.n; console.log(path.basename(old), JSON.stringify(all));
