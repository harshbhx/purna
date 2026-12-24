// Daily clean-up (cron in wrangler.toml): keep data only as long as it's needed.
// - Sessions from glasses that were never paired: deleted 30 days after they arrived.
// - Unpaired glasses with no sessions left and an expired code: deleted.
// - Doctor links: their records deleted 30 days after the day they were due to end, also when they were stopped before it (notes stay
//   with the family). What a link had set to last, a round or an amount, goes with its record: nobody could change it any more.
// - Addresses on the "tell me when it's ready" list: deleted after two years if the device still isn't ready.
// - Reports about a headset: deleted after two years.
// - The random names of what was deleted (lib/gone.ts): forgotten after 30 days.
// Paired families' sessions stay until the family presses "Delete everything".
import type { Env } from "./api";

export const UNPAIRED_KEEP_DAYS = 30;
export const ENDED_LINK_KEEP_DAYS = 30;
export const NOTIFY_KEEP_DAYS = 730;
export const HEADSET_KEEP_DAYS = 730;
/** As far back as Cloudflare can put the database. */
export const GONE_KEEP_DAYS = 30;
const DAY_MS = 24 * 3600 * 1000;

export interface CleanupResult { unpairedSessions: number; unpairedDevices: number; endedLinks: number; notify: number; headsets: number; gone: number }

export async function cleanup(env: Pick<Env, "DB">, now = Date.now()): Promise<CleanupResult> {
  const sessionCutoff = now - UNPAIRED_KEEP_DAYS * DAY_MS;
  const linkCutoff = now - ENDED_LINK_KEEP_DAYS * DAY_MS;
  const [s, d, l, , , n, h, g] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE patient_id IS NULL AND received_at < ?").bind(sessionCutoff),
    env.DB.prepare(
      "DELETE FROM devices WHERE patient_id IS NULL AND (pair_expires_at IS NULL OR pair_expires_at < ?) AND NOT EXISTS (SELECT 1 FROM sessions WHERE sessions.device_id = devices.device_id)",
    ).bind(now),
    env.DB.prepare("DELETE FROM shares WHERE (revoked = 1 OR expires_at < ?) AND expires_at < ?").bind(now, linkCutoff),
    ...["standing", "amount"].map((what) => env.DB.prepare(`UPDATE patients SET ${what} = NULL WHERE json_extract(${what}, '$.by') NOT IN (SELECT id FROM shares)`)),
    env.DB.prepare("DELETE FROM notify WHERE created_at < ?").bind(now - NOTIFY_KEEP_DAYS * DAY_MS),
    env.DB.prepare("DELETE FROM headsets WHERE created_at < ?").bind(now - HEADSET_KEEP_DAYS * DAY_MS),
    env.DB.prepare("DELETE FROM gone WHERE at < ?").bind(now - GONE_KEEP_DAYS * DAY_MS),
  ]);
  return { unpairedSessions: s.meta.changes ?? 0, unpairedDevices: d.meta.changes ?? 0, endedLinks: l.meta.changes ?? 0, notify: n.meta.changes ?? 0, headsets: h.meta.changes ?? 0, gone: g.meta.changes ?? 0 };
}
