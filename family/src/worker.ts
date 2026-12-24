// Purna Family Worker: /api/* here, everything else is static assets from ./dist (security headers for pages come from
// public/_headers). Only the saved versions of the site pass through here on their way, for a box of their own, and whatever isn't there.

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

/** Nothing is there (`not_found_handling` in wrangler.toml leaves that to us). For an address somebody typed, the page that says so. A
 *  script or a picture may only not be here yet: an update takes a while to reach every server. public/_headers lets a browser keep
 *  whatever /assets answers for a year, and Cloudflare's own "not found" goes out with that rule too, so a page that asked during an
 *  update would never have asked again, through every reload. */
async function missing(req: Request, env: Env, url: URL): Promise<Response> {
  if (url.pathname.startsWith("/assets/")) return new Response("Not here.", { status: 404, headers: { "content-type": "text/plain", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  const page = await env.ASSETS.fetch(new Request(`${url.origin}/404`, { method: req.method }));
  return new Response(page.body, { status: 404, headers: page.headers });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) return handleApi(req, env);
    let page = await env.ASSETS.fetch(req);
    if (page.status === 404) page = await missing(req, env, url);
    const saved = SAVED.exec(url.pathname);
    return saved ? apart(page, `${url.origin}/${saved[1]}`) : page;
  },

  /** Daily retention clean-up (see src/cleanup.ts and [triggers] in wrangler.toml). */
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(cleanup(env).then((r) => console.log("purna-family cleanup", JSON.stringify(r))));
  },
} satisfies ExportedHandler<Env>;
