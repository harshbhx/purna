// Frame-accurate recorder for the Purna demo in the Lens Studio Preview (see README.md in this folder).
// usage: node rec.mjs <patient|family> [--mode session|intro] [--fps 10] [--size 960] [--end 46] [--out <dir>] [--test 3,12,20]
// The Lens takes its clock from the camera's x (fraction), so each frame is rendered at an exact time.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const here = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1"));

const args = process.argv.slice(2);
const pov = args[0] || "patient";
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const FPS = Number(opt("fps", 10));
const END = Number(opt("end", 46));
const MODE = opt("mode", "session");
const SIZE = Number(opt("size", 960)); // longest side of each frame in pixels (the Preview panel is 1590)
const OUT = opt("out", path.join(here, "out-" + pov));
const TEST = opt("test", "");
const CAM = opt("cam", "95,48,125").split(",").map(Number);
const LOOK = opt("look", "-2,-30,-30").split(",").map(Number);
const proj = path.resolve(here, "../../.mcp.json"); // Lens Studio writes this file (token and port); it is gitignored
const cfg = JSON.parse(fs.readFileSync(proj, "utf8")).mcpServers["lens-studio"];
const H = { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: cfg.headers.Authorization };
let sid = null, rid = 10;
async function rpc(body) {
  const r = await fetch(cfg.url, { method: "POST", headers: sid ? { ...H, "mcp-session-id": sid } : H, body: JSON.stringify(body) });
  const t = await r.text();
  if (!sid && r.headers.get("mcp-session-id")) sid = r.headers.get("mcp-session-id");
  return t.includes("data:") ? JSON.parse(t.split("data:").pop().trim()) : (t ? JSON.parse(t) : {});
}
await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "purna-recorder", version: "1" } } });
await rpc({ jsonrpc: "2.0", method: "notifications/initialized" });
async function call(name, a) {
  const j = await rpc({ jsonrpc: "2.0", id: rid++, method: "tools/call", params: { name, arguments: a } });
  return j.result ?? j;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (res) => (res.content || []).filter((p) => p.type === "text").map((p) => p.text).join("\n");

// ---- the head path, identical to DemoDirector.yawAt ----
const sm = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
let S = null;
// eased between the keyframes [seconds, degrees] that DemoDirector prints in its schedule line
const yawAt = (t) => {
  const K = S.yawKeys;
  if (!K || !K.length || t <= K[0][0]) return K && K.length ? K[0][1] : 0;
  for (let k = 1; k < K.length; k++) if (t < K[k][0]) return K[k - 1][1] + (K[k][1] - K[k - 1][1]) * sm((t - K[k - 1][0]) / Math.max(1e-6, K[k][0] - K[k - 1][0]));
  return K[K.length - 1][1];
};

function pose(t) {
  if (pov === "patient") {
    const yaw = (yawAt(t) * Math.PI) / 180, pitch = (-18 * Math.PI) / 180;
    const p = { x: 0.5 + t * 0.01, y: 0, z: 0 };
    const f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    return { p, look: { x: p.x + f[0] * 100, y: p.y + f[1] * 100, z: p.z + f[2] * 100 } };
  }
  // family: seated to the patient's right and behind, looking at the table and the person together
  const p = { x: CAM[0] + 0.5 + t * 0.01, y: CAM[1], z: CAM[2] };
  return { p, look: { x: LOOK[0], y: LOOK[1], z: LOOK[2] } };
}

async function setPose(t) {
  const { p, look } = pose(t);
  await call("MovePreviewCamera", { action: "setPosition", commands: [
    { action: "setPosition", x: p.x, y: p.y, z: p.z },
    { action: "lookAt", x: look.x, y: look.y, z: look.z },
  ] });
}
async function grab(file) {
  const res = await call("CapturePanelScreenshotTool", { pluginId: "Snap.Plugin.Gui.PreviewPanel", maxDimension: SIZE });
  const img = (res.content || []).find((p) => p.type === "image");
  if (!img) throw new Error("no image: " + text(res).slice(0, 200));
  fs.writeFileSync(file, Buffer.from(img.data, "base64"));
}

// ---- set up the Lens for recording ----
fs.mkdirSync(OUT, { recursive: true });
const base = pov === "patient" ? 0 : CAM[0];
await call("MovePreviewCamera", { action: "setPosition", x: base + 0.5, y: pov === "patient" ? 0 : CAM[1], z: pov === "patient" ? 0 : CAM[2] });
const mod = { "@component:Purna/PurnaController": { clockFromCamera: true, neglect: 0, familyView: false, share: false, endpoint: "https://127.0.0.1:9/api/v1/sessions" },
              "@component:Demo/DemoDirector": { pov, autoRun: true, mode: MODE }, "@sceneObject:Demo": { enabled: true }, "@sceneObject:Debug": { enabled: false } };
console.log("setup:", text(await call("VirtualScene", { command: "apply", instructions: { modify: mod } })).slice(0, 120));
await sleep(12000);
await call("RunAndCollectLogsTool", { mode: "refresh", settleMinMs: 4000, settleMaxMs: 8000, settleQuietMs: 3000, timeoutMs: 10000 });
await sleep(1500);
const tail = text(await call("RunAndCollectLogsTool", { mode: "tail", tailBytes: 600000 }));
const all = [...tail.matchAll(/\[Demo\] schedule (\{[^}]*\})/g)]; // the log keeps earlier runs: take the newest
const m = all.length ? all[all.length - 1] : null;
if (!m) { console.log("no schedule in logs; tail:", tail.slice(-400)); process.exit(1); }
S = JSON.parse(m[1].replace(/\\"/g, "\""));
console.log("schedule", JSON.stringify(S));

if (TEST) {
  for (const t of TEST.split(",").map(Number)) {
    await setPose(t); await sleep(500); await setPose(t); await sleep(300);
    await grab(path.join(OUT, "test-" + pov + "-" + String(t).replace(".", "_") + ".jpg"));
    console.log("test frame", t);
  }
  process.exit(0);
}

// ---- the frame loop ----
const N = Math.round(Math.min(END, S.endAt) * FPS);
const t0 = Date.now();
for (let f = 0; f <= N; f++) {
  const t = f / FPS;
  await setPose(t);
  await sleep(140);
  await grab(path.join(OUT, "f" + String(f).padStart(5, "0") + ".jpg"));
  if (f % 25 === 0) console.log(`frame ${f}/${N}  t=${t.toFixed(1)}s  ${(((Date.now() - t0) / 1000) / (f + 1)).toFixed(2)} s/frame`);
}
// ---- encode ----
const ffmpeg = require("ffmpeg-static");
const mp4 = path.join(OUT, `purna-${pov}-${MODE}.mp4`);
let r = spawnSync(ffmpeg, ["-y", "-framerate", String(FPS), "-i", path.join(OUT, "f%05d.jpg"), "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", mp4], { encoding: "utf8" });
console.log("mp4 exit", r.status, mp4);
const gif = path.join(OUT, `purna-${pov}-${MODE}.gif`);
r = spawnSync(ffmpeg, ["-y", "-framerate", String(FPS), "-i", path.join(OUT, "f%05d.jpg"), "-vf", "scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse", gif], { encoding: "utf8" });
console.log("gif exit", r.status, gif);
