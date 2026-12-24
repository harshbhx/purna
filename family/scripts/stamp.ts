// Says which commit a build was made from, at /commit.txt. So anybody can see whether what's live is what's in the code, and the
// workflows that look at the live site can wait for the commit they mean (.github/workflows/live.yml). Without it, a build that
// fails on Cloudflare leaves the old site up, and nobody hears of it.
import type { Plugin } from "vite";

export const stamp = (commit = process.env.WORKERS_CI_COMMIT_SHA): Plugin => ({
  name: "purna-commit",
  apply: "build",
  generateBundle() { this.emitFile({ type: "asset", fileName: "commit.txt", source: `${commit || "a build of somebody's own"}\n` }); },
});
