// What was deleted stays deleted, also after an accident. Cloudflare can put the whole database back to any minute of the last
// 30 days, and with it would come the pages that families had deleted since, and the links they had stopped. So whatever is
// deleted leaves its random name in `gone`, for as long as that can happen. After a put-back the same things go again:
// scripts/put-back.ts, and docs/18-IF-SOMETHING-GOES-WRONG.md for when.

export type What = "page" | "round" | "note" | "link";
export interface Gone { what: What; id: string }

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
  round: ["DELETE FROM sessions WHERE id = ?"],
  note: ["DELETE FROM notes WHERE id = ?"],
  link: ["UPDATE shares SET revoked = 1 WHERE id = ?"],
};
const FROM: Record<What, string> = { page: "patients", round: "sessions", note: "notes", link: "shares" };

/** Leaves the name of what's about to go, in the same step that deletes it. Nothing, if it isn't there or isn't theirs. */
export const leaves = (db: D1Database, what: What, where: string, ...ids: string[]) =>
  db.prepare(`INSERT OR REPLACE INTO gone (what, id, at) SELECT ?, id, ? FROM ${FROM[what]} WHERE ${where}`).bind(what, Date.now(), ...ids);

/** After a put-back: the lines that delete them all again. A page's lines come last, because they take the rest along. */
export function again(gone: Gone[]): string[] {
  const order: What[] = ["round", "note", "link", "page"];
  return order.flatMap((what) => gone.filter((g) => g.what === what).flatMap(({ id }) => {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Error(`Not a name of Purna's: ${JSON.stringify(id)}`);
    return GOES[what].map((sql) => sql.replace("?", `'${id}'`));
  }));
}
/** How many of them are there: 0 once they've all gone again. A link counts while it works. */
export const left = (gone: Gone[]): string =>
  `SELECT ${(Object.keys(FROM) as What[]).map((what) => `(SELECT COUNT(*) FROM ${FROM[what]} WHERE id IN (${gone.filter((g) => g.what === what).map((g) => `'${g.id}'`).join(", ")})${what === "link" ? " AND revoked = 0" : ""}) AS ${what}`).join(", ")}`;
