// The one-page practice report a therapist prints, or saves as a PDF, for a file. Ink on white, laid out like a clinical
// report: who and when, the answer, what stands out, a table of results, the course over time and the latest search, every
// round, the plan and the last note, a line to sign, and a footer that says plainly what Purna is not. Only the values
// change. It isn't on screen: "Print" draws it, prints only this, and takes it away.
import { createPortal } from "react-dom";
import { flowerOfAll } from "@/components/clinic/first-look";
import { places } from "@/components/clinic/course";
import { Flower, Logo } from "@/components/brand/flower";
import { Replay } from "@/components/purna/replay";
import { compared } from "@/lib/change";
import { COMPARE, ends, findings, headline } from "@/lib/findings";
import { Dots } from "@/components/purna/check-strips";
import { checksOf, countWords, practiceOf, reachOf } from "@/lib/checks";
import { fix, fmtDate, signed, titleCase } from "@/lib/format";
import { planLine } from "@/lib/progress-note";
import { COMFORT_WORDS, dayToDay, levelWords, patientSide, playedOn, sessionSide, toCard, type PlayedOn } from "@/lib/session";
import type { Note, Plan, SessionJson } from "@/lib/types";
import { foundBeforeHint } from "../../../../../Assets/Scripts/Core/Report";
import "./summary-sheet.css";

const long = (iso: string) => fmtDate(iso, { day: "numeric", month: "long", year: "numeric" }), short = (iso: string) => fmtDate(iso, { day: "numeric", month: "short", year: "numeric" });
const mean = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const DEVICE: Record<PlayedOn, string> = { browser: "a screen, in a browser", headset: "a headset, in its browser", glasses: "glasses" };
/** Rounds the page has room for. */
const ROWS = 10, FEWER = 8;          // fewer when the checks need the room, so it all stays on one page

