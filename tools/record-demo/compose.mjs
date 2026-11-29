// Side by side: the patient's point of view and the family member's, on the same clock.
// usage: node compose.mjs <outDir>
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ffmpeg = require("ffmpeg-static");
const here = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1"));
const base = here;
const out = process.argv[2] || path.join(base, "out-compare");
fs.mkdirSync(out, { recursive: true });
const patient = path.join(base, "out-patient", "purna-patient-pov.mp4");
const family = path.join(base, "out-family", "purna-family-pov.mp4");
const font = "C\\:/Windows/Fonts/segoeui.ttf";
const W = 640, H = 640, HEAD = 64;
const filter = [
  `[0:v]scale=${W}:${H},pad=${W}:${H + HEAD}:0:${HEAD}:color=0x14110d,drawtext=fontfile='${font}':text='What the patient sees':fontcolor=0xffd6a0:fontsize=30:x=(w-text_w)/2:y=16[a]`,
  `[1:v]scale=${W}:${H},pad=${W}:${H + HEAD}:0:${HEAD}:color=0x14110d,drawtext=fontfile='${font}':text='What the family sees':fontcolor=0xffd6a0:fontsize=30:x=(w-text_w)/2:y=16[b]`,
  `[a][b]hstack=inputs=2[v]`,
].join(";");
const mp4 = path.join(out, "purna-patient-and-family-pov.mp4");
let r = spawnSync(ffmpeg, ["-y", "-i", patient, "-i", family, "-filter_complex", filter, "-map", "[v]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", mp4], { encoding: "utf8" });
console.log("compare mp4 exit", r.status, mp4);
if (r.status !== 0) console.log(r.stderr.slice(-600));
const gif = path.join(out, "purna-patient-and-family-pov.gif");
r = spawnSync(ffmpeg, ["-y", "-i", mp4, "-vf", "fps=10,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse", gif], { encoding: "utf8" });
console.log("compare gif exit", r.status, gif);
