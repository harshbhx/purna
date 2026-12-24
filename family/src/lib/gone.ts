// What was deleted stays deleted, also after an accident. Cloudflare can put the whole database back to any minute of the last
// 30 days, and with it would come the pages that families had deleted since, and the links they had stopped. So whatever is
// deleted leaves the name it had in `gone`, for as long as that can happen (a round's says when it was played, not by whom). After a put-back the same things go again:
// scripts/put-back.ts, and docs/18-IF-SOMETHING-GOES-WRONG.md for when.

export type What = "page" | "round" | "note" | "link";
export interface Gone { what: What; id: string; at?: number }

/** How each of them goes, by its name. A page takes everything with it, the smaller things first. */
export const GOES: Record<What, string[]> = {
  page: [
    "DELETE FROM notes WHERE patient_id = ?",
    "DELETE FROM plans WHERE patient_id = ?",
    "DELETE FROM noticed WHERE patient_id = ?",
    "DELETE FROM shares WHERE patient_id = ?",
    "DELETE FROM sessions WHERE patient_id = ?",
    "DELETE FROM sessions WHERE device_id IN (SELECT device_id FROM devices WHERE patient_id = ?)",
    "DELETE FROM devices WHERE patient_id = ?",
    "DELETE FROM patients WHERE id = ?",
  ],
  // The therapist's choice that this round used up waits again, as it did the first time (deleteMySession in api.ts).
  round: ["DELETE FROM sessions WHERE id = ?", "UPDATE plans SET used_by = NULL WHERE used_by = ?"],
  note: ["DELETE FROM notes WHERE id = ?"],
  // What it had set to last goes with it (deleteShare).
  link: ["UPDATE shares SET revoked = 1 WHERE id = ?", "UPDATE patients SET standing = NULL WHERE json_extract(standing, '$.by') = ?", "UPDATE patients SET amount = NULL WHERE json_extract(amount, '$.by') = ?"],
};
const FROM: Record<What, string> = { page: "patients", round: "sessions", note: "notes", link: "shares" };

/** Leaves the name of what's about to go, in the same step that deletes it. Nothing, if it isn't there or isn't theirs. */
export const leaves = (db: D1Database, what: What, where: string, ...ids: string[]) =>
  db.prepare(`INSERT OR REPLACE INTO gone (what, id, at) SELECT ?, id, ? FROM ${FROM[what]} WHERE ${where}`).bind(what, Date.now(), ...ids);

/** All that was deleted, and when. Not a round that somebody has put on a page again since: that one is theirs to keep. */
export const LIST = "SELECT what, id, at FROM gone WHERE what <> 'round' OR id NOT IN (SELECT id FROM sessions)";

/** One of our own names, for a line of SQL. */
function named(id: string): string {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Error(`Not a name of Purna's: ${JSON.stringify(id)}`);
  return `'${id}'`;
}
/** After a put-back: the lines that delete them all again. A page's lines come last, because they take the rest along. */
export function again(gone: Gone[]): string[] {
  const order: What[] = ["round", "note", "link", "page"];
  return order.flatMap((what) => gone.filter((g) => g.what === what).flatMap(({ id }) => GOES[what].map((sql) => sql.replace("?", named(id)))));
}
/** So many names go into one line: Cloudflare takes none that's longer than 100,000 bytes. */
const NAMES = 1000;
/** The lines that ask how many of them are there, for `total` to add up: 0 once they've all gone again. A link counts while it works. */
export const left = (gone: Gone[]): string[] =>
  Array.from({ length: Math.ceil(gone.length / NAMES) || 1 }, (_, i) => gone.slice(i * NAMES, (i + 1) * NAMES)).map((some) =>
    `SELECT ${(Object.keys(FROM) as What[]).map((what) => `(SELECT COUNT(*) FROM ${FROM[what]} WHERE id IN (${some.filter((g) => g.what === what).map((g) => named(g.id)).join(", ")})${what === "link" ? " AND revoked = 0" : ""}) AS ${what}`).join(", ")}`);
export const total = (counts: Record<What, number>[]): Record<What, number> =>
  counts.reduce((a, b) => ({ page: a.page + b.page, round: a.round + b.round, note: a.note + b.note, link: a.link + b.link }));
