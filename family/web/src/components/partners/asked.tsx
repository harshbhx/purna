// Who shaped Purna: a clay lamp for each researcher or clinician we wrote to, lit where they wrote back, the names of those
// who agreed to be named, and the one contest it was in. The counts come from lib/facts.ts, so a new reply lights one more lamp.
import { H2 } from "@/components/site/parts";
import { FACTS, NAMED } from "@/lib/facts";
import { cn } from "@/lib/utils";
import { rng } from "../../../../../Assets/Scripts/Core/Rng";

/** Which lamps are lit: spread over the whole field, the same ones every time. Each new one is the candidate furthest from
 *  the ones already lit. */
export function litLamps(all: number, lit: number, cols: number): Set<number> {
  const r = rng(29), at = (i: number) => [i % cols, Math.floor(i / cols)], out: number[] = [];
  while (out.length < Math.min(lit, all)) {
    let best = -1, far = -1;
    for (let k = 0; k < 14; k++) {
      const i = Math.floor(r() * all), [x, y] = at(i);
      const d = out.includes(i) ? -1 : Math.min(99, ...out.map((j) => { const [a, b] = at(j); return Math.hypot(a - x, b - y); }));
      if (d > far) { far = d; best = i; }
    }
    if (far >= 0) out.push(best);
  }
  return new Set(out);
}

const BOWL = "M-3.4,-0.8 C-3.4,1.5 -1.9,2.7 0,2.7 C1.9,2.7 3.4,1.5 3.4,-0.8 C3.4,-1.5 1.9,-2 0,-2 C-1.9,-2 -3.4,-1.5 -3.4,-0.8 Z";
const OPEN = "M-2.75,-0.85 C-2.75,-0.4 -1.5,-0.05 0,-0.05 C1.5,-0.05 2.75,-0.4 2.75,-0.85 C2.75,-1.3 1.5,-1.55 0,-1.55 C-1.5,-1.55 -2.75,-1.3 -2.75,-0.85 Z";
const FLAME = "M0,-6 C1.3,-3.9 1.45,-2.2 0,-1.1 C-1.45,-2.2 -1.3,-3.9 0,-6 Z";

function Field({ cols, className }: { cols: number; className?: string }) {
  const n = FACTS.emails, lit = litLamps(n, FACTS.repliers, cols), rows = Math.ceil(n / cols), W = 10.4, H = cols > 10 ? 11.6 : 9.8;
  return (
    <svg viewBox={`0 0 ${cols * W} ${rows * H}`} role="img" aria-label={`${n} small clay lamps. ${FACTS.repliers} of them are lit.`} className={cn("h-auto w-full overflow-visible", className)}>
      <defs>
        <radialGradient id={`pa-glow-${cols}`}><stop offset="0" stopColor="#ffb11a" stopOpacity=".55" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></radialGradient>
        <g id={`pa-lit-${cols}`}><circle cy="-1.4" r="8.5" fill={`url(#pa-glow-${cols})`} /><path d={BOWL} fill="#e8742f" /><path d={OPEN} fill="#ffc45c" /><path d={FLAME} fill="#ffb11a" /></g>
        <g id={`pa-dark-${cols}`}><path d={BOWL} fill="#6b4654" /><path d={OPEN} fill="#38202f" /></g>
      </defs>
      {Array.from({ length: n }, (_, i) => <use key={i} href={`#pa-${lit.has(i) ? "lit" : "dark"}-${cols}`} x={((i % cols) * W + W / 2).toFixed(1)} y={(Math.floor(i / cols) * H + H * 0.62).toFixed(1)} />)}
    </svg>
  );
}

export function Asked() {
  return (
    <>
      <H2 id="asked-h">We asked {FACTS.emails} people what was wrong with it</H2>
      <div className="mt-11 md:mt-14"><Field cols={25} className="hidden md:block" /><Field cols={10} className="md:hidden" /></div>
      <p className="m-0 mt-9 max-w-[46ch] font-display text-[clamp(23px,2.5vw,33px)] leading-[1.28] font-medium tracking-[-0.012em] text-pretty">One lamp for each researcher or clinician we wrote to, in {FACTS.countries} countries and regions. The {FACTS.repliers} that are lit wrote back, and Purna changed {FACTS.feedbackPrs} times because of them. <a href="/about#feedback">What they said, and what changed</a></p>
      <h3 className="m-0 mt-12 font-sans text-[18px] font-semibold tracking-normal">With thanks to</h3>
      <ul className="m-0 mt-4 grid list-none gap-x-10 gap-y-3.5 p-0 min-[480px]:grid-cols-2 min-[480px]:gap-y-5 lg:grid-cols-4">
        {NAMED.map((x) => <li key={x.name} className="text-[18px] leading-snug"><b className="block font-semibold">{x.name}</b><span className="text-muted-foreground">{x.place}</span></li>)}
      </ul>
      <p className="m-0 mt-8 max-w-[62ch] text-[17px] text-muted-foreground">They gave feedback on a design, and are named with their written permission. None of them endorses Purna.</p>
      <div className="mt-12 grid items-baseline gap-x-14 gap-y-3 border-t-2 border-border pt-9 lg:grid-cols-[auto_1fr]">
        <p className="display m-0 text-[clamp(34px,3.6vw,48px)] leading-none">Top 10 of 212</p>
        <p className="m-0 max-w-[60ch] text-[20px] text-pretty">entries in Learn AR with SPECS, Round 2, a contest by Devpost and Snap. That was the first version, for Snap’s glasses, and <a href="/hackathon">it still runs</a>.</p>
      </div>
    </>
  );
}
