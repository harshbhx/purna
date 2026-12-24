// Rate limits on the three routes anyone can reach without a family key.
// Cloudflare's Rate Limiting binding counts per location and is approximate, so these slow down guessing and
// floods; they are not exact quotas. Bindings are declared in wrangler.toml ([[ratelimits]]).
import { HttpError } from "./http";

export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export const RETRY_AFTER_S = 60;

/**
 * Who is asking, for a route with no other identity. Cloudflare sets CF-Connecting-IP on every request that
 * reaches the Worker and overwrites any value a client sends, so it can't be forged in production. Without it
 * (local dev and tests that don't set it) there is no caller to count, and the IP limit doesn't apply.
 */
export function callerIp(req: Request): string | null {
  const ip = req.headers.get("cf-connecting-ip");
  return ip && ip.length <= 64 ? network(ip) : null;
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
