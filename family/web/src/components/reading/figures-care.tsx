// The drawings in the guides on time, exercises, doorways, prisms and the people who look after someone. Like the others
// (figures.tsx, which knows them by name): the missed side is the left, and what's full is what was found, or gone.
import type { ReactNode } from "react";
import { MARK, MARK_ANGLES } from "@/lib/flower";
import { at, Daisy, Fork, Person, Say, Spoon, Spot } from "./things";

/** How many of ten: one flower each. A flower with some petals is a part of one person: 5.6 of ten. */
function Ten({ n }: { n: number }) {
  return (
    <div className="grid grid-cols-10 gap-[2.5%]">
      {Array.from({ length: 10 }, (_, i) => Math.max(0, Math.min(8, Math.round((n - i) * 8)))).map((full, i) => (
        <svg key={i} viewBox="0 0 100 100">{MARK_ANGLES.map((a, k) => <path key={a} d={MARK} transform={`rotate(${a} 50 50)`} className={k < full ? "fg-found" : "fg-missed"} strokeWidth={k < full ? undefined : 5} />)}</svg>
      ))}
    </div>
  );
}
const Row = ({ t, say, children }: { t: string; say: string; children: ReactNode }) => <div><p className="display m-0 text-[20px] leading-tight">{t}</p><div className="my-3.5">{children}</div><p className="m-0 text-[17px]">{say}</p></div>;
export const OfTen = () => (
  <div className="flex flex-col gap-10">
    <Row t="A British study" say="Seven of ten were clear of it six months later. (98 of 142 people)"><Ten n={7} /></Row>
    <Row t="27 studies together" say="Between five and six of ten were clear of it after six months. (56 in 100)"><Ten n={5.6} /></Row>
  </div>
);

const SPOONS = [[72, 62, 24], [150, 120, -52], [70, 178, 66], [294, 64, -28], [216, 116, 14], [232, 178, 78]], FORKS = [[146, 58, 82], [78, 122, -14], [150, 180, -70], [222, 56, -18], [296, 122, 58], [306, 178, -12]];
/** Six teaspoons and six forks, as many on the left as on the right. */
export function SpoonTray() {
  return (
    <svg viewBox="0 0 360 282">
      <rect x="6" y="6" width="348" height="230" rx="30" className="fg-paper fg-line" /><rect x="18" y="18" width="324" height="206" rx="20" className="fg-soft" />
      <rect x="18" y="26" width="14" height="190" rx="7" className="fg-found" />
      {FORKS.map(([x, y, t]) => <Fork key={`${x}${y}`} x={x} y={y} turn={t} size={1.25} />)}{SPOONS.map(([x, y, t]) => <Spoon key={`${x}${y}`} x={x} y={y} turn={t} size={1.25} />)}
      <text x="18" y="268" className="fg-words" style={{ fontSize: 17 }}>Start here</text><path d="M122 262H334M322 251L335 262L322 273" className="fg-line" />
    </svg>
  );
}

const wide = (strokeWidth: number) => ({ strokeWidth });
/** A wheelchair from above, on its way to a door, with four places to look at on the left. */
export function Wheelchair() {
  return (
    <svg viewBox="0 0 360 312">
      <path d="M14 26H150M276 26H346" className="fg-line" style={wide(14)} /><path d="M213 82V46" className="fg-line" strokeDasharray="1 11" style={wide(5)} />
      <g className="fg-line fg-thin"><path d="M186 118V160M240 118V160" /><rect x="180" y="98" width="27" height="19" rx="6" className="fg-paper" /><rect x="219" y="98" width="27" height="19" rx="6" className="fg-paper" /></g>
      <rect x="172" y="158" width="82" height="96" rx="16" className="fg-soft" /><rect x="148" y="168" width="15" height="104" rx="7.5" className="fg-ink" /><rect x="263" y="168" width="15" height="104" rx="7.5" className="fg-ink" />
      <path d="M178 262H248M184 262V292M242 262V292" className="fg-line" style={wide(6)} />
      <path d="M197 196C195 172 186 164 178 146" className="fg-missed" /><path d="M231 196C234 160 232 140 232 108M246 214C257 202 256 186 248 172" className="fg-line" style={wide(8)} /><path d="M178 218C164 222 157 232 156 246" className="fg-missed" />
      <Person x={213} y={214} />
      <Spot x={150} y={244} n={1} /><Say x={128} y={249} end size={17}>The hand</Say>
      <Spot x={150} y={184} n={2} /><Say x={128} y={189} end size={17}>The brake</Say>
      <Spot x={176} y={138} n={3} /><Say x={154} y={143} end size={17}>The foot</Say>
      <Spot x={150} y={26} n={4} /><Say x={128} y={60} end size={17}>The door frame</Say>
    </svg>
  );
}

const Point = ({ t, seen, hand, glasses }: { t: string; /** Where the flower seems to be. */ seen: number; hand: number; glasses?: boolean }) => (
  <div className="grid grid-cols-[132px_1fr] items-center gap-x-5 sm:block">
    <svg viewBox="0 0 170 176">
      <rect x="5" y="5" width="160" height="118" rx="20" className="fg-paper fg-line" />
      {seen !== 85 && <Daisy x={seen} y={40} size={36} missed />}<Daisy x={85} y={40} size={36} />
      <path d={`M85 136L${hand} 62`} className="fg-line" style={wide(7)} /><circle cx={hand} cy="58" r="8" className="fg-right" />
      <Person x={85} y={148} />{glasses && <path d="M67 133H103" stroke="var(--marigold)" strokeWidth="7" strokeLinecap="round" />}
    </svg>
    <p className="m-0 text-[17px] leading-snug sm:mt-3">{t}</p>
  </div>
);
export const Prisms = () => (
  <div className="grid gap-x-7 gap-y-7 sm:grid-cols-3">
    <Point t="Before: the hand goes to the flower." seen={85} hand={85} /><Point t="With the glasses on: the flower seems further right, so at first the hand goes there." seen={123} hand={123} glasses /><Point t="Just after: the hand lands too far to the left." seen={85} hand={52} />
  </div>
);

/** A day as 24 hours, the first ones filled. */
const Day = ({ n }: { n: number }) => (
  <svg viewBox="0 0 480 40">
    {Array.from({ length: 24 }, (_, i) => <g key={i}><rect x={i * 20 + 1.5} y="1.5" width="15" height="37" rx="6" className="fg-paper" stroke="var(--border)" strokeWidth="2" />{n > i && <rect x={i * 20 + 1.5} y="1.5" width={n - i >= 1 ? 15 : 7.5} height="37" rx={n - i >= 1 ? 6 : 3.7} className="fg-found" />}</g>)}
  </svg>
);
export const Hours = () => (
  <div className="flex flex-col gap-9">
    <Row t="Someone with neglect" say="About 17 hours of the day"><Day n={17} /></Row>
    <Row t="Someone without neglect" say="About five and a half"><Day n={5.5} /></Row>
  </div>
);
