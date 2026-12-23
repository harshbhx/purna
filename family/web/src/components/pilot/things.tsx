// The few plain things in the pilot's drawings: the information sheet, a paper test, the tablet, two cups, a phone. Each one
// stands on y = 0 and starts at x = 0. On white paper they need an edge: whoever draws them there sets --thing-edge.
const INK = "#2a1140", LILAC = "#c8a9f0", GOLD = "#ffb11a", WHITE = "#ffffff";
const edge = { stroke: "var(--thing-edge, none)", strokeWidth: 2 };

const Rows = ({ x, y, w }: { x: number; y: number; w: number[] }) => <>{w.map((v, i) => <rect key={i} x={x} y={y + i * 8} width={v} height="3.4" rx="1.7" fill={LILAC} />)}</>;
/** The information sheet, with the bright line down both its sides. */
export const Sheet = () => (
  <g transform="translate(6 -100) rotate(-4 36 50)">
    <rect width="72" height="98" rx="7" fill={WHITE} {...edge} /><rect x="7" y="9" width="5" height="80" rx="2.5" fill={GOLD} /><rect x="60" y="9" width="5" height="80" rx="2.5" fill={GOLD} />
    <rect x="19" y="12" width="26" height="6" rx="3" fill={INK} /><Rows x={19} y={26} w={[34, 30, 34, 26, 34, 31, 34, 20]} />
  </g>
);

/** A paper test on a clipboard: rings, some with a gap, and a stroke through the whole ones that were found. It's the same
 *  sheet with the same strokes in week 1 and in week 4: this is a drawing, not a result. */
const RINGS = [[20, 30, 0, 0], [41, 27, 1, 0], [62, 31, 0, 1], [19, 50, 1, 0], [41, 49, 0, 1], [63, 52, 1, 0], [20, 71, 0, 0], [42, 71, 1, 0], [62, 73, 0, 1], [20, 90, 1, 0], [42, 91, 0, 1], [63, 91, 1, 0]];
export const Test = () => (
  <g transform="translate(0 -108)">
    <rect width="82" height="107" rx="9" fill={LILAC} {...edge} /><rect x="7" y="12" width="68" height="88" rx="4" fill={WHITE} /><rect x="26" y="-6" width="30" height="16" rx="6" fill={GOLD} {...edge} />
    {RINGS.map(([x, y, gap, hit]) => (
      <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
        {!!hit && <path d="M-9 8L9 -8" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />}
        <path d={gap ? "M-4.6 -3.8A6 6 0 1 1 -4.6 3.8" : "M-6 0A6 6 0 1 1 6 0A6 6 0 1 1 -6 0"} fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      </g>
    ))}
  </g>
);

/** The tablet, with a table on it: whole ones, and two with a gap. */
export const Tablet = () => (
  <g transform="translate(0 -84)">
    <rect width="122" height="83" rx="10" fill="#170a26" stroke={LILAC} strokeWidth="3" /><rect x="9" y="9" width="104" height="65" rx="4" fill="#5d3a26" />
    {[[24, 26], [46, 20], [70, 28], [96, 22], [32, 50], [58, 46], [84, 54], [100, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.6" fill={i % 3 === 1 ? "none" : GOLD} stroke={GOLD} strokeWidth="1.8" strokeDasharray={i % 3 === 1 ? "20 8" : undefined} />)}
  </g>
);

/** A cup, for the talk at the end. `x`: its middle. */
export const Cup = ({ x, flip = false }: { x: number; flip?: boolean }) => (
  <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>
    <path d="M17 -27C30 -31 31 -11 15 -13" fill="none" stroke="var(--thing-edge, #ffffff)" strokeWidth="5" /><path d="M-19 -36H19L15 -6Q14 -1 8 -1H-8Q-14 -1 -15 -6Z" fill={WHITE} {...edge} />
    <path d="M-6 -45C-11 -51 0 -56 -5 -64M7 -45C2 -51 13 -56 8 -64" fill="none" stroke={LILAC} strokeWidth="3" strokeLinecap="round" />
  </g>
);

/** The therapist's call. */
export const Phone = () => (
  <g transform="translate(-13 -47)">
    <rect width="26" height="46" rx="6" fill={WHITE} {...edge} /><rect x="4" y="7" width="18" height="28" rx="2" fill={INK} /><circle cx="13" cy="40.5" r="2.2" fill={INK} />
    <path d="M-7 5A16 16 0 0 0 -7 23M33 5A16 16 0 0 1 33 23" fill="none" stroke={LILAC} strokeWidth="3" strokeLinecap="round" />
  </g>
);

/** A visit to the clinic, on the line: a full disc for one that's for the pilot, a ring for one they'd have anyway. */
export const Visit = ({ x, usual = false }: { x: number; usual?: boolean }) => <circle cx={x} r="11" fill={usual ? "var(--background)" : "var(--thing-visit, #ffb11a)"} stroke="var(--thing-visit, #ffb11a)" strokeWidth="5" />;

/** What stands at each stop, on a line `thick` wide. The visits lie in the line, everything else stands on it. */
export const Before = ({ thick }: { thick: number }) => <><Visit x={11} usual /><g transform={`translate(42 ${-thick / 2})`}><Sheet /></g></>;
export const One = ({ thick }: { thick: number }) => <><Visit x={11} /><Visit x={49} /><g transform={`translate(74 ${-thick / 2}) scale(.9)`}><Test /></g><g transform={`translate(158 ${-thick / 2}) scale(.82)`}><Tablet /></g></>;
export const Four = ({ thick }: { thick: number }) => <><Visit x={11} /><g transform={`translate(0 ${-thick / 2})`}><g transform="translate(40 0) scale(.9)"><Test /></g><Cup x={160} flip /><Cup x={212} /></g></>;
