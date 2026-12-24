// Makes the trail to a mistake short before a person looks at it: what still goes wrong without a step didn't need that step.
import type { Robot, Step } from "./robot";

/** Does these steps from the beginning on a new device. Gives back how many it took until this went wrong, or 0 if it didn't. */
export async function again(make: () => Promise<Robot>, steps: Step[], sign: string): Promise<number> {
  let r: Robot | null = null;
  try {
    r = await make();
    for (let i = 0; i < steps.length; i++) {
      await r.act(steps[i]);
      await new Promise((ok) => setTimeout(ok, steps[i].after ?? 150));
      await r.see();
      if (r.wrongs.some((w) => w.sign === sign)) return i + 1;
    }
    return 0;
  } catch { return 0; } finally { await r?.dies().catch(() => {}); }
}

/** What a page further on still has from steps long before it. */
const STAYS = new Set(["size", "clock", "line"]);

export async function shorter(make: () => Promise<Robot>, trail: Step[], sign: string, until: number): Promise<{ steps: Step[]; sure: string }> {
  const time = () => Date.now() < until;
  let best: Step[] | null = null;
  // From the last page it opened, or the one before it, and so on.
  const opened = trail.map((s, i) => (s.do === "open" ? i : -1)).filter((i) => i >= 0).reverse();
  for (const from of [...new Set([...opened.slice(0, 6), 0])]) {
    if (!time()) break;
    const before = trail.slice(0, from).filter((s) => STAYS.has(s.do)), steps = [...before.filter((s, i) => !before.slice(i + 1).some((x) => x.do === s.do)), ...trail.slice(from)];
    const n = await again(make, steps, sign);
    if (n) { best = steps.slice(0, n); break; }
  }
  if (!best) return { steps: trail, sure: "not again yet" };
  // Then without a half of it, a quarter, and one after the other.
  for (let size = Math.max(1, Math.floor(best.length / 2)); time(); size = Math.floor(size / 2)) {
    for (let i = 0; i < best.length && best.length > 1 && time();) {
      const without: Step[] = [...best.slice(0, i), ...best.slice(i + size)], n = without.length ? await again(make, without, sign) : 0;
      if (n) best = without.slice(0, n); else i += size;
    }
    if (size <= 1) break;
  }
  let sure = 0, tries = 0;
  for (; tries < 3 && Date.now() < until + 30_000; tries++) if (await again(make, best, sign)) sure++;
  return { steps: best, sure: `${sure} of ${tries} more times` };
}
