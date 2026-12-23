// Which one to look through: every headset's view as an outline, all of them to one scale and level with the eyes, so the wide
// and the narrow ones can be told apart before anybody has tried them.
import type { CSSProperties } from "react";
import { LOOK_DEVICES, seenOf, type LookDevice } from "@/lib/look-devices";
import { cn } from "@/lib/utils";

export const KINDS = [
  { room: "cameras", h: "Your room, through cameras", b: "The lamps stand on your own table, shadows and all." },
  { room: "clear", h: "Your room, through clear lenses", b: "Drawn in light alone, in a window in the middle of what you see." },
  { room: "evening", h: "A quiet room at dusk", b: "Where a headset can’t show your room. The table comes with it." },
] as const;
/** How high the tallest of some reaches over the eyes and under them (degrees). */
const tallest = (list: LookDevice[]) => ({ up: Math.max(...list.map((d) => seenOf(d).up)), down: Math.max(...list.map((d) => seenOf(d).down)) });
const ALL = tallest(LOOK_DEVICES);

/** One view. The middle of it, straight ahead, is level with all the others in its row (`--up`, `--down`, styles.css). */
function Outline({ device, on }: { device: LookDevice; on: boolean }) {
  const v = seenOf(device), deg = (n: number) => `calc(var(--deg) * ${n.toFixed(1)})`;
  return (
    <span aria-hidden="true" className="look-outline">
      <span className={cn("look-shape", `look-${device.room}`, on && "look-chosen")} style={{ marginTop: `calc(var(--deg) * (var(--up) - ${v.up.toFixed(1)}))`, width: deg(v.left + v.right), height: deg(v.up + v.down) }} />
    </span>
  );
}

export function Views({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <fieldset id="look-devices" className="look-views" style={{ "--all-up": ALL.up, "--all-down": ALL.down } as CSSProperties}>
      <legend className="sr-only">Which headset</legend>
      {KINDS.map((k) => ({ ...k, list: LOOK_DEVICES.filter((d) => d.room === k.room) })).map((k) => (
        <div key={k.room} className="look-kind" style={{ "--n": k.list.length, "--own-up": tallest(k.list).up, "--own-down": tallest(k.list).down } as CSSProperties}>
          <h2 className="m-0 text-[18px] leading-tight font-semibold">{k.h}</h2>
          <p className="m-0 mt-1 text-[16px] leading-snug text-pretty text-muted-foreground">{k.b}</p>
          <div className="look-row">
            {k.list.map((d) => (
              <label key={d.id} className="look-device">
                <input type="radio" name="look-device" value={d.id} checked={d.id === value} onChange={() => onChange(d.id)} aria-label={d.name} />
                <Outline device={d} on={d.id === value} />
                <span aria-hidden="true" className={cn("mt-2.5 block text-[16px] leading-[1.15] text-balance", d.id === value && "font-bold")}>{d.short}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
