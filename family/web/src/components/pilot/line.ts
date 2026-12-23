// One person's four weeks, drawn as one line. It runs along the ground from the clinic, goes up a stem, draws ten petals,
// one for each session at home, comes down again and goes back to the clinic. Week 2 is the left half of the flower and
// week 3 the right, so it's whole when they've finished. Numbers only: the page and the papers draw with them.
export const SESSIONS = 10;

const RAD = Math.PI / 180, r2 = (v: number) => Math.round(v * 100) / 100;

export interface LinePetal {
  /** 1 to 10, in the order they're done. */ n: number;
  /** Clockwise from the top, in degrees. */ angle: number;
  week: 2 | 3;
  /** Where its number goes. */ x: number; y: number;
}
export interface FlowerLine {
  /** The whole line: along the ground, up, round, down, along the ground. */ d: string;
  petals: LinePetal[];
  /** The inside of one petal, pointing up from the middle of the flower: turn it by each petal's angle. */ inner: string;
}

/** `cx, cy` the middle of the flower, `r` how far the petals reach, `ground` the height of the ground, and the line goes from
 *  `from` to `to` along it. `width` is how thick the line will be drawn. */
export function flowerLine({ cx, cy, r, ground, from, to, width }: { cx: number; cy: number; r: number; ground: number; from: number; to: number; width: number }): FlowerLine {
  const n = SESSIONS, foot = 26, step = (360 - foot) / n, r0 = r * 0.17, w = r * 0.189, neck = r - w, stem = width * 1.55, bend = r * 0.13;
  const at = (rad: number, deg: number) => `${r2(cx + rad * Math.sin(deg * RAD))} ${r2(cy - rad * Math.cos(deg * RAD))}`;
  /** A point given as it would be on a petal that points straight up: `s` to the right, `up` from the middle. */
  const on = (a: number, s: number, up: number) => `${r2(cx + s * Math.cos(a * RAD) + up * Math.sin(a * RAD))} ${r2(cy + s * Math.sin(a * RAD) - up * Math.cos(a * RAD))}`;
  const petals = Array.from({ length: n }, (_, i): LinePetal => {
    const angle = 180 + foot / 2 + step * (i + 0.5), a = angle % 360, reach = neck - w * 0.12;
    return { n: i + 1, angle: r2(a), week: i < n / 2 ? 2 : 3, x: r2(cx + reach * Math.sin(a * RAD)), y: r2(cy - reach * Math.cos(a * RAD)) };
  });
  const h = neck - r0;
  const loop = (a: number) => `C${on(a, -w * 0.42, r0 + h * 0.36)} ${on(a, -w, neck - h * 0.32)} ${on(a, -w, neck)}A${r2(w)} ${r2(w)} 0 0 1 ${on(a, w, neck)}C${on(a, w, neck - h * 0.32)} ${on(a, w * 0.42, r0 + h * 0.36)} ${on(a, 0, r0)}`;
  const first = petals[0].angle, low = r2(cy + r0 * 1.9);
  const d = [
    `M${r2(from)} ${r2(ground)}H${r2(cx - stem - bend)}Q${r2(cx - stem)} ${r2(ground)} ${r2(cx - stem)} ${r2(ground - bend)}V${low}`,
    `Q${r2(cx - stem)} ${r2(cy + r0 * 1.2)} ${at(r0, first)}`,
    ...petals.map((p, i) => `${loop(p.angle)}${i < n - 1 ? `A${r2(r0)} ${r2(r0)} 0 0 1 ${at(r0, petals[i + 1].angle)}` : ""}`),
    `Q${r2(cx + stem)} ${r2(cy + r0 * 1.2)} ${r2(cx + stem)} ${low}V${r2(ground - bend)}Q${r2(cx + stem)} ${r2(ground)} ${r2(cx + stem + bend)} ${r2(ground)}H${r2(to)}`,
  ].join("");
  // The solid petal lies inside the loop, with an even gap all round.
  const gap = width * 1.25, iw = w - gap, ir0 = r0 + gap * 2.6, ih = neck - ir0;
  const inner = `M0 ${r2(-ir0)}C${r2(-iw * 0.42)} ${r2(-(ir0 + ih * 0.36))} ${r2(-iw)} ${r2(-(neck - ih * 0.32))} ${r2(-iw)} ${r2(-neck)}A${r2(iw)} ${r2(iw)} 0 0 1 ${r2(iw)} ${r2(-neck)}C${r2(iw)} ${r2(-(neck - ih * 0.32))} ${r2(iw * 0.42)} ${r2(-(ir0 + ih * 0.36))} 0 ${r2(-ir0)}Z`;
  return { d, petals, inner };
}
