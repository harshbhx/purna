// Purna Family Worker: /api/* here, everything else is static assets from ./dist (security headers for pages come from
// public/_headers). Only the saved versions of the site pass through here on their way, for a box of their own.

import { handleApi, type Env } from "./api";
import { cleanup } from "./cleanup";

export { WatchRoom } from "./room";

/** The saved versions of the site (versions/README.md). They're old code that nobody mends any more, at the same address as today's
 *  pages, where a browser keeps what may be a family's only key. One tap on a link to an old /join put another key in its place, or
 *  none. So a saved version runs in a box of its own: it looks and plays as it did, but it can't read or keep anything in this
 *  browser, and it can't ask our server for anything. */
const SAVED = /^\/(hackathon)(?:\/|$)/;

function apart(page: Response, address: string): Response {
  const out = new Response(page.body, page), h = out.headers;
  h.append("content-security-policy", `sandbox allow-scripts allow-forms allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox; connect-src ${address}/`);
  h.set("access-control-allow-origin", "*");        // from inside the box, its own files are another address's
  h.delete("cross-origin-opener-policy");           // browsers may refuse a page that has both this and a box
  h.delete("speculation-rules");                    // today's pages, not its own
  return out;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) return handleApi(req, env);
    const page = await env.ASSETS.fetch(req), saved = SAVED.exec(url.pathname);
    return saved ? apart(page, `${url.origin}/${saved[1]}`) : page;
  },

  /** Daily retention clean-up (see src/cleanup.ts and [triggers] in wrangler.toml). */
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(cleanup(env).then((r) => console.log("purna-family cleanup", JSON.stringify(r))));
  },
} satisfies ExportedHandler<Env>;
