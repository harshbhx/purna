// The one-page practice report a therapist prints, or saves as a PDF, for a file. Ink on white, in two halves. The first is for
// a doctor with twenty seconds: the therapist's own words, what has changed, how much was practised, what the family noticed, what
// to watch and what's next. The second is for the record: what stands out, a table of results, the course, the checks, the latest
// rounds and search, a line to sign, and a footer that says plainly what Purna is not. It isn't on screen: "Print" draws it,
// prints only this, and takes it away.
import { createPortal } from "react-dom";
import { flowerOfAll } from "@/components/clinic/first-look";
import { places } from "@/components/clinic/course";
import { Minutes } from "@/components/clinic/minutes";
import { Flower, Logo } from "@/components/brand/flower";
import { Replay } from "@/components/purna/replay";
import { comparedDays } from "@/lib/change";
import { COMPARE, ends, findings, headline } from "@/lib/findings";
import { Dots } from "@/components/purna/check-strips";
import { checksOf, countWords, practiceOf, reachOf } from "@/lib/checks";
import { reasonsOf } from "@/lib/clinic";
import { dayRounds, inDays, levelsOf } from "@/lib/days";
import { fix, fmtDate, signed, titleCase } from "@/lib/format";
import { SEEN, SEEN_KINDS, twoWeeks } from "@/lib/noticed-weeks";
import { amountWords, practiceLine, practised } from "@/lib/practice";
import { planLine } from "@/lib/progress-note";
import { COMFORT_WORDS, dayToDay, levelWords, patientSide, playedOn, sessionSide, toCard, type PlayedOn } from "@/lib/session";
import { amountFor } from "@/lib/ten-minutes";
import type { Amount, Note, NoticedDay, Plan, SessionCard, SessionJson, Standing } from "@/lib/types";
import { briefOf, suggestNext } from "../../../../../Assets/Scripts/Core/Next";
import "./summary-sheet.css";

const long = (iso: string) => fmtDate(iso, { day: "numeric", month: "long", year: "numeric" }), short = (iso: string) => fmtDate(iso, { day: "numeric", month: "short", year: "numeric" });
const mean = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const DEVICE: Record<PlayedOn, string> = { browser: "a screen, in a browser", headset: "a headset, in its browser", glasses: "glasses" };
/** Days the page has room for. */
const ROWS = 8, FEWER = 6;           // fewer when the checks need the room, so it all stays on one page

