// Things in a home seen from above, for the drawings in the guides (figures.tsx, figures-care.tsx). What's noticed is solid,
// what's missed is an outline in the colour of the left.
import { MARK, MARK_ANGLES } from "@/lib/flower";

export const at = (x: number, y: number, turn = 0) => `translate(${x} ${y})${turn ? ` rotate(${turn})` : ""}`;
export type Thing = { x: number; y: number; turn?: number; missed?: boolean };
const grown = (size?: number) => (size ? ` scale(${size})` : "");
const skin = (missed?: boolean) => (missed ? "fg-missed" : "fg-paper fg-line fg-thin");

/** Things on a table, seen from above. */
export const Mug = ({ x, y, turn, missed }: Thing) => <g transform={at(x, y, turn)}><path d="M14 -5C24 -7 24 9 13 6" className={missed ? "fg-missed" : "fg-line fg-thin"} /><circle r="15" className={skin(missed)} />{!missed && <circle r="10.5" fill="#b8652b" />}</g>;
export const Pills = ({ x, y, turn, missed }: Thing) => <g transform={at(x, y, turn)}><rect x="-14" y="-21" width="28" height="42" rx="5" className={skin(missed)} />{!missed && [-12, 0, 12].map((v) => <g key={v} className="fg-found"><circle cx="-6" cy={v} r="3.8" /><circle cx="6" cy={v} r="3.8" /></g>)}</g>;
export const Glasses = ({ x, y, turn, missed }: Thing) => <g transform={at(x, y, turn)} className={missed ? "fg-missed" : "fg-line fg-thin"} fill="none"><circle cx="-11" r="8.5" /><circle cx="11" r="8.5" /><path d="M-3 -2Q0 -5 3 -2" /></g>;
export const Glass = ({ x, y }: Thing) => <g transform={at(x, y)}><circle r="12" className="fg-paper fg-line fg-thin" /><circle r="8" className="fg-soft" /></g>;
export const Bread = ({ x, y, missed }: Thing) => <g transform={at(x, y)}><circle r="17" className={skin(missed)} />{!missed && <ellipse rx="10" ry="7" fill="#d99a4e" />}</g>;
export const Bowl = ({ x, y }: Thing) => <g transform={at(x, y)}><circle r="25" className="fg-paper fg-line fg-thin" /><circle r="19" fill="#e79a3c" /><circle cx="-6" cy="-5" r="2.4" fill="#6b9c4a" /><circle cx="5" cy="3" r="2.4" fill="#6b9c4a" /><circle cx="7" cy="-8" r="2.4" fill="#6b9c4a" /></g>;
export const Spoon = ({ x, y, turn, size }: Thing & { size?: number }) => <g transform={at(x, y, turn) + grown(size)} className="fg-line fg-thin"><ellipse cy="-16" rx="5" ry="7.5" className="fg-paper" /><path d="M0 -8V22" /></g>;
export const Daisy = ({ x, y, size = 34, missed }: Thing & { size?: number }) => <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})`}>{MARK_ANGLES.map((a) => <path key={a} d={MARK} transform={`rotate(${a} 50 50)`} className={missed ? "fg-missed" : "fg-found"} />)}</g>;
/** Someone at the table, from above: shoulders and a head. */
export const Person = ({ x, y, turn = 0, other = false }: Thing & { other?: boolean }) => <g transform={at(x, y, turn)}><ellipse cy="8" rx="35" ry="15" className={other ? "fg-right" : "fg-ink"} /><circle r="16" className={other ? "fg-right" : "fg-ink"} stroke="var(--surface)" strokeWidth="3.5" /></g>;
/** A fork, lying the way the spoon does. */
export const Fork = ({ x, y, turn, size }: Thing & { size?: number }) => <g transform={at(x, y, turn) + grown(size)} className="fg-line fg-thin"><path d="M-5 -23V-14Q-5 -7 0 -6Q5 -7 5 -14V-23M0 -23V22" /></g>;
export const Say = ({ x, y, end, size, children }: { x: number; y: number; end?: boolean; size?: number; children: string }) => <text x={x} y={y} textAnchor={end ? "end" : "middle"} className="fg-words" style={size ? { fontSize: size } : undefined}>{children}</text>;
/** A numbered place, for a list that says the same in words. */
export const Spot = ({ x, y, n }: { x: number; y: number; n: number }) => <g><circle cx={x} cy={y} r="13.5" className="fg-found" /><text x={x} y={y + 5.4} textAnchor="middle" fill="#2a1140" style={{ font: "800 15px var(--font-display)" }}>{n}</text></g>;
