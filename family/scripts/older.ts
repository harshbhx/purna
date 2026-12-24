// Keeps the files of the builds before within reach for a week. A page that's open while the site is renewed goes on asking for the
// parts it was made with, by names like play-BMzEnTel.js, and Cloudflare answers with the files of the newest build alone. So every
// build says at /files.json which files it has, and the next one, as the last thing it does, fetches from the live site those it
// didn't make itself. (The other way round, a new page that asks a server the update hasn't reached: web/public/theme.js.)
// https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/
//
// Only on Cloudflare. No build ever fails for it: what can't be had within a minute is left out.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { SITE } from "../web/src/lib/facts";

/** How long a file stays after the last build that made it (s). The clock starts when it's replaced, however old it is by then. */
export const WEEK = 7 * 86_400;
/** And how many stay at most, the latest first: about 35 updates. Cloudflare takes 20,000 files in all, 100,000 on the paid plan. */
export const MOST = 3000;

/** Every file in /assets: the start of its SHA-256, and since when no build makes it any more (s; 0: this one does). */
export type Files = Record<string, [sum: string, gone: number]>;
const sum = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex").slice(0, 16);
/** Nothing that could lead out of the folder. */
const NAME = /^[\w-][\w.-]*$/;

/** Writes the list, and adds what the site at `from` has and this build hasn't. */
export async function keepOlder(out: string, from: string | null, { now = Math.floor(Date.now() / 1000), most = MOST, wait = 60_000 } = {}): Promise<{ kept: number; lost: number }> {
  const assets = join(out, "assets"), files: Files = {}, late = AbortSignal.timeout(wait);
  let kept = 0, lost = 0;
  for (const f of readdirSync(assets)) files[f] = [sum(readFileSync(join(assets, f))), 0];
  if (from) {
    try {
      const said = await fetch(`${from}/files.json`, { signal: late });
      if (!said.ok) throw new Error(`/files.json says ${said.status}`);
      const want = Object.entries(await said.json() as Files).filter(([f]) => NAME.test(f) && !files[f]).map(([f, [is, gone]]) => ({ f, is, gone: gone || now }))
        .filter((w) => now - w.gone < WEEK).sort((a, b) => b.gone - a.gone).slice(0, most);
      await Promise.all(Array.from({ length: 24 }, async () => {
        for (let w = want.shift(); w; w = want.shift()) {
          try {
            const res = await fetch(`${from}/assets/${w.f}`, { signal: late }), bytes = new Uint8Array(await res.arrayBuffer());
            if (!res.ok || sum(bytes) !== w.is) throw new Error("not that file");
            writeFileSync(join(assets, w.f), bytes);
            files[w.f] = [w.is, w.gone];
            kept++;
          } catch { lost++; }
        }
      }));
    } catch (err) { console.log(`older files: none, because ${err instanceof Error ? err.message : err}`); }
  }
  writeFileSync(join(out, "files.json"), JSON.stringify(files));
  return { kept, lost };
}

export function older(from = process.env.WORKERS_CI ? SITE : null): Plugin {
  let out = "";
  return {
    name: "purna-older",
    apply: "build",
    configResolved(c) { out = c.build.outDir; },
    closeBundle: {
      sequential: true,           // after everything else: nobody may take an older file for one of this build's
      async handler() {
        if (!existsSync(join(out, "index.html"))) return; // the build stopped before this
        const { kept, lost } = await keepOlder(out, from);
        if (from) console.log(`older files: ${kept} kept, ${lost} not to be had`);
      },
    },
  };
}
