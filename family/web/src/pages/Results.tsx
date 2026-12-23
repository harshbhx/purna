// What the simulated players show: five ways of searching, what each measure catches, which tells two apart, the check, how
// often Purna is wrong, and how to do it all again. In English. Every number is read from public/data/results.json, which
// scripts/results.ts writes; nothing here is about people.
import type { ReactNode } from "react";
import { Apart, Key, Milder, outOf100 } from "@/components/results/apart";
import { Forms, Places, Twice } from "@/components/results/check";
import { COLUMNS } from "@/components/results/columns";
import { DATA, type MeasureId, type PairId } from "@/components/results/data";
import { Five, SPEED } from "@/components/results/five";
import { FAMILIES, GROWTHS, LIMITS, ROUNDS, SAID_AFTER, STARS, TABLES, WOBBLE, WOBBLES, type Range } from "@/components/results/limits";
import { inWords, MEASURES, NAMES } from "@/components/results/names";
import { Searched, TableDefs } from "@/components/results/searched";
import { CAUGHT, Strips } from "@/components/results/strips";
import { Alarms, AllRuns, CHANGES, everSaid, Findings, foundIn, Heard, HeardKey, runOf, saidBy, type Page } from "@/components/results/wrong";
import { H2, Lede, PageHead, Panel, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { REPO } from "@/lib/facts";

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-foreground">{children}</b>;
const H3 = ({ children, className = "" }: { children: ReactNode; className?: string }) => <h3 className={`display m-0 max-w-[24ch] text-[clamp(30px,3.6vw,44px)] text-balance ${className}`}>{children}</h3>;
const num = (v: number) => v.toLocaleString("en-GB"), of100 = (v: number) => Math.round(v * 100), span = ([a, b]: Range, times = 1) => `${a * times} to ${b * times}`;
/** "1 in 5", from a share. */
export const oneIn = (share: number) => `1 in ${Math.max(1, Math.round(1 / share))}`;
/** How one share compares with another, both out of 100, in words. */
export const compared = (now: number, then: number) => (Math.abs(now - then) <= 3 ? "about as often" : now > then ? "more often" : "less often");

const [typical, left, , object, field] = DATA.five.players;
type Search = typeof left;
const cued = (s: Search) => s.touched.filter(([, , w]) => w === 2).length, count = (s: Search) => s.left[0] + s.right[0], sec = (v: number | null) => (v ?? 0).toFixed(1);
const apart = (pair: PairId, m: MeasureId) => outOf100(DATA.apart.find((a) => a.id === pair)!.right[MEASURES.findIndex((x) => x.id === m)]);

/** What gives each search away, on the table that's drawn. */
const AWAY: ReactNode[] = [
  <>Row by row, both sides. All {inWords(count(typical))} in {Math.round(typical.seconds)} seconds, and the bell never rings.</>,
  <><B>The left stays dark.</B> The search starts on the right. It gets {inWords(cued(left))} on the left only after the bell, and leaves {inWords(left.left[1] - left.left[0])}.</>,
  <><B>The right stays dark.</B> The mirror image, but for one thing: it starts on the left, and so does everyone who reads that way.</>,
  <><B>Every whole lamp found, and {inWords(object.gaps[0])} broken ones too.</B> {object.gaps[0] === 2 ? "Both have" : "They all have"} their gap on the left. A plain count would call this perfect.</>,
  <><B>All {inWords(count(field))}, but it’s hard work.</B> The head turns {field.turned[0]}° to the left, not {typical.turned[0]}°. Each find there takes {sec(field.each[0])} seconds, and on the right {sec(field.each[2])}.</>,
];
const PICTURES = DATA.five.players.map((s, i) => `${NAMES[i].title}, seen from above. ${count(s)} of 12 whole lamps found, ${s.left[0]} of ${s.left[1]} on the left and ${s.right[0]} of ${s.right[1]} on the right, ${cued(s)} of them only after the bell. ${s.gaps[0] + s.gaps[1] ? `Broken ones touched: ${s.gaps[0]} with the gap on the left, ${s.gaps[1]} on the right.` : "No broken ones touched."} The search began on the ${s.start < 0 ? "left" : "right"}. Simulated.`);

const blank = DATA.spread.find((s) => s.id === "extra")!.blank[1];
const SAYS: Record<MeasureId, ReactNode> = {
  left: "Catches whoever misses the left, until all they miss is the far edge.",
  right: "The same, for whoever misses the right.",
  coc: "How far the finds lean to one side, as a single number. It catches both.",
  gapLeft: "The only one that catches whoever misses the left of each thing.",
  gapRight: "Nobody stands out, and nobody should. It’s here to be held against the one before.",
  start: <>We built this in, because people with left neglect often <a href="https://doi.org/10.1136/jnnp.73.2.160">start on the right</a>. So it only shows that Purna writes it down.</>,
  turn: "Less far for whoever misses the left. Further for whoever can’t see it, and knows.",
  extra: <>Sees whoever is slow on one side, but not why: some wait for the bell, one has to turn further. In {blank} rounds, whoever misses the left found nothing there to time.</>,
  hints: "Whoever gets stuck gets a bell, on either side. It doesn’t say why they were stuck.",
};

const check = DATA.check, middle = check.again.find((a) => a.wobble === WOBBLE)!, by = (k: number) => of100(middle.counts.slice(k).reduce((a, b) => a + b, 0) / TABLES), [once, , thrice] = check.several, ten = GROWTHS.indexOf(10);
const furthestApart = Math.max(...check.forms.flatMap((f) => (["left", "right"] as const).map((side) => Math.max(...f.map((v) => v[side])) - Math.min(...f.map((v) => v[side])))));
const still = runOf(0), alarms = saidBy(still, "family"), falseIn = (c: typeof still, page: Page = "family") => { const s = saidBy(c, page); return s.more + s.less; };
const share = (n: number) => of100(n / FAMILIES), kept = { still: share(falseIn(runOf(0, "standard"))), ten: share(saidBy(runOf(10, "standard"), "family").more) }, home = { still: share(falseIn(still)), ten: share(saidBy(runOf(10), "family").more) };
/** The finding about change that's most often shown when nothing has. */
const most = (Object.keys(CHANGES) as (keyof typeof CHANGES)[]).reduce((a, b) => (foundIn(still, b) > foundIn(still, a) ? b : a));
const sided = (i: number) => of100(DATA.said.players[i].share[0] + DATA.said.players[i].share[1]), mildest = DATA.mild[DATA.mild.length - 1];
const Stars = () => <a href="https://research.birmingham.ac.uk/en/publications/stability-of-three-tests-for-unilateral-neglect/">Bailey, Riddoch and Crome, 2004</a>;

export function Results() {
  return (
    <SiteFrame english>
      <TableDefs />
      <PageHead h="What the simulated players show" lede={`Tested so far only with simulated players: ${num(DATA.played)} rounds, on the engine everyone uses. They show that the arithmetic works, and what our rules make of it. How people search, only people can show.`}
        picture={<figure className="m-0"><Searched items={DATA.five.items} seen={null} id="bare" label="A table seen from above, with twelve whole clay lamps and twelve broken ones on it. None is lit yet." /><figcaption className="mt-4 text-[17px] text-muted-foreground">The table, before anyone sits down. Twelve of these lamps are whole.</figcaption></figure>}>
        <p className="m-0 mb-2 w-full text-[20px]"><B>First pilot in preparation.</B></p>
        <Button asChild size="xl"><a href="#wrong">How often is it wrong?</a></Button>
        <Button asChild size="xl" variant="outline"><a href="#yourself">Get the data</a></Button>
      </PageHead>

      <section aria-labelledby="short-h" className="wrap pb-16 md:pb-24">
        <div className="grid gap-x-16 gap-y-7 border-t-2 border-border pt-10 lg:grid-cols-[1fr_2fr] lg:pt-12">
          <div><h2 id="short-h" className="display m-0 text-[clamp(30px,3.6vw,44px)]">In short</h2><p className="m-0 mt-3 text-[18px] text-muted-foreground">All of it simulated.</p></div>
          <ul className="rr-short">
            <li><a href="#five">Five ways to search one table</a> look different, and you can watch them side by side.</li>
            <li><a href="#measures">No measure catches everyone.</a> The {inWords(MEASURES.length)} of them together do.</li>
            <li><a href="#check">A check says the same</a> on any of its four tables. Between two checks, a difference of {inWords(middle.needs)} lamps begins to mean something.</li>
            <li><a href="#wrong">{oneIn(falseIn(still) / FAMILIES)} simulated families is told</a>, after {inWords(ROUNDS)} rounds, that something changed when nothing had.</li>
            <li><a href="#yourself">Anyone can do all this again.</a> It takes one script, and gives the same numbers every time.</li>
          </ul>
        </div>
      </section>

      <Panel on="night" id="five" labelledBy="five-h">
        <H2 id="five-h">Five ways to search one table</H2>
        <Lede className="mt-6">Light every whole lamp, leave the broken ones. Five simulated players do that on the same table, and each of the last four gives itself away somewhere. Press play to watch them, {inWords(SPEED)} times as fast.</Lede>
        <Five words={AWAY} labels={PICTURES} />
        <p className="m-0 mt-14 max-w-[66ch] text-[18px] text-muted-foreground">Simulated, and nobody picked this table by eye. Of the {num(TABLES)} we played, it’s number {DATA.five.table}: the one on which the five together came closest to what they usually do.</p>
        <details className="rr-more mt-5">
          <summary>How the players are made</summary>
          <p className="m-0 mb-5 max-w-[66ch] text-[18px] text-muted-foreground">Every player gets habits of its own, drawn at random between these limits. We chose them; they aren’t measurements of anybody. Whoever misses a side starts at the other edge and goes on to whatever is nearest. The other three go row by row.</p>
          <table className="rr-table rr-pairs">
            <thead><tr><th scope="col">Habit</th><th scope="col">Limits</th></tr></thead>
            <tbody>
              {([
                ["Whoever misses a side looks this far past the middle by themselves. The last lamps stand at 31 cm", `${span(LIMITS.reach)} cm`], ["Just after a hint, this much further", `${span(LIMITS.helped)} cm`],
                ["From one find to the next, at the quickest", `${span(LIMITS.quick)} seconds`], ["At the slowest, this much longer", `${span(LIMITS.slowest)} seconds`],
                ["Whole ones that anybody passes over by chance", `${span(LIMITS.passed, 100)} in 100`], ["Ones broken on the left that are taken for whole, by whoever misses the left of each thing", `${span(LIMITS.fooled, 100)} in 100`],
                ["Whoever can’t see the left, and knows it, is slower to find something there, and turns further", "1.8 times as long, 10° further"], ["They say they’re done after this long with nothing found", `${span(LIMITS.patience)} seconds`],
              ]).map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}
            </tbody>
          </table>
        </details>
      </Panel>

      <Section id="measures" labelledBy="measures-h">
        <H2 id="measures-h">What each measure catches</H2>
        <Lede className="mt-6">{num(TABLES)} tables, each searched by all five. A row is every round of one player, and the number is the middle one. It stands out when that measure alone tells the player from a typical one at least {CAUGHT * 10} times in 10.</Lede>
        <Strips says={SAYS} />
        <p className="m-0 mt-2 text-[18px]"><a href="/docs/measures" className="inline-flex min-h-12 items-center">Every measure, with its formula</a></p>
      </Section>

      <Panel id="apart" labelledBy="apart-h">
        <H2 id="apart-h">Which measure tells which two apart</H2>
        <Lede className="mt-6">Take one round of each at random. How many times in a hundred would this measure alone put the two in the right order? 100 is always. 50 is a coin.</Lede>
        <div className="mt-11 mb-10"><Key /></div>
        <Apart />
        <p className="m-0 mt-6 text-[17px] text-muted-foreground">Simulated. {num(TABLES)} rounds of each player, out of 100. It’s the area under the ROC curve. For whoever misses the right, the turn and the extra time are the ones to the right.</p>
        <div className="mt-12 grid gap-x-16 gap-y-6 text-[19px] text-muted-foreground lg:grid-cols-2">
          <p className="m-0 max-w-[56ch]"><B>No number answers every question.</B> What’s found on the left shows neglect of the left ({apart("left", "left")}), and is blind to somebody who misses the left of each thing ({apart("object", "left")}). Of the nine, only the broken ones with their gap on the left catch that ({apart("object", "gapLeft")}), and they catch nobody else.</p>
          <p className="m-0 max-w-[56ch]"><B>Neglect, or a missing part of the field?</B> Extra time on the left can hardly say ({apart("field", "extra")}). The furthest turn can ({apart("field", "turn")}), but only because we made one player turn further than the other. Whether people do is a question for people.</p>
        </div>
        <H3 className="mt-20">The milder it is, the harder it gets</H3>
        <p className="m-0 mt-4 mb-10 max-w-[62ch] text-[19px] text-muted-foreground">The first question again, for players who still look some way past the middle by themselves. When all they miss is the far edge, what’s found on the left in one round is right only {outOf100(mildest.right[0])} times in 100. In a check, with more lamps and no hints, it’s {outOf100(mildest.check)}.</p>
        <Milder />
        <p className="m-0 mt-6 text-[17px] text-muted-foreground">Simulated. About {Math.round(TABLES / 5 / 10) * 10} players in each row, against {num(TABLES)} typical searches.</p>
      </Panel>

      <Section id="check" labelledBy="check-h">
        <H2 id="check-h" className="max-w-[19ch]">A check says the same on any of its four tables</H2>
        <Lede className="mt-6">Practice follows the person, so two rounds can’t be laid side by side. Two checks can: twenty whole lamps, no hints and no hurry, on one of four tables that never change.</Lede>
        <p className="m-0 mt-4 text-[18px]"><a href="/docs/measures#the-check" className="inline-flex min-h-12 items-center">What a check is, and who asks for one</a></p>
        <div className="mt-14 grid items-center gap-x-16 gap-y-9 lg:grid-cols-[1.35fr_1fr]">
          <Places />
          <div>
            <p className="m-0 max-w-[48ch] text-[20px]">On all four tables, the averages stay within {furthestApart < 0.1 ? "a tenth" : furthestApart.toFixed(1)} of a lamp of each other. That’s so for all five players, and on both sides.</p>
            <details className="rr-more mt-4"><summary>The averages, table by table</summary><Forms /></details>
          </div>
        </div>
        <div className="mt-20 grid items-start gap-x-16 gap-y-9 lg:grid-cols-[1fr_1.1fr]">
          <Twice />
          <div className="flex max-w-[60ch] flex-col gap-4 text-[19px] text-muted-foreground">
            <H3 className="text-foreground">A difference of {inWords(middle.needs)} lamps begins to mean something</H3>
            <p className="m-0 mt-1">No two checks come out quite alike. By chance alone, {by(1)} pairs in 100 differ by a lamp or more, and {by(middle.needs)} by {inWords(middle.needs)} or more.</p>
            <p className="m-0">That rests on how much one day differs from another. We let how far they look go up and down by about {WOBBLE} cm, because then two checks differ as much as two Star Cancellation tests do on paper, done twice within an hour by the same people with neglect: up to {STARS.more} stars more or {STARS.fewer} fewer, of {STARS.of} (<Stars />). If days differ by {WOBBLES[0]} cm it takes {inWords(check.again[0].needs)} lamps, and by {WOBBLES[2]} cm, {inWords(check.again[2].needs)}.</p>
            <p className="m-0"><B>Three checks are better than one.</B> When a player really looks 10 cm further, one check before and one after show it {of100(once.noticed[ten])} times in 100. The average of three before and three after shows it {of100(thrice.noticed[ten])} times.</p>
          </div>
        </div>
      </Section>

      <Panel on="night" id="wrong" labelledBy="wrong-h">
        <H2 id="wrong-h">How often is Purna wrong?</H2>
        <Lede className="mt-6">From the fourth round on, Purna says whether more is being found on the side they miss. So we simulated {FAMILIES} families in whom nothing changes, let each play {inWords(ROUNDS)} rounds, and read what they were told.</Lede>
        <div className="mt-14 grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.05fr_1fr]">
          <figure className="m-0"><Alarms /><figcaption className="mt-5 text-[17px] text-muted-foreground">Simulated. One dot for each family in whom nothing changed.</figcaption></figure>
          <div className="flex max-w-[54ch] flex-col gap-5 text-[20px]">
            <H3>{oneIn(falseIn(still) / FAMILIES)} is told something changed</H3>
            <p className="m-0"><span className="whitespace-nowrap"><span aria-hidden="true" className="rw-key rw-key-m" /><B>{alarms.more}</B></span> families read that more is being found on the left than at the start, and <span className="whitespace-nowrap"><span aria-hidden="true" className="rw-key rw-key-l" /><B>{alarms.less}</B></span> that less is. It isn’t so in any of them.</p>
            <p className="m-0"><B>It adds up.</B> In {everSaid(still, "family")} of the {FAMILIES}, whoever looked after every round had read one or the other at least once by the twelfth.</p>
            <p className="m-0">The therapist’s page asks for a little more before it says so, and is wrong for {falseIn(still, "therapist")}.</p>
            <p className="m-0"><B>So one “more” or “less” is a reason to look at the rounds.</B> By itself it isn’t news.</p>
          </div>
        </div>
        <H3 className="mt-24">And when something does change?</H3>
        <p className="m-0 mt-4 mb-9 max-w-[62ch] text-[19px] text-muted-foreground">Now they really do look further to the left, a little more with every round: by {GROWTHS.slice(0, -1).join(", ")} or {GROWTHS[GROWTHS.length - 1]} cm at the twelfth. 10 cm is about the width of a hand. This is what each page says then.</p>
        <HeardKey />
        <div className="mt-9 grid gap-x-16 gap-y-14 lg:grid-cols-2"><Heard page="family" title="The family’s page" /><Heard page="therapist" title="The therapist’s page" /></div>
        <p className="m-0 mt-7 text-[17px] text-muted-foreground">Simulated. {FAMILIES} families in every row, after {inWords(ROUNDS)} rounds.</p>
        <div className="mt-10 grid gap-x-16 gap-y-6 text-[19px] text-muted-foreground lg:grid-cols-2">
          <p className="m-0 max-w-[58ch]"><B>A steady level sees more, real or not.</B> At home, Purna picks the level. When a therapist keeps it on Standard instead, the family’s page sees 10 cm {compared(kept.ten, home.ten)}: {kept.ten} times in 100, not {home.ten}. With nothing to see, it’s wrong {compared(kept.still, home.still)}: {kept.still} times, not {home.still}.</p>
          <p className="m-0 max-w-[58ch]"><B>Five of the therapist’s findings speak of change too.</B> With nothing changed, {share(foundIn(still))} pages in 100 show at least one, most often “{CHANGES[most]}”. “{CHANGES.alone}” shows {share(foundIn(runOf(10), "alone"))} times in 100 when they really look 10 cm further, and {share(foundIn(runOf(10, "standard"), "alone"))} on Standard.</p>
        </div>
        <details className="rr-more mt-5">
          <summary>Every run, and what we assumed</summary>
          <p className="m-0 mb-5 max-w-[68ch] text-[18px] text-muted-foreground">Simulated. Everybody here misses the left, with habits drawn between the same limits as above. How far they look goes up and down from day to day by about {WOBBLE} cm: two days in three stay within that. We tried {WOBBLES[0]} and {WOBBLES[2]} cm too, and it hardly matters: out of 100 families in whom nothing changed, {WOBBLES.map((w) => share(falseIn(runOf(0, "home", w)))).join(", ")} were told that something had. All numbers are out of 100.</p>
          <AllRuns />
        </details>
        <H3 className="mt-24">Does it know who it’s looking at?</H3>
        <p className="m-0 mt-4 mb-9 max-w-[64ch] text-[19px] text-muted-foreground">Mostly. The therapist’s page also says what kind of search it sees. After {inWords(SAID_AFTER)} rounds, {sided(0)} in 100 typical searchers would be said to miss more on one side, though they don’t. For whoever can’t see the left, and knows it, it’s {sided(4)}.</p>
        <Findings />
      </Panel>

      <Section id="people" labelledBy="people-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]">
          <div><H2 id="people-h">What only people can show</H2><p className="m-0 mt-6 text-[20px]"><B>First pilot in preparation.</B></p><Button asChild size="xl" className="mt-6"><a href="/pilot">Read the plan</a></Button></div>
          <div className="flex max-w-[62ch] flex-col gap-5 text-[20px]">
            <p className="m-0"><B>Whether anyone searches like this.</B> Our players do what the research describes, and nothing else. People get bored, change their minds and look out of the window.</p>
            <p className="m-0"><B>How much a search moves from one day to the next.</B> We took it from a paper test, done twice within an hour. Days may differ more, and everything we can say about change rests on it.</p>
            <p className="m-0"><B>Whether the numbers agree with the tests hospitals already use.</B> That takes both, with the same people, in the same week.</p>
            <p className="m-0"><B>Whether they can use it safely and comfortably at home.</B> That’s the one thing the first pilot asks.</p>
            <p className="m-0"><B>Whether practice changes anything away from the table.</B> Nobody knows yet, and it takes more than a first pilot to find out.</p>
          </div>
        </div>
      </Section>

      <Panel on="petal" id="yourself" labelledBy="yourself-h">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.2fr] [&>*]:min-w-0">
          <div>
            <H2 id="yourself-h">Do it yourself</H2>
            <Lede className="mt-6">Every number on this page comes out of one script, and the same code writes the same numbers every time. Part of it is played again on every change to Purna, and compared.</Lede>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="xl"><a href="/data/purna-simulated-rounds.csv" download>The rounds (CSV)</a></Button>
              <Button asChild size="xl" variant="outline"><a href="/data/results.json" download>The results (JSON)</a></Button>
            </div>
          </div>
          <div className="flex flex-col gap-6 text-[19px]">
            <p className="m-0 max-w-[60ch]">The CSV is {(DATA.bytes / 1e6).toFixed(1)} MB: {num(DATA.rows)} rounds, one to a row, and the first column of each says <i>simulated</i>. In it are all five players on {num(TABLES)} tables, {FAMILIES} families in whom nothing changed, the same families with a reach that grew by 10 cm, and {num(TABLES)} players who did a check twice.</p>
            <p className="m-0 max-w-[60ch]">Know a better rule for “more” and “less”? This is the file to try it on. How far each player really looked that day is in it, and it’s yours to use, <a href={`${REPO}/blob/main/LICENSE`}>under the MIT licence</a>.</p>
            <pre className="m-0 rounded-3xl bg-[#2a1140] p-6 text-[17px] leading-[1.6] whitespace-pre-wrap text-white [overflow-wrap:anywhere]"><code>{`git clone ${REPO}\ncd purna/tools && npm ci && npm test\ncd ../family && npm ci && npm run results`}</code></pre>
            <p className="m-0 max-w-[60ch] text-[18px] text-muted-foreground">The last line plays every round again and takes a few minutes. The code: <a href={`${REPO}/blob/main/tools/test/bench.ts`}>the players</a>, <a href={`${REPO}/blob/main/family/scripts/results.ts`}>the script</a>, <a href={`${REPO}/blob/main/family/web/src/lib/findings.ts`}>the rules</a>. And <a href="/docs/results">the written record</a> of our other tests.</p>
          </div>
        </div>
        <details className="rr-more mt-10">
          <summary>What’s in each column of the CSV</summary>
          <dl className="rr-columns">{COLUMNS.map(([name, what]) => <div key={name}><dt><code>{name}</code></dt><dd>{what}</dd></div>)}</dl>
        </details>
      </Panel>
    </SiteFrame>
  );
}