export function SummarySheet({ name, sessions, plan, notes, note, source }: { name: string; /** Newest first. */ sessions: SessionJson[]; plan: Plan | null; notes: Note[]; note?: string; source?: string }) {
  const practice = practiceOf(sessions), checks = checksOf(sessions), latest = practice[0] ?? sessions[0], first = sessions[sessions.length - 1], last = sessions[0], listed = practice.slice(0, checks.length ? FEWER : ROWS);
  if (!latest) return null;
  const right = patientSide(sessions) === "R", [side, other] = right ? ["Right", "Left"] : ["Left", "Right"], pair = ends(sessions), k = pair?.k ?? 0, said = headline(sessions), all = findings(sessions);
  const share = (s: SessionJson, r: boolean) => { const [h, t] = r ? [s.near.rightHits, s.near.rightTotal] : [s.near.leftHits, s.near.leftTotal]; return t ? (h / t) * 100 : null; };
  const lines = (s: SessionJson) => s.bisection?.meanDevPct ?? null, before = (s: SessionJson) => { const b = foundBeforeHint(s); return b && b.total ? (b.found / b.total) * 100 : null; };
  const row = (measure: string, get: (s: SessionJson) => number | null, d: number, unit: string) => {
    const a = pair ? mean(pair.first.map(get)) : null, b = pair ? mean(pair.now.map(get)) : null, f = (x: number | null) => (x === null ? "–" : fix(x, d) + unit);
    return { measure, latest: f(get(latest)), a: f(a), b: f(b), change: a === null || b === null ? "–" : signed(b - a, d) + unit };
  };
  const rows = [
    row(`${side} side found`, (s) => share(s, right), 0, "%"), row(`${side} found before any hint`, before, 0, "%"), row(`${other} side found`, (s) => share(s, !right), 0, "%"),
    row("Centre of Cancellation", (s) => s.near.coc, 2, ""), row("Hints a round", (s) => s.cues.hint1 + s.cues.hint2, 1, ""), row(`Turned ${side.toLowerCase()}, at most`, (s) => (right ? s.head.maxRightDeg : s.head.maxLeftDeg), 0, "°"),
    ...(sessions.some((s) => lines(s) !== null) ? [row("Line halving, + is right", lines, 0, "%")] : []),
  ];
  const sides = new Set(sessions.map(sessionSide)).size > 1, felt = { fine: 0, tired: 0, dizzy: 0, none: 0 };
  for (const s of sessions) felt[s.comfort ?? "none"]++;
  const stand = [...all.filter((f) => f.group === "search" && f.id !== "nothing").slice(0, 4), ...all.filter((f) => ["dizzy", "level", "few"].includes(f.id)).slice(0, 2)];
  const id = `PUR-${latest.startedAt.slice(0, 10).replace(/-/g, "")}-${latest.sessionId.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()}`;

  // A direct child of <body>, so printing can hide everything else with one rule.
  return createPortal(
    <article id="summary-sheet" aria-hidden="true" className="summary-sheet">
      <header className="ss-letter"><Logo className="ss-logo" /><div><b>Home practice report for spatial neglect</b><span>{long(new Date().toISOString())}</span></div></header>

      <section className="ss-top">
        <div>
          <h1>{name}</h1>
          <p className="ss-meta">{countWords(sessions)}, {sessions.length > 1 ? `${short(first.startedAt)} to ` : ""}{short(last.startedAt)}. Practising for the {side.toLowerCase()} side, {source ? `played by ${source}` : `on ${[...new Set(sessions.map(playedOn))].map((d) => DEVICE[d]).join(" and ")}`}. Table cancellation, {latest.settings.check ? "checks only" : `${levelWords(latest)} level at the latest round`}.</p>
          <p className="ss-answer">{said.line}</p>
          <p className="ss-why">{said.why}</p>
          {note && <p className="ss-demo">{note}</p>}
        </div>
        <div className="ss-flowers">{(pair ? [["First", pair.first], ["Latest", pair.now]] as const : [["Latest", [latest]]] as const).map(([w, ss]) => <figure key={w}><Flower petals={flowerOfAll([...ss])} ground="light" /><figcaption>{ss.length > 1 ? `${w} ${ss.length} rounds` : "Latest round"}</figcaption></figure>)}</div>
      </section>

      {stand.length > 0 && <section className="ss-sec"><h2>What stands out</h2><ul className="ss-find">{stand.map((f) => <li key={f.id}><b>{f.title}.</b> {f.numbers}</li>)}</ul></section>}

      <div className="ss-two">
        <section className="ss-sec">
          <h2>Results<em>{pair ? `mean of the first ${k} rounds, and of the last ${k}${pair.at}` : `compared from 4 rounds${compared(practice.map(toCard)).length < COMPARE ? "" : " like the latest one"} on`}</em></h2>
          <table className="ss-results">
            <thead><tr><th>Measure</th><th>Latest</th><th>First {k || ""}</th><th>Last {k || ""}</th><th>Change</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.measure}><th scope="row">{r.measure}</th><td className="ss-strong">{r.latest}</td><td>{r.a}</td><td>{r.b}</td><td className="ss-strong">{r.change}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="ss-sec"><h2>Found on each side<em>one point a round</em></h2><Course sessions={practice} right={right} /><p className="ss-cap">Solid: left. Dashed: right.{practice.length >= 4 ? " Shaded: their usual change from one round to the next." : ""}</p></section>
      </div>

      {checks.length > 0 && (
        <section className="ss-sec">
          <h2>Checks<em>the same kind of table every time, no hints. One or two either way may be chance</em></h2>
          <div className="ss-checks">{(checks.length > 4 ? [...checks.slice(0, 3), checks[checks.length - 1]] : checks).slice().reverse().map((s) => { const n = s.near, reach = reachOf(s); return <p key={s.sessionId}><b>{fmtDate(s.startedAt)}</b><span>{n.leftHits}/{n.leftTotal}</span>{reach && <Dots reach={reach} paper />}<span>{n.rightHits}/{n.rightTotal}</span><span className="ss-coc">CoC {fix(n.coc)}</span></p>; })}</div>
        </section>
      )}

      <div className="ss-two ss-wide">
        <section className="ss-sec">
          <h2>Rounds<em>{listed.length < practice.length ? `the latest ${listed.length} of ${practice.length}` : "latest first"}</em></h2>
          <table className="ss-table">
            <thead><tr><th>Date</th><th>Level</th>{sides && <th>Side</th>}<th>Left</th><th>Right</th><th>CoC</th><th>Hints</th><th>Turned</th><th>Broken, gap L/R</th><th>Lines</th><th>Felt</th></tr></thead>
            <tbody>
              {listed.map((s) => (
                <tr key={s.sessionId}>
                  <td>{fmtDate(s.startedAt)}</td><td>{titleCase(s.settings.preset)}</td>{sides && <td>{sessionSide(s) === "R" ? "Right" : "Left"}</td>}<td>{s.near.leftHits}/{s.near.leftTotal}</td><td>{s.near.rightHits}/{s.near.rightTotal}</td><td>{fix(s.near.coc)}</td><td>{s.cues.hint1 + s.cues.hint2}</td>
                  <td>{Math.round(sessionSide(s) === "R" ? s.head.maxRightDeg : s.head.maxLeftDeg)}°</td><td>{s.near.fpChipLeft}/{s.near.fpChipRight}</td><td>{lines(s) === null ? "–" : `${signed(lines(s), 0)}%`}</td><td>{s.comfort ? COMFORT_WORDS[s.comfort] : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="ss-sec"><h2>Latest search<em>{fmtDate(latest.startedAt)}</em></h2><Replay session={latest} animate={false} /><p className="ss-cap">From above. Numbers: the order found. Dashed: never found. Open rings: broken.</p></section>
      </div>

      <div className="ss-cols">
        <section className="ss-sec"><h2>Next round</h2><p>{plan ? `${planLine(plan)}. Set ${short(plan.setAt)}.` : "None set. Purna picks the level from the latest rounds."}</p><p className="ss-quiet">How rounds felt: fine {felt.fine}, tired {felt.tired}, dizzy {felt.dizzy}{felt.none ? `, not asked ${felt.none}` : ""}.</p></section>
        <section className="ss-sec"><h2>Last note to the family</h2><p className="ss-note">{notes.length ? `${notes[0].text} (${short(notes[0].createdAt)})` : "None yet."}</p></section>
      </div>

      <p className="ss-read"><b>Reading it.</b> Centre of Cancellation (CoC): where the finds sat on average, −1 all left to +1 all right. Turned: the head on glasses or a headset, the view on a screen. Line halving: how far the marks fell from the middle, as a share of half the line. Cut-offs from paper tests don’t apply here: read the change over time.</p>
      <div className="ss-sign"><p>Reviewed by<span /></p><p>Signature<span /></p><p>Date<span /></p></div>
      <footer className="ss-foot"><p><b>Practice record, not a diagnosis.</b> Purna is a practice tool, not a medical device, and no regulator has cleared it. It’s been tested so far only with simulated players. The first pilot with people who have neglect is in preparation. For a qualified clinician to read beside standard assessments.</p><p className="ss-legal"><span>Purna, {typeof location === "undefined" ? "" : location.host}</span><span>{id}</span></p></footer>
    </article>,
    document.body,
  );
}

/** Both sides over the rounds, with their usual ups and downs shaded round the side being practised. */
function Course({ sessions, right }: { sessions: SessionJson[]; right: boolean }) {
  const list = sessions.slice().reverse(), W = 330, H = 132, L = 35, R = 8, T = 8, B = 18, xs = places(list.map((s) => s.startedAt), Math.min(0.05, 1 / list.length)).map((v) => L + 8 + v * (W - L - R - 16)), y = (v: number) => T + (1 - v) * (H - T - B);
  const of = (r: boolean) => list.map((s) => { const [h, t] = r ? [s.near.rightHits, s.near.rightTotal] : [s.near.leftHits, s.near.leftTotal]; return t ? h / t : 0; }), band = dayToDay(of(right)), fit = (v: number) => y(Math.max(0, Math.min(1, v)));
  const every = Math.max(1, Math.ceil(list.length / 6)), color = (r: boolean) => (r ? "var(--right)" : "var(--left)");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ss-course">
      {[0, 0.5, 1].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth=".8" /><text x={L - 5} y={y(v) + 3} textAnchor="end">{v * 100}%</text></g>)}
      {band && <polygon points={[...band.centre.map((c, i) => `${xs[i]},${fit(c! + band.spread)}`), ...band.centre.map((c, i) => `${xs[i]},${fit(c! - band.spread)}`).reverse()].join(" ")} fill={color(right)} fillOpacity=".15" />}
      {[false, true].map((r) => <g key={String(r)}><polyline points={of(r).map((v, i) => `${xs[i]},${y(v)}`).join(" ")} fill="none" stroke={color(r)} strokeWidth={r === right ? 2 : 1.4} strokeDasharray={r ? "5 3.5" : undefined} strokeLinejoin="round" />{of(r).map((v, i) => <circle key={i} cx={xs[i]} cy={y(v)} r={r === right ? 2.9 : 2.2} fill={color(r)} stroke="#fff" strokeWidth="1" />)}</g>)}
      {list.map((s, i) => (list.length - 1 - i) % every === 0 && <text key={i} x={xs[i]} y={H - 4} textAnchor="middle">{fmtDate(s.startedAt)}</text>)}
    </svg>
  );
}
