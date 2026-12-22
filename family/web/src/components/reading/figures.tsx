// The drawings inside the guides, by the name Markdown calls them by: ![what it shows](figure:room). Flat shapes in the
// brand's colours, so they turn with the light and dark theme. In all of them the missed side is the left, as it usually is:
// what's noticed is solid, what's missed is an outline in the colour of the left.
import type { ComponentType, ReactNode } from "react";
import { FlowerTile } from "@/components/brand/flower";
import { LineTest } from "@/components/site/line-test";
import { flowerFrom, MARK, MARK_ANGLES } from "@/lib/flower";
import { cn } from "@/lib/utils";

const at = (x: number, y: number, turn = 0) => `translate(${x} ${y})${turn ? ` rotate(${turn})` : ""}`;
type Thing = { x: number; y: number; turn?: number; missed?: boolean };
const skin = (missed?: boolean) => (missed ? "fg-missed" : "fg-paper fg-line fg-thin");

/** Things on a table, seen from above. */
const Mug = ({ x, y, turn, missed }: Thing) => <g transform={at(x, y, turn)}><path d="M14 -5C24 -7 24 9 13 6" className={missed ? "fg-missed" : "fg-line fg-thin"} /><circle r="15" className={skin(missed)} />{!missed && <circle r="10.5" fill="#b8652b" />}</g>;
const Pills = ({ x, y, turn, missed }: Thing) => <g transform={at(x, y, turn)}><rect x="-14" y="-21" width="28" height="42" rx="5" className={skin(missed)} />{!missed && [-12, 0, 12].map((v) => <g key={v} className="fg-found"><circle cx="-6" cy={v} r="3.8" /><circle cx="6" cy={v} r="3.8" /></g>)}</g>;
const Glasses = ({ x, y, turn, missed }: Thing) => <g transform={at(x, y, turn)} className={missed ? "fg-missed" : "fg-line fg-thin"} fill="none"><circle cx="-11" r="8.5" /><circle cx="11" r="8.5" /><path d="M-3 -2Q0 -5 3 -2" /></g>;
const Glass = ({ x, y }: Thing) => <g transform={at(x, y)}><circle r="12" className="fg-paper fg-line fg-thin" /><circle r="8" className="fg-soft" /></g>;
const Bread = ({ x, y, missed }: Thing) => <g transform={at(x, y)}><circle r="17" className={skin(missed)} />{!missed && <ellipse rx="10" ry="7" fill="#d99a4e" />}</g>;
const Bowl = ({ x, y }: Thing) => <g transform={at(x, y)}><circle r="25" className="fg-paper fg-line fg-thin" /><circle r="19" fill="#e79a3c" /><circle cx="-6" cy="-5" r="2.4" fill="#6b9c4a" /><circle cx="5" cy="3" r="2.4" fill="#6b9c4a" /><circle cx="7" cy="-8" r="2.4" fill="#6b9c4a" /></g>;
const Spoon = ({ x, y }: Thing) => <g transform={at(x, y)} className="fg-line fg-thin"><ellipse cy="-16" rx="5" ry="7.5" className="fg-paper" /><path d="M0 -8V22" /></g>;
const Daisy = ({ x, y, size = 34, missed }: Thing & { size?: number }) => <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})`}>{MARK_ANGLES.map((a) => <path key={a} d={MARK} transform={`rotate(${a} 50 50)`} className={missed ? "fg-missed" : "fg-found"} />)}</g>;
/** Someone at the table, from above: shoulders and a head. */
const Person = ({ x, y, turn = 0, other = false }: Thing & { other?: boolean }) => <g transform={at(x, y, turn)}><ellipse cy="8" rx="35" ry="15" className={other ? "fg-right" : "fg-ink"} /><circle r="16" className={other ? "fg-right" : "fg-ink"} stroke="var(--surface)" strokeWidth="3.5" /></g>;

function Attention() {
  return (
    <svg viewBox="0 0 360 244">
      <rect x="14" y="8" width="332" height="164" rx="22" className="fg-paper fg-line" />
      <path d="M184 204L180 10H324A20 20 0 0 1 344 30V150Z" fill="var(--right)" opacity=".17" />
      <Mug x={58} y={54} missed /><Pills x={62} y={122} turn={-10} missed /><Glasses x={122} y={80} turn={-8} missed />
      <Bowl x={246} y={104} /><Spoon x={292} y={104} /><Glass x={314} y={44} /><Bread x={214} y={42} />
      <Person x={180} y={212} />
    </svg>
  );
}

const FOOD: ReactNode = (
  <>
    <path d="M-4 -56A56 56 0 0 0 -49 -27L-4 -14Z" fill="#f08a24" /><path d="M-4 -10L-51 -23A56 56 0 0 0 -53 18L-4 14Z" fill="#fff6e4" stroke="#e4d5b8" strokeWidth="1.5" />
    {[[-14, 24], [-24, 26], [-34, 28], [-44, 27], [-12, 34], [-22, 36], [-32, 38], [-40, 36], [-10, 44], [-20, 46], [-29, 47], [-12, 53]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.7" fill="#5f9a45" />)}
  </>
);
const Dish = ({ x, turn = 0 }: { x: number; turn?: number }) => <g transform={at(x, 104)}><circle r="78" fill="#fff" stroke="#cfc3de" strokeWidth="1.5" /><circle r="65" fill="none" stroke="#2a1140" strokeWidth="2.4" /><g transform={`rotate(${turn})`}>{FOOD}</g></g>;
function PlateTurn() {
  return (
    <svg viewBox="0 0 360 190">
      <Dish x={86} /><Dish x={274} turn={180} />
      <path d="M132 26C158 4 202 4 226 24" className="fg-line" /><path d="M228 9.5L227 25L211.5 24" className="fg-line" />
    </svg>
  );
}

/** The same twelve things on a table, and the way someone went through them. */
const SPOTS = [[36, 44], [70, 98], [104, 38], [58, 142], [122, 112], [146, 58], [196, 36], [226, 92], [260, 46], [206, 140], [288, 118], [312, 62]];
const ALL = [2, 0, 1, 3, 4, 5, 6, 8, 11, 10, 7, 9], RIGHT = [11, 8, 6, 7, 10, 9];
function Search({ order }: { order: number[] }) {
  return (
    <svg viewBox="0 0 348 226">
      <rect x="6" y="6" width="336" height="166" rx="22" className="fg-paper fg-line" />
      <path d={`M${order.map((i) => SPOTS[i].join(" ")).join("L")}`} className="fg-path" opacity=".5" />
      {SPOTS.map(([x, y], i) => (order.includes(i) ? <circle key={i} cx={x} cy={y} r="11.5" className="fg-found" /> : <circle key={i} cx={x} cy={y} r="10.5" className="fg-missed" />))}
      <path d="M24 204H324" className="fg-line" />
      <path d={`M${order === ALL ? 157 : 226} 190V218`} stroke="var(--marigold)" strokeWidth="8" strokeLinecap="round" />
      <path d="M174 197V211" className="fg-line fg-thin" opacity=".45" />
    </svg>
  );
}
const Pair = ({ a, b }: { a: [string, ReactNode]; b: [string, ReactNode] }) => (
  <div className="grid gap-x-9 gap-y-8 sm:grid-cols-2">{[a, b].map(([t, x]) => <div key={t}><p className="display m-0 mb-3 text-[20px] leading-tight">{t}</p>{x}</div>)}</div>
);
const TwoSearches = () => <Pair a={["Part of the field missing", <Search key="a" order={ALL} />]} b={["Neglect", <Search key="b" order={RIGHT} />]} />;

const Say = ({ x, y, end, children }: { x: number; y: number; end?: boolean; children: string }) => <text x={x} y={y} textAnchor={end ? "end" : "middle"} className="fg-words">{children}</text>;
function Room() {
  return (
    <svg viewBox="0 0 360 336">
      <rect x="5" y="5" width="350" height="326" rx="26" className="fg-paper fg-line" />
      <path d="M180 30V214" className="fg-line fg-thin" strokeDasharray="2 9" opacity=".5" />
      <circle cx="26" cy="31" r="6.5" className="fg-found" /><text x="39" y="36" className="fg-words">The side they miss</text>
      <circle cx="211" cy="31" r="6.5" className="fg-right" /><text x="224" y="36" className="fg-words">They notice this</text>
      <rect x="24" y="72" width="13" height="78" rx="4" className="fg-ink" /><Say x={57} y={116}>TV</Say>
      <circle cx="122" cy="96" r="29" className="fg-soft" /><Daisy x={122} y={96} size={42} /><Say x={122} y={146}>Flowers</Say>
      <Person x={84} y={218} turn={62} other /><Say x={74} y={278}>You</Say>
      <rect x="232" y="84" width="98" height="84" rx="16" className="fg-soft" />
      <Glasses x={257} y={112} /><rect x="292" y="94" width="20" height="36" rx="5" className="fg-ink" /><Glass x={262} y={146} /><circle cx="302" cy="148" r="8" className="fg-found" />
      <Say x={281} y={192}>Glasses, phone,</Say><Say x={281} y={211}>water, call button</Say>
      <Person x={184} y={268} /><Say x={184} y={316}>The person you care for</Say>
    </svg>
  );
}

const LINES = [118, 104, 122, 96, 112, 60, 0, 120, 108, 116, 100, 46];
const Sheet = ({ x, cut }: { x: number; cut?: boolean }) => (
  <g transform={at(x, 6)}>
    <rect width="164" height="218" rx="12" fill="#fff" stroke="#cfc3de" strokeWidth="1.5" />
    {!cut && <rect x="13" y="14" width="9" height="190" rx="4.5" className="fg-found" />}
    {LINES.map((w, i) => (w ? <g key={i} transform={at(31, 20 + i * 15.6)}>{cut ? <><rect width={Math.min(46, w)} height="6.5" rx="3.2" fill="none" stroke="#c97400" strokeWidth="1.6" strokeDasharray="4 3.5" />{w > 52 && <rect x="52" width={w - 52} height="6.5" rx="3.2" fill="#2a1140" />}</> : <rect width={w} height="6.5" rx="3.2" fill="#2a1140" />}</g> : null))}
  </g>
);
const PageLine = () => <svg viewBox="0 0 360 230"><Sheet x={6} cut /><Sheet x={190} /></svg>;

function Walk() {
  const spots: [x: number, y: number, words: string, wx: number, wy: number][] = [[160, 53, "A hot drink", 138, 58], [190, 128, "The door frame", 170, 113], [150, 206, "A low table", 128, 211], [176, 274, "The edge of a rug", 154, 279]];
  return (
    <svg viewBox="0 0 360 340">
      <rect x="8" y="8" width="344" height="324" rx="20" className="fg-paper fg-line" /><path d="M8 128H190M270 128H352" className="fg-line" />
      <rect x="170" y="26" width="140" height="54" rx="14" className="fg-soft" /><Mug x={196} y={53} /><circle cx="262" cy="53" r="18" className="fg-paper fg-line fg-thin" /><circle cx="262" cy="53" r="11" className="fg-soft" />
      <rect x="150" y="186" width="50" height="40" rx="9" className="fg-soft" /><rect x="176" y="250" width="116" height="46" rx="8" className="fg-soft" />
      <path d="M231 290C224 262 238 232 231 204S224 142 231 98" className="fg-line" strokeDasharray="1 11" strokeWidth="5" />
      <Person x={231} y={302} />
      {spots.map(([x, y, t, wx, wy], i) => <g key={t}><circle cx={x} cy={y} r="13.5" className="fg-found" /><text x={x} y={y + 5.4} textAnchor="middle" fill="#2a1140" style={{ font: "800 15px var(--font-display)" }}>{i + 1}</text><Say x={wx} y={wy} end>{t}</Say></g>)}
    </svg>
  );
}

function Tray({ all }: { all?: boolean }) {
  return (
    <svg viewBox="0 0 330 178">
      <rect x="6" y="6" width="318" height="166" rx="26" className="fg-paper fg-line" /><rect x="18" y="18" width="294" height="142" rx="17" className="fg-soft" />
      {all && <><Mug x={62} y={56} /><Pills x={66} y={118} turn={-8} /><Bread x={120} y={92} /></>}
      <Bowl x={222} y={96} /><Spoon x={268} y={98} /><Glass x={288} y={46} />
    </svg>
  );
}
const HisView = () => <Pair a={["What’s on the tray", <Tray key="a" all />]} b={["What he notices", <Tray key="b" />]} />;

/** Four sheets of paper, the way someone who misses the left might leave them. */
const Paper = ({ t, children }: { t: string; children: ReactNode }) => (
  <div><svg viewBox="0 0 168 126"><rect x="1" y="1" width="166" height="124" rx="13" fill="#fff" stroke="#cfc3de" strokeWidth="1.5" />{children}</svg><p className="m-0 mt-2.5 text-[16.5px] leading-snug font-semibold">{t}</p></div>
);
const RINGS = [[20, 24, 0], [46, 58, 1], [26, 94, 0], [68, 28, 0], [70, 92, 1], [92, 60, 0], [112, 24, 0], [122, 88, 0], [146, 50, 1], [148, 102, 0], [98, 104, 1], [142, 18, 0]];
const pencil = { fill: "none", stroke: "#2a1140", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function FourTests() {
  const numbers = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-9">
      <Paper t="Find every whole circle">
        {RINGS.map(([x, y, gap]) => <g key={`${x} ${y}`} transform={at(x, y)}><path d={gap ? "M-6 -5A8 8 0 1 1 -6 5" : "M-8 0A8 8 0 1 1 8 0A8 8 0 1 1 -8 0"} {...pencil} strokeWidth={2} />{!gap && x > 86 && <path d="M-11 10L11 -10" stroke="#ffb11a" strokeWidth="4.5" strokeLinecap="round" />}</g>)}
      </Paper>
      <Paper t="Mark the middle of a line">{[28, 63, 98].map((y, i) => <g key={y}><path d={`M${[14, 30, 20][i]} ${y}H${[152, 140, 156][i]}`} {...pencil} /><path d={`M${[108, 104, 113][i]} ${y - 9}V${y + 9}`} stroke="#ffb11a" strokeWidth="5" strokeLinecap="round" /></g>)}</Paper>
      <Paper t="Copy a flower">
        <g transform="translate(49 14) scale(.7)">{MARK_ANGLES.slice(0, 4).map((a) => <path key={a} d={MARK} transform={`rotate(${a} 50 50)`} {...pencil} strokeWidth={3.4} />)}<circle cx="50" cy="50" r="8" {...pencil} strokeWidth={3.4} /></g>
        <path d="M84 60C85 84 82 100 84 116" {...pencil} /><path d="M84 100C94 90 104 92 108 96C100 104 92 106 84 100Z" {...pencil} />
      </Paper>
      <Paper t="Draw a clock">
        <circle cx="84" cy="63" r="52" {...pencil} />
        {numbers.map((n, i) => { const a = ((4 + i * 15.6) * Math.PI) / 180; return <text key={n} x={84 + Math.sin(a) * 42} y={63 - Math.cos(a) * 42 + 4} textAnchor="middle" fill="#2a1140" style={{ font: "700 11px var(--font-display)" }}>{n}</text>; })}
        <path d="M84 63L104 44M84 63V84" {...pencil} />
      </Paper>
    </div>
  );
}

const WEEKS = [1, 2, 2, 1, 3, 2, 4, 3];
const Weeks = () => <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">{WEEKS.map((l, i) => <FlowerTile key={i} petals={flowerFrom(l, 6, 6, 6)} />)}</div>;

/** Empty lines, for a page that's meant to be printed. */
const Notes = () => <div className="flex flex-col gap-10 pt-3 pb-2">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="block border-b-2 border-input/60" />)}</div>;
/** The test bench's own chart (tools/scripts/bench-chart.ts), on the white it's drawn for. */
const Bench = () => <img src="/img/bench.svg" alt="" width={720} height={420} loading="lazy" className="block h-auto w-full rounded-3xl bg-white p-4 md:p-7" />;

/** `live`: something to try, not a picture. `bare`: it brings its own ground. `narrow`: a tall one, kept to a readable width. */
export const FIGURES: Record<string, { Draw: ComponentType; live?: boolean; bare?: boolean; narrow?: boolean }> = {
  attention: { Draw: Attention, narrow: true }, "plate-turn": { Draw: PlateTurn }, "two-searches": { Draw: TwoSearches }, room: { Draw: Room, narrow: true }, "page-line": { Draw: PageLine, narrow: true },
  walk: { Draw: Walk, narrow: true }, "his-view": { Draw: HisView }, "four-tests": { Draw: FourTests }, weeks: { Draw: Weeks, bare: true }, notes: { Draw: Notes }, bench: { Draw: Bench, bare: true }, "line-test": { Draw: LineTest, live: true },
};

/** Two header pictures the kit doesn't have: a doorway whose left edge is the one that's bumped, and a daisy nobody has
 *  noticed is half gone. */
export function DrawnArt({ name, className }: { name: string; className?: string }) {
  if (name === "half-daisy") return <svg viewBox="50 0 50 100" aria-hidden="true" className={cn("block", className)}>{MARK_ANGLES.slice(0, 4).map((a) => <path key={a} d={MARK} transform={`rotate(${a} 50 50)`} fill="var(--foreground)" />)}</svg>;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("block", className)}>
      <path d="M71 93V20.5L45 31V93Z" fill="var(--foreground)" opacity=".2" /><circle cx="50.5" cy="60" r="2.6" fill="var(--foreground)" />
      <path d="M50 6H67A15 15 0 0 1 82 21V93H71V22A5 5 0 0 0 66 17H50Z" fill="var(--foreground)" />
      <path d="M50 6H33A15 15 0 0 0 18 21V93H29V22A5 5 0 0 1 34 17H50Z" className="art-lit" />
      <path d="M5 94.5H95" stroke="var(--foreground)" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
