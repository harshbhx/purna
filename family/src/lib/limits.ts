// Rate limits on the three routes anyone can reach without a family key.
// Cloudflare's Rate Limiting binding counts per location and is approximate, so these slow down guessing and
// floods; they are not exact quotas. Bindings are declared in wrangler.toml ([[ratelimits]]).
import { HttpError } from "./http";

export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export const RETRY_AFTER_S = 60;

/** The names a computer has for itself: a copy that's being worked on answers there. */
export const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/**
 * Who is asking, for a route with no other identity. Cloudflare sets CF-Connecting-IP on every request that
 * reaches the Worker and overwrites any value a client sends, so it can't be forged in production. Without it
 * nobody could be counted, and it means that Purna is being reached around Cloudflare, so it doesn't answer.
 * A copy on this computer counts nobody (null, and no limit): there every family of a browser test is one caller.
 * Cloudflare never hands the Worker such a name.
 */
export function callerIp(req: Request): string | null {
  if (LOCAL.test(new URL(req.url).hostname)) return null;
  const ip = req.headers.get("cf-connecting-ip");
  if (ip && ip.length <= 64) return network(ip);
  throw new HttpError(403, "no_address", "Purna only answers through Cloudflare.");
}

/** An IPv6 connection comes with a whole network of addresses (a /64, eighteen quintillion of them), and whoever has it can
 *  use another one for every try. So they all count as one: its first four groups. */
function network(ip: string): string {
  if (!ip.includes(":")) return ip;
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1);     // an IPv4 address in IPv6's clothes
  const [head, tail] = ip.split("::"), parts = (s = "") => (s ? s.split(":") : []), first = parts(head), last = parts(tail);
  const all = tail === undefined ? first : [...first, ...Array<string>(Math.max(0, 8 - first.length - last.length)).fill("0"), ...last];
  return all.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

/** Throws a plain-language 429 when the limiter says this key has had enough for now. */
export async function enforce(limiter: RateLimiter, key: string): Promise<void> {
  const { success } = await limiter.limit({ key });
  if (!success) throw new HttpError(429, "slow_down", "Too many tries in a short time. Wait a minute and try again.");
}
