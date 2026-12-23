// The logo on its three grounds, to take, and the three rules that go with it, drawn: never flipped, room on every side, and one
// colour on a photo.
import { MARK, MARK_ANGLES } from "@/lib/flower";
import { cn } from "@/lib/utils";
import { Logo, Mark } from "./flower";

const GROUNDS = [
  { file: "purna-logo", on: "bg-white text-[#2a1140] [--link:#5b2f8f] [--mark-right:#2a1140]", tone: "default", name: "On white" },
  { file: "purna-logo-night", on: "bg-[#2a1140] text-white [--link:#ffc24a]", tone: "night", name: "On night" },
  { file: "purna-logo-marigold", on: "bg-marigold text-[#2a1140] [--link:#2a1140]", tone: "marigold", name: "On marigold" },
] as const;

/** One sheet in three colours, with the files at its foot. */
export function Grounds() {
  return (
    <ul className="m-0 grid list-none overflow-clip rounded-3xl p-0 md:grid-cols-3 md:rounded-[40px]">
      {GROUNDS.map((g) => (
        <li key={g.file} className={cn("flex flex-col justify-between gap-12 p-7 md:p-9", g.on)}>
          <Logo tone={g.tone} className="mx-auto my-6 h-auto w-[88%] max-w-[300px] md:my-12" />
          <p className="m-0 flex flex-wrap items-center justify-between gap-x-4 text-[17px]"><b className="font-semibold">{g.name}</b><span className="flex gap-5">{["SVG", "PNG"].map((x) => <a key={x} href={`/logos/${g.file}.${x.toLowerCase()}`} download className="inline-flex min-h-12 items-center" aria-label={`Logo ${g.name.toLowerCase()}, ${x}`}>{x}</a>)}</span></p>
        </li>
      ))}
    </ul>
  );
}

const word = "display text-[25px] leading-[1.12] m-0 mt-6", why = "m-0 mt-2 max-w-[34ch] text-[18px] text-muted-foreground";
/** The logo's own measure, in units of a flower 100 high: it's 369.6 wide, and a petal is 42 long. */
const W = 369.6, P = 42;
const Petal = ({ x, y, turn }: { x: number; y: number; turn: number }) => <path d={MARK} transform={`translate(${x} ${y}) rotate(${turn} 50 50)`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3.4" strokeLinecap="round" opacity=".7" />;
function Room() {
  const w = W + P * 2, h = 100 + P * 2;
  return (
    <div className="relative w-full max-w-[400px]" style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label="The logo with a petal’s length of empty space on every side.">
      <svg viewBox={`-1 -1 ${w + 2} ${h + 2}`} className="absolute inset-0 size-full" aria-hidden="true">
        <rect width={w} height={h} rx="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3.4" opacity=".7" />
        <Petal x={w / 2 - 50} y={-0.5} turn={0} /><Petal x={w / 2 - 50} y={h - 99.5} turn={180} /><Petal x={-0.5} y={h / 2 - 50} turn={270} /><Petal x={w - 99.5} y={h / 2 - 50} turn={90} />
      </svg>
      <div className="absolute" style={{ left: `${(P / w) * 100}%`, top: `${(P / h) * 100}%`, width: `${(W / w) * 100}%` }}><Logo className="h-auto w-full" /></div>
    </div>
  );
}

export function Rules() {
  return (
    <div className="mt-14 grid grid-cols-1 gap-x-12 gap-y-14 md:grid-cols-3">
      <div>
        <div className="flex h-[190px] items-center gap-[8%]" role="img" aria-label="The flower the right way round, and flipped, crossed out.">
          <Mark className="h-auto w-[50%] max-w-[150px]" />
          <svg viewBox="0 0 100 100" className="h-auto w-[37%] max-w-[112px]" aria-hidden="true">
            <g opacity=".38">{MARK_ANGLES.map((a, i) => <path key={a} d={MARK} fill={i < 4 ? "var(--marigold)" : "currentColor"} transform={`rotate(${a} 50 50)`} />)}</g>
            <path d="M6 94L94 6" stroke="var(--danger)" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
        <h3 className={word}>Never flip it</h3>
        <p className={why}>The lit petals are on the left. Mirrored, it says the opposite.</p>
      </div>
      <div>
        <div className="flex h-[190px] items-center"><Room /></div>
        <h3 className={word}>Give it room</h3>
        <p className={why}>One petal’s length of empty space on every side.</p>
      </div>
      <div>
        <div className="relative h-[190px] overflow-clip rounded-3xl">
          <img src="/media/scenes/half-home-wide.webp" alt="The white logo on a photo of a home." width={1600} height={1000} loading="lazy" decoding="async" className="block size-full object-cover object-[70%_60%] brightness-[.62]" />
          <Logo tone="plain" className="absolute inset-0 m-auto h-auto w-[62%] max-w-[220px] text-white" />
        </div>
        <h3 className={word}>On a photo, one colour</h3>
        <p className={why}>On any colour that isn’t ours too. White and dark ones are in the kit.</p>
      </div>
    </div>
  );
}