export function SummarySheet({ name, sessions, before = [], plan, standing = null, amount = null, notes, noticed = [], words = "", note, source }: { name: string; /** Newest first. */ sessions: SessionJson[]; /** The lines of older rounds. */ before?: SessionCard[]; /** What comes next. */ plan: Plan | null; standing?: Standing | null; amount?: Amount | null; notes: Note[]; noticed?: NoticedDay[]; /** The therapist's own, for this page only. */ words?: string; note?: string; source?: string }) {
  const practice = practiceOf(sessions), checks = checksOf(sessions), latest = practice[0] ?? sessions[0], first = sessions[sessions.length - 1], last = sessions[0], days = dayRounds(practice), listed = days.slice(0, checks.length ? FEWER : ROWS), of = new Map(inDays(practice).map((d) => [d.rounds[0].sessionId, d.rounds])), many = days.some((d) => d.many > 1);
  if (!latest) return null;
  const right = patientSide(sessions) === "R", [side, other] = right ? ["Right", "Left"] : ["Left", "Right"], pair = ends(sessions, before), k = pair?.k ?? 0, said = headline(sessions, before), all = findings(sessions, before);
  const share = (h: number, t: number) => (t ? (h / t) * 100 : null), side100 = (c: SessionCard, r: boolean) => (r ? share(c.rightHits, c.rightTotal) : share(c.leftHits, c.leftTotal));
  const lines = (s: SessionJson) => s.bisection?.meanDevPct ?? null, full = new Map(practice.map((s) => [s.sessionId, s])), today = days.length ? of.get(days[0].sessionId)!.map(toCard) : [];
  const row = (measure: string, get: (c: SessionCard) => number | null, d: number, unit: string) => {
    const [a, b, z] = [pair?.first, pair?.now, today].map((cs) => (cs ? mean(cs.map(get)) : null)), f = (x: number | null) => (x === null ? "–" : fix(x, d) + unit);
    return { measure, latest: f(z), a: f(a), b: f(b), change: a === null || b === null ? "–" : signed(b - a, d) + unit };
  };
  const rows = [
    row(`${side} side found`, (c) => side100(c, right), 0, "%"), row(`${side} found without a hint`, (c) => (typeof c.alone === "number" ? share(c.alone, right ? c.rightTotal : c.leftTotal) : null), 0, "%"), row(`${other} side found`, (c) => side100(c, !right), 0, "%"),
    row("Centre of Cancellation", (c) => c.coc, 2, ""), row("Hints a round", (c) => c.hints, 1, ""),
    ...(sessions.some((s) => lines(s) !== null) ? [row("Line halving, + is right", (c) => { const s = full.get(c.id); return s ? lines(s) : null; }, 0, "%")] : []),
  ];
  const sides = new Set(sessions.map(sessionSide)).size > 1, felt = { fine: 0, tired: 0, dizzy: 0, none: 0 };
  for (const s of sessions) felt[s.comfort ?? "none"]++;
  const stand = [...all.filter((f) => f.group === "search" && f.id !== "nothing").slice(0, 2), ...all.filter((f) => ["level", "few"].includes(f.id)).slice(0, 1)].slice(0, 2);
  // The first half: a label and a sentence or two for each thing a doctor asks.
  const now = Date.now(), done = practised(sessions, now)!, w = twoWeeks(noticed, new Date(now)), seen = SEEN_KINDS.map((x) => ({ x, n: w.of(x) })).filter(({ n }) => n[0] > 0).sort((a, b) => b.n[0] - a.n[0]);
  const watch = reasonsOf(sessions, {}, now, { notes, plan, standing }).map((r) => `${r.text}${r.kind === "other" ? ". A sudden change can be a new stroke" : ""}.${r.done ? ` ${r.done}.` : ""}`), chance = !!pair && pair.change.is !== "more" && pair.change.is !== "less";
  const home = seen.length ? `${seen.slice(0, 2).map(({ x, n }) => `${SEEN[x]} on ${n[0]} of ${w.notes[0]} days with a note${w.notes[1] ? ` (${n[1]} of ${w.notes[1]} before)` : ""}`).join(". ")}. What the family saw in the last 14 days, not a scale.` : w.notes[0] ? `The family looked on ${w.notes[0]} of the last 14 days and noticed nothing.` : "The family has made no notes in the last 14 days.";
  const once = plan && !plan.stands ? plan : null, up = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
  const id = `PUR-${latest.startedAt.slice(0, 10).replace(/-/g, "")}-${latest.sessionId.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()}`;

  // A direct child of <body>, so printing can hide everything else with one rule.
  return createPortal(
    <article id="summary-sheet" aria-hidden="true" className="summary-sheet">
      <header className="ss-letter"><Logo className="ss-logo" /><div><b>Home practice report for spatial neglect</b><span>{long(new Date().toISOString())}</span></div></header>

      <section className="ss-top">
        <div>
          <h1>{name}</h1>
          <p className="ss-meta">{countWords(sessions)}, {sessions.length > 1 ? `${short(first.startedAt)} to ` : ""}{short(last.startedAt)}. Practising for the {side.toLowerCase()} side, {source ? `played by ${source}` : `on ${[...new Set(sessions.map(playedOn))].map((d) => DEVICE[d]).join(" and ")}`}. Table cancellation, {latest.settings.check ? "checks only" : `${levelWords(latest)} level at the latest round`}.</p>
          {note && <p className="ss-demo">{note}</p>}
          <dl className="ss-brief">
            <dt>Therapist</dt>{words.trim() ? <dd className="ss-words">{words.trim()}</dd> : <dd className="ss-lines"><span /><span /></dd>}
            <dt>Change</dt><dd><b className="ss-answer">{said.line}</b>{said.why}</dd>
            <dt>Practice</dt><dd>{practiceLine(done).replace(" Only saved rounds are counted.", "")} How rounds felt: fine {felt.fine}, tired {felt.tired}, dizzy {felt.dizzy}{felt.none ? `, not asked ${felt.none}` : ""}.</dd>
            <dt>At home</dt><dd>{home}</dd>
            {watch.length > 0 && <><dt>To watch</dt><dd><b>{watch.join(" ")}</b></dd></>}
            <dt>Next</dt><dd>{[once && `${up(planLine(once))}. Set ${short(once.setAt)}.`, standing && `${once ? "Then every" : "Every"} round: ${planLine(standing)}. Set ${short(standing.setAt)}${standing.aside ? ", and put aside since a dizzy round" : ""}.`, !once && (!standing || standing.aside) && `${standing ? "" : "No round set. "}Purna suggests: ${suggestNext(sessions.map(briefOf)).reason}`].filter(Boolean).join(" ")}</dd>
          </dl>
        </div>
        <div className="ss-side">
          <div className="ss-flowers">{(pair ? [["First", pair.first], ["Latest", pair.now]] as const : [["", [toCard(latest)]]] as const).map(([w, cs]) => <figure key={w}><Flower petals={flowerOfAll([...cs])} ground="light" /><figcaption>{w ? `${w} ${k} days` : "Latest round"}</figcaption></figure>)}</div>
          <p className="ss-cap">{pair && pair.first[0] && Math.max(...[pair.first, pair.now].map((cs) => cs.reduce((a, c) => a + Math.max(c.leftTotal, c.rightTotal), 0))) > 18 ? "As big a share is filled as was found, where it was found." : "A petal for each whole one. Filled: found."}</p>
          <Minutes practice={done} line={amountFor({ amount }).minutes} now={now} className="ss-minutes" />
          <p className="ss-cap">Minutes each day. The line: {amount ? `the amount set for them, ${amountWords(amountFor({ amount }))}` : "what Purna suggests on most days"}. No study has compared amounts.</p>
          {stand.length > 0 && <section className="ss-sec"><h2>What stands out</h2><ul className="ss-find">{stand.map((f) => <li key={f.id}><b>{f.title}.</b> {f.numbers}</li>)}</ul></section>}
        </div>
      </section>

      <div className="ss-two">
        <section className="ss-sec">
          <h2>Results<em>{pair ? `mean of the first ${k} days, and of the last ${k}${pair.at}${pair.change.each > 1 || many ? `, ${pair.change.each === 1 ? "the first round" : `the first ${pair.change.each} rounds`} of each` : ""}${chance ? "; a difference may be chance" : ""}` : `compared from ${COMPARE} days${comparedDays([...practice.map(toCard), ...before]) < COMPARE ? "" : " like the latest one"} on`}</em></h2>
          <table className="ss-results">
            <thead><tr><th>Measure</th><th>{many ? "Latest day" : "Latest"}</th><th>First {k || ""}</th><th>Last {k || ""}</th><th>Change</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.measure}><th scope="row">{r.measure}</th><td className="ss-strong">{r.latest}</td><td>{r.a}</td><td>{r.b}</td><td className={chance ? undefined : "ss-strong"}>{r.change}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="ss-sec"><h2>Found on each side<em>one point a day</em></h2><Course sessions={days} right={right} /><p className="ss-cap">Solid: left. Dashed: right.{days.length >= 4 ? " Shaded: their usual change from one day to the next." : ""}</p></section>
      </div>

      {checks.length > 0 && (
        <section className="ss-sec">
          <h2>Checks<em>the same kind of table every time, no hints. One or two either way may be chance</em></h2>
          <div className="ss-checks">{(checks.length > 4 ? [...checks.slice(0, 3), checks[checks.length - 1]] : checks).slice().reverse().map((s) => { const n = s.near, reach = reachOf(s); return <p key={s.sessionId}><b>{fmtDate(s.startedAt)}</b><span>{n.leftHits}/{n.leftTotal}</span>{reach && <Dots reach={reach} paper />}<span>{n.rightHits}/{n.rightTotal}</span><span className="ss-coc">CoC {fix(n.coc)}</span></p>; })}</div>
        </section>
      )}

      <div className="ss-two ss-wide">
        <section className="ss-sec">
          <h2>{many ? "Days" : "Rounds"}<em>{listed.length < days.length ? `the latest ${listed.length} of ${days.length}` : "latest first"}{many && ". What was found is added up; CoC and hints are the average round’s"}</em></h2>
          <table className="ss-table">
            <thead><tr><th>Date</th>{many && <th>Rounds</th>}<th>Level</th>{sides && <th>Side</th>}<th>Left</th><th>Right</th><th>CoC</th><th>Hints</th><th>Turned</th><th>Broken, gap L/R</th><th>Lines</th><th>Felt</th></tr></thead>
            <tbody>
              {listed.map((s) => (
                <tr key={s.sessionId}>
                  <td>{fmtDate(s.startedAt)}</td>{many && <td>{s.many}</td>}<td>{levelsOf(of.get(s.sessionId)!).map(titleCase).join(", ")}</td>{sides && <td>{sessionSide(s) === "R" ? "Right" : "Left"}</td>}<td>{s.near.leftHits}/{s.near.leftTotal}</td><td>{s.near.rightHits}/{s.near.rightTotal}</td><td>{fix(s.near.coc)}</td><td>{fix(s.cues.hint1 + s.cues.hint2, s.many > 1 ? 1 : 0)}</td>
                  <td>{Math.round(sessionSide(s) === "R" ? s.head.maxRightDeg : s.head.maxLeftDeg)}°</td><td>{s.near.fpChipLeft}/{s.near.fpChipRight}</td><td>{lines(s) === null ? "–" : `${signed(lines(s), 0)}%`}</td><td>{s.comfort ? COMFORT_WORDS[s.comfort] : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="ss-sec"><h2>Latest search<em>{fmtDate(latest.startedAt)}</em></h2><Replay session={latest} animate={false} /><p className="ss-cap">From above. Numbers: the order found. Dashed: never found. Open rings: broken.</p></section>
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
