// The numbers and names the film shows about asking researchers and clinicians, and the test counts.
// Edit research.json, then `npm run research`: the five scenes that use it (title, asked, changed, thanks,
// built) and their narration are made again, nothing else.
//
// A person is shown by name only when "named" is true, which means they agreed in writing. Everyone else is
// shown by role. The counts on screen and in the voice-over come from the lengths of these lists.
import data from "./research.json";

export interface Person { name: string; role: string; named: boolean }
export interface Change { pr: number; text: string }
export const RESEARCH = {
  asOf: data.asOf,
  emails: data.emails,
  countries: data.countries as string[],
  people: data.people as Person[],
  changes: data.changes as Change[],
  tests: data.tests as { total: number; coverage: number; parts: [string, string][] },
  /** What we read before building: docs/10-RESEARCH.md, counted by theme. */
  sources: { ...(data.sources as { where: string; groups: [string, number][]; cited: string[] }), total: (data.sources.groups as [string, number][]).reduce((n, [, k]) => n + k, 0) },
};
/** What the narration's {tokens} stand for (src/script.json). scripts/script.py fills them the same way. */
export const TOKENS: Record<string, number> = {
  emails: RESEARCH.emails, countries: RESEARCH.countries.length, repliers: RESEARCH.people.length, changes: RESEARCH.changes.length, tests: RESEARCH.tests.total, sources: RESEARCH.sources.total,
};
export const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(TOKENS[k] ?? `{${k}}`));
