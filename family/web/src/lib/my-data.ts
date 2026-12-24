// "Download everything": the page as one file, made on this device. The spreadsheet is a diary, one line per round, per day
// of what was noticed and per note, with cells a spreadsheet can't run as formulas. The JSON has every detail of every round.
import { api } from "./api";
import { csvCell } from "./csv";
import { dayKey } from "./family";
import type { Me, NoticedDay, NoticedKind, SessionJson } from "./types";

/** The words the diary needs, in the reader's language. */
export interface DiaryWords {
  head: [date: string, time: string, what: string, level: string, leftFound: string, leftOf: string, rightFound: string, rightOf: string, hints: string, felt: string, words: string];
  round: string; noticed: string; note: string; kind: (k: NoticedKind) => string; level: (preset: string) => string; felt: (c: "fine" | "tired" | "dizzy") => string; found: (c: Me["sessions"][number]) => string;
}

export function diary(me: Me, noticed: NoticedDay[], w: DiaryWords): string {
  const time = (iso: string) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const rows: [at: string, cells: unknown[]][] = [
    ...me.sessions.map((c): [string, unknown[]] => { const day = dayKey(new Date(c.startedAt)), t = time(c.startedAt); return [`${day} ${t}`, [day, t, w.round, w.level(c.preset), c.leftHits, c.leftTotal, c.rightHits, c.rightTotal, c.hints, c.comfort ? w.felt(c.comfort) : "", w.found(c)]]; }),
    ...me.notes.map((n): [string, unknown[]] => { const day = dayKey(new Date(n.createdAt)), t = time(n.createdAt); return [`${day} ${t}`, [day, t, w.note, "", "", "", "", "", "", "", n.text]]; }),
    ...noticed.map((d): [string, unknown[]] => [`${d.day} 99`, [d.day, "", w.noticed, "", "", "", "", "", "", "", d.kinds.map(w.kind).join("; ")]]),
  ];
  rows.sort((a, b) => a[0].localeCompare(b[0]));
  // The mark at the front tells Excel it's UTF-8, so names and other alphabets come out right.
  return "\ufeff" + [w.head as unknown[], ...rows.map((r) => r[1])].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** Every round in full, a few at a time; `have` holds the ones already here. */
export async function everyRound(me: Me, have: Map<string, SessionJson>, auth: string | null, onOne?: (done: number) => void): Promise<SessionJson[]> {
  const ids = me.sessions.map((c) => c.id), out: SessionJson[] = [];
  let next = 0, done = 0;
  const worker = async () => {
    while (next < ids.length) {
      const i = next++, id = ids[i];
      let s = have.get(id);
      if (!s) { s = (await api<{ session: SessionJson }>(`/me/sessions/${id}`, { auth })).session; have.set(id, s); }
      out[i] = s;
      onOne?.(++done);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return out;
}

export function everything(me: Me, noticed: NoticedDay[], sessions: SessionJson[], made = new Date()): string {
  // What the therapist set, as they set it. Whether it's followed just now is worked out from the rounds again.
  const { aside: _, unwell: _u, ...every } = me.standing ?? {};
  return JSON.stringify({
    from: "Purna", made: made.toISOString(), name: me.patient.name, started: me.patient.createdAt ?? null, rounds: sessions, noticed, notesFromTherapist: me.notes,
    nextRound: me.plan?.stands ? null : me.plan ?? null, everyRound: me.standing ? every : null, amount: me.amount ?? null,
  }, null, 2) + "\n";
}

/** Hands a file made here to the browser's downloads. */
export function saveFile(name: string, type: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type })), a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/** "purna-papa-2026-12-23.csv": a name every system can hold. */
export const fileName = (who: string, end: string, now = new Date()): string =>
  ["purna", who.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, ""), dayKey(now)].filter(Boolean).join("-") + end;
