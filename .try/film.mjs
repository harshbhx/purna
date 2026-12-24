// The first two and a half seconds of the home page, frame by frame, as a computer without a graphics chip shows them. film.mjs <name> <address>
import { mkdirSync, writeFileSync } from "node:fs";
import { OUT, device, open } from "./lib.mjs";
const [name, url, w = "1366", h = "650", net = ""] = process.argv.slice(2), out = `${OUT}/film-${name}`; mkdirSync(out, { recursive: true });
const b = await open(), c = await device(b, { w: Number(w), h: Number(h), motion: true }), p = await c.newPage(), s = await c.newCDPSession(p);
if (net) { await s.send("Network.enable"); await s.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await s.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
const frames = []; let t0 = 0; s.on("Page.screencastFrame", (f) => { frames.push({ at: f.metadata.timestamp * 1000 - t0, data: f.data }); void s.send("Page.screencastFrameAck", { sessionId: f.sessionId }); });
await s.send("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: 700, maxHeight: 700, everyNthFrame: 1 }); t0 = Date.now();
await p.goto(url, { waitUntil: "commit" }); await p.waitForTimeout(net === "all" ? 6000 : net ? 9000 : 3500); await s.send("Page.stopScreencast");
let last = -1e9, n = 0; for (const f of frames) { if (f.at - last < (net === "all" ? 0 : net ? 250 : 60)) continue; last = f.at; writeFileSync(`${out}/${String(++n).padStart(2, "0")}-${Math.round(f.at)}ms.jpg`, Buffer.from(f.data, "base64")); }
console.log(name, "frames", frames.length, "kept", n, frames.map((f) => Math.round(f.at)).slice(0, 60).join(" ")); await b.close();
