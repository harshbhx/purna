// The table a round is dealt, worked out here with Purna's own engine (Assets/Scripts/Core), so the tests know which lamps are
// whole before anybody looks. The engine is written for Lens Studio's compiler, so it's bundled first for Node to read.
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSync } from "esbuild";
import type { Item, Settings } from "../../../Assets/Scripts/Core/PurnaTypes";

const here = dirname(fileURLToPath(import.meta.url)), out = resolve(here, `../../.tmp/headsets/core-${process.pid}.mjs`);
mkdirSync(dirname(out), { recursive: true });
buildSync({ entryPoints: [resolve(here, "../../../Assets/Scripts/Core/PurnaEngine.ts")], bundle: true, format: "esm", platform: "neutral", outfile: out, logLevel: "error" });
const { PurnaEngine } = (await import(pathToFileURL(out).href)) as { PurnaEngine: new (s: Partial<Settings>) => { items: (space: "near") => Item[] } };

export type { Item };
/** What lies on the table for a seed: `x` and `u` in centimetres from its middle, right and toward the person. */
export const dealt = (seed: number, more: Partial<Settings> = {}): Item[] => new PurnaEngine({ seed, preset: "easy", drift: false, far: false, side: "L", ...more }).items("near");
