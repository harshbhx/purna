// The drawing on /trust: where the data goes, as a floor plan. Four rooms, three doors, and Harsh's own. Pick something, and
// the lights go on in the rooms where it can be seen, in the order it gets there; the rest stay dark. Everything it shows is
// in words in the rooms too, so nothing depends on the light. The table under it holds all of it at once: for paper, for a
// screen reader, and for a browser that runs no scripts.
import { useState, type CSSProperties, type ReactNode } from "react";
import { FACE_LINE, FACES } from "@/lib/faces";
import { flowerFrom, petalFor } from "@/lib/flower";
import { DOORS, ROOMS, THINGS, type Door, type Glyph, type Room } from "./rooms";
import "./trust.css";

const DOOR_OF: Partial<Record<Room, Door>> = { cloud: "save", family: "key", therapist: "link" };

export function Plan() {
  const [id, setId] = useState(THINGS[0].id), thing = THINGS.find((t) => t.id === id)!;
  return (
    <div>
      <fieldset className="no-print m-0 min-w-0 border-0 p-0">
        <legend className="m-0 mb-3.5 p-0 text-[19px] font-semibold">What do you want to follow?</legend>
        <div className="tr-pick">
          {THINGS.map((t) => <label key={t.id}><input type="radio" name="follow" value={t.id} checked={t.id === id} onChange={() => setId(t.id)} /><span>{t.name}</span></label>)}
        </div>
      </fieldset>
      <p className="m-0 hidden print:block"><b>Drawn here: {thing.name[0].toLowerCase() + thing.name.slice(1)}.</b> The table below has all of it.</p>
      <p aria-live="polite" className="no-print m-0 mt-5 min-h-[3em] max-w-[64ch] text-[19px] text-night-muted md:min-h-0">{thing.line}</p>
      <div id="plan" data-thing={id} className="tr-plan">
        {ROOMS.map((r) => {
          const stop = thing.rooms[r.id], lit = stop.step !== undefined, door = DOOR_OF[r.id];
          return (
            <section key={r.id} aria-label={r.name} data-room={r.id} data-lit={lit || undefined} className="tr-room" style={{ "--step": stop.step ?? 0 } as CSSProperties}>
              <div className="tr-words"><h3 className="display m-0 text-[27px] leading-[1.1]">{r.name}</h3><p className="m-0 mt-2 text-[18px] leading-[1.42]">{stop.says}</p></div>
              <Furniture room={r.id} glyph={lit ? stop.glyph ?? thing.glyph : stop.glyph} />
              {door && <DoorWay says={thing.doors[door]} name={DOORS[door]} />}
              {r.id === "cloud" && <DoorWay harsh name="Harsh" />}
            </section>
          );
        })}
        <div aria-hidden="true" data-lit={thing.rooms.cloud.step !== undefined || undefined} className="tr-hall" style={{ "--step": thing.rooms.cloud.step ?? 0 } as CSSProperties} />
      </div>
      <details className="tr-all group">
        <summary>
          <span aria-hidden="true" className="relative size-9 shrink-0 rounded-full bg-[#fff3da] text-[#2a1140]"><span className="absolute top-1/2 left-1/2 h-[2.5px] w-4 -translate-1/2 rounded-full bg-current" /><span className="absolute top-1/2 left-1/2 h-4 w-[2.5px] -translate-1/2 rounded-full bg-current transition-transform duration-200 group-open:scale-y-0" /></span>
          All of it, as a table
        </summary>
        <table>
          <thead><tr><th scope="col">What</th>{ROOMS.map((r) => <th key={r.id} scope="col">{r.name}</th>)}</tr></thead>
          <tbody>{THINGS.map((t) => <tr key={t.id}><th scope="row"><b>{t.name}</b>{t.line}</th>{ROOMS.map((r) => <td key={r.id} data-h={r.name} data-lit={t.rooms[r.id].step !== undefined || undefined}>{t.rooms[r.id].says}</td>)}</tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

/** A gap in the wall and the door in it, with its sign. Open when it says something for what's being followed. */
function DoorWay({ says, name, harsh = false }: { says?: string; name: string; harsh?: boolean }) {
  return <span className={harsh ? "tr-door tr-harsh" : "tr-door"} data-open={says ? "" : undefined}><span className="tr-leaf" /><span className="tr-sign">{says ?? name}</span></span>;
}

/** The pigeonholes at Cloudflare: where each one is, and how a round's flower in it went (found on the left, on the right). */
const HOLES: [x: number, y: number, left: number, right: number][] = [[14, 14, 2, 6], [70, 14, 3, 6], [126, 14, 3, 5], [182, 14, 4, 6], [14, 70, 4, 6], [70, 70, 5, 6], [126, 70, 4, 6], [182, 70, 5, 6]];
/** How many of them each thing fills: every round ever saved, a few notes, one list. */
const FILLS: Partial<Record<Glyph, number>> = { round: 8, plate: 5, note: 3, print: 2, ip: 4, at: 3 };

/** What stands in each room, seen from above, with what's being followed lying on it. */
function Furniture({ room, glyph }: { room: Room; glyph?: Glyph }) {
  const on = (x: number, y: number, size: number, tilt = 0) => glyph && <g key={glyph} className="tr-glyph"><g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size / 48}) translate(-24 -24)`}>{mark(glyph)}</g></g>;
  const draw: Record<Room, ReactNode> = {
    // The rug and the table from Purna's own home, two chairs because nobody practises alone, and the screen they play on.
    device: (
      <>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={120 + 50 * Math.cos((a * Math.PI) / 180)} cy={88 + 50 * Math.sin((a * Math.PI) / 180)} r="31" className="tr-rug" />)}
        <circle cx="120" cy="88" r="52" className="tr-rug" />
        <rect x="97" y="140" width="46" height="30" rx="13" className="tr-pale" /><rect x="38" y="65" width="30" height="46" rx="13" className="tr-pale" />
        <circle cx="120" cy="88" r="55" className="tr-gold" />
        <rect x="93" y="54" width="54" height="68" rx="9" className="tr-dark" />
        {on(120, 88, 44)}
      </>
    ),
    // Eight pigeonholes: each saved round has its own.
    cloud: (
      <>
        <rect x="2" y="2" width="236" height="124" rx="17" className="tr-rug" />
        {HOLES.map(([x, y]) => <rect key={`${x} ${y}`} x={x} y={y} width="44" height="44" rx="8" className="tr-dark" />)}
        {glyph && <g key={glyph} className="tr-glyph">{HOLES.slice(0, FILLS[glyph] ?? 0).map(([x, y, l, r]) => <g key={`${x} ${y}`} transform={`translate(${x + 4} ${y + 4}) scale(.75)`}>{mark(glyph, l, r)}</g>)}</g>}
      </>
    ),
    // A sofa with its cushions, and a phone on the low table in front of it.
    family: (
      <>
        <rect x="6" y="4" width="188" height="66" rx="20" className="tr-rug" />
        <rect x="26" y="24" width="48" height="42" rx="10" className="tr-lilac" /><rect x="76" y="24" width="48" height="42" rx="10" className="tr-lilac" /><rect x="126" y="24" width="48" height="42" rx="10" className="tr-lilac" />
        <rect x="136" y="14" width="34" height="34" rx="9" transform="rotate(14 153 31)" className="tr-gold" />
        <rect x="52" y="80" width="96" height="58" rx="26" className="tr-pale" />
        <rect x="78" y="86" width="44" height="46" rx="9" className="tr-dark" />
        {on(100, 109, 36)}
      </>
    ),
    // A desk, a laptop, a cup, and a chair that's pushed back.
    therapist: (
      <>
        <rect x="72" y="96" width="56" height="40" rx="17" className="tr-rug" />
        <rect x="6" y="6" width="188" height="84" rx="13" className="tr-pale" />
        <rect x="62" y="12" width="76" height="50" rx="7" className="tr-dark" /><rect x="58" y="64" width="84" height="19" rx="6" className="tr-lilac" />
        <circle cx="168" cy="34" r="13" className="tr-gold" /><rect x="18" y="20" width="28" height="38" rx="3" className="tr-lilac" />
        {on(100, 37, 40)}
      </>
    ),
  };
  return <svg viewBox={room === "device" ? "0 0 240 174" : room === "cloud" ? "0 0 240 128" : "0 0 200 140"} aria-hidden="true" className="tr-furniture">{draw[room]}</svg>;
}

const PETAL = petalFor(12);
/** What's being followed, 48 by 48, in white and marigold on something dark. A round is its flower, so each one differs. */
function mark(glyph: Glyph, left = 4, right = 6): ReactNode {
  switch (glyph) {
    case "round": return <g transform="scale(.48)">{flowerFrom(left, 6, right, 6).map((p) => <path key={p.angle} d={PETAL} transform={`rotate(${p.angle} 50 50)`} fill={p.found ? (p.side === "L" ? "#ffb11a" : "#fff") : "none"} stroke={p.found ? "none" : "#c8a9f0"} strokeWidth="2.4" />)}</g>;
    case "plate": return <><circle cx="24" cy="24" r="21" fill="#fff" /><circle cx="24" cy="24" r="16" fill="none" stroke="#5b2f8f" strokeWidth="1.6" /><path d="M23 11.5A12.5 12.5 0 0 0 23 36.5Z" fill="#ffb11a" /></>;
    case "note": return <><path d="M8 7H40A5 5 0 0 1 45 12V30A5 5 0 0 1 40 35H22L12 45V35H8A5 5 0 0 1 3 30V12A5 5 0 0 1 8 7Z" fill="#fff" /><path d="M12 16.5H36M12 25.5H27" stroke="#2a1140" strokeWidth="3.6" strokeLinecap="round" /></>;
    case "face": return <g fill="none" stroke="#fff" strokeWidth={FACE_LINE} strokeLinecap="round" strokeLinejoin="round">{FACES.fine.map((l) => <path key={l.d} d={l.d} strokeWidth={l.wide} transform={l.right ? `translate(${l.right} 0)` : undefined} />)}</g>;
    case "key": return <g fill="none" stroke="#ffb11a" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="14" cy="24" r="9.5" /><path d="M23.5 24H45M37 24V34" /></g>;
    case "print": return <g fill="none" stroke="#c8a9f0" strokeWidth="3.6" strokeLinecap="round"><path d="M8 28V22A16 16 0 0 1 40 22V32" /><path d="M16 37V22A8 8 0 0 1 32 22V39" /><path d="M24 22V43" /></g>;
    case "ip": return <text x="24" y="34" textAnchor="middle" fill="#fff" style={{ font: "800 29px var(--font-display)" }}>IP</text>;
    case "at": return <text x="24" y="36" textAnchor="middle" fill="#ffb11a" style={{ font: "800 42px var(--font-display)" }}>@</text>;
  }
}
