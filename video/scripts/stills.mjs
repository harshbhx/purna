// Stills for checking: node scripts/stills.mjs hook:200 title:90 ...  (scene:frame within the scene)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
const browserExecutable = process.env.PURNA_CHROME || null;
for (const arg of process.argv.slice(2)) {
  const [id, f] = arg.split(":");
  const composition = await selectComposition({ serveUrl, id: `S-${id}`, inputProps: { id }, browserExecutable });
  const frame = Math.min(Number(f), composition.durationInFrames - 1);
  await renderStill({ composition, serveUrl, output: path.join(root, `out/st-${id}-${frame}.png`), frame, inputProps: { id }, browserExecutable });
  console.log("still", id, frame);
}
