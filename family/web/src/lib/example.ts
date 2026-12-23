// The example family: rounds by simulated players (scripts/make-sample.ts), moved to end today so the page looks the way a
// family's own page does. Everything about them is made up, and the page says so.
import { dayKey, daysFrom } from "./family";
import { toCard } from "./session";
import type { Me, NoticedKind, SessionJson } from "./types";

/** What this family noticed, by days ago. The rounds go well before the plate does: practice isn't daily life. */
const NOTICED_AGO: [number, NoticedKind[]][] = [
  [0, ["plate"]], [1, ["none"]], [2, ["plate", "reading"]], [4, ["plate"]], [5, ["plate", "bumped"]], [7, ["plate", "dressing"]],
  [8, ["person"]], [10, ["plate", "bumped", "dressing"]], [11, ["plate", "pills"]], [12, ["plate", "bumped", "person"]],
];

/** The last round was this morning, or a little while ago if it's early, or last evening just after midnight. */
function lastRound(now: Date): Date {
  const morning = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 30), soon = new Date(now.getTime() - 40 * 60_000);
  if (morning < soon) return morning;
  if (dayKey(soon) === dayKey(now)) return soon;
  const d = daysFrom(now, -1);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 10);
}

export async function loadExample(now = new Date()): Promise<{ me: Me; sessions: SessionJson[] }> {
  const [rounds, checks] = (await Promise.all([import("../../public/demo/sessions.json"), import("../../public/demo/checks.json")])).map((m) => m.default as unknown as SessionJson[]);
  const newest = Math.max(...rounds.map((s) => Date.parse(s.startedAt))), last = lastRound(now);
  // A round in the morning, a check late in the afternoon.
  const sessions = [...rounds, ...checks].map((s) => {
    const ago = Math.floor((newest - Date.parse(s.startedAt)) / 86400000 + 0.5), d = daysFrom(last, -ago);
    const at = ago === 0 ? last : new Date(d.getFullYear(), d.getMonth(), d.getDate(), s.settings.check ? 16 : 9, 30);
    return { ...s, startedAt: at.toISOString() };
  }).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const note = (id: string, ago: number, text: string) => { const d = daysFrom(last, -ago); return { id, text, createdAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 16, 20).toISOString() }; };
  return {
    sessions,
    me: {
      patient: { name: "Papa", createdAt: sessions[sessions.length - 1].startedAt },
      sessions: sessions.map(toCard),
      notes: [
        note("example-2", 1, "He’s turning left before the bell more often. Keep sitting on his left when you talk, and keep his glasses on the right, where he finds them."),
        note("example-1", 10, "Good to meet you all on the ward. One round a day is plenty, when he’s rested. Stop if he’s tired."),
      ],
      shares: [],
      noticed: NOTICED_AGO.map(([ago, kinds]) => ({ day: dayKey(daysFrom(last, -ago)), kinds })),
    },
  };
}
