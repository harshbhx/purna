// The attention map over time: one row per session, oldest at the top, each row the table split into
// 5 cm strips and shaded by how much of the time the head pointed there. Researchers who place targets
// adaptively compare heatmaps across sessions rather than raw sessions; Purna's targets keep the same rules,
// so both work, and this makes the map comparison one glance. Screen readers get the left-half share per row.
import type { SessionJson } from "@/lib/types";
import { fmtDate } from "@/lib/format";

const MAX_ROWS = 12;

export function leftShare(attention: number[]): number {
  const half = Math.floor(attention.length / 2);
  let s = 0;
  for (let i = 0; i < half; i++) s += attention[i];
  return Math.round(s * 100);
}

export function AttentionOverTime({ sessions, side = "L" }: { sessions: SessionJson[]; side?: "L" | "R" }) {
  // sessions arrive newest first; show the latest MAX_ROWS that have a map, oldest at the top.
  const rows = sessions.filter((s) => s.head?.attention && s.head.attention.length > 0).slice(0, MAX_ROWS).reverse();
  if (!rows.length) return <p className="m-0 text-muted-foreground">Nothing to show yet: older sessions didn’t record where they faced.</p>;
  const max = Math.max(...rows.flatMap((s) => s.head.attention!), 0.0001);
  const first = leftShare(rows[0].head.attention!);
  const last = leftShare(rows[rows.length - 1].head.attention!);
  const neglected = side === "R" ? "right" : "left";
  const shareOf = (a: number[]) => (side === "R" ? 100 - leftShare(a) : leftShare(a));
  return (
    <div className="flex flex-col gap-2">
      <table id="attention-over-time" className="w-full border-separate border-spacing-y-1 text-[13px]">
        <caption className="sr-only">
          Where they faced in each session, oldest first. Time on the {neglected} half went from {side === "R" ? 100 - first : first}% to {side === "R" ? 100 - last : last}%.
        </caption>
        <thead>
          <tr className="text-muted-foreground">
            <th scope="col" className="w-[64px] text-left font-normal">Session</th>
            <th scope="col" className="text-left font-normal"><span className="flex justify-between"><span>Left edge</span><span>Right edge</span></span></th>
            <th scope="col" className="w-[64px] text-right font-normal">{side === "R" ? "Right" : "Left"} half</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const a = s.head.attention!;
            return (
              <tr key={s.sessionId}>
                <th scope="row" className="text-left font-normal tabular-nums">{fmtDate(s.startedAt)}</th>
                <td aria-hidden="true">
                  <div className="grid h-5 overflow-hidden rounded-md border border-border" style={{ gridTemplateColumns: `repeat(${a.length}, 1fr)` }}>
                    {a.map((v, i) => (
                      <span
                        key={i}
                        className={i === Math.floor(a.length / 2) ? "border-l border-dashed border-border" : undefined}
                        style={{ background: `color-mix(in oklab, var(--flame) ${Math.round((v / max) * 100)}%, transparent)` }}
                      />
                    ))}
                  </div>
                </td>
                <td className="text-right tabular-nums">{shareOf(a)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="m-0 text-[13px] text-muted-foreground">
        Stronger colour means they faced that part more: with the head on glasses or a headset, with the view on a screen. The dashed line is the middle of the table. Compare rows rather than single sessions: the layout changes each time, the rules that spread the {rows.length > 1 ? "targets" : "target"} do not.
      </p>
    </div>
  );
}
