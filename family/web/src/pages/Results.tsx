// What the simulated players show: five ways of searching, what each measure catches, which tells two apart, the check, how
// often Purna is wrong, and how to do it all again. In English. Every number is read from public/data/results.json, which
// scripts/results.ts writes; nothing here is about people.
import type { ReactNode } from "react";
import { Apart, Key, Milder, outOf100 } from "@/components/results/apart";
import { Forms, Places, Twice } from "@/components/results/check";
import { COLUMNS } from "@/components/results/columns";
import { DATA, type MeasureId, type PairId } from "@/components/results/data";
import { Five, SPEED } from "@/components/results/five";
import { CHANGED_ON, DROPS, FAMILIES, GROWS_OVER, GROWTHS, LIMITS, ROUNDS, SAID_AFTER, STARS, TABLES, TIED, WOBBLE, WOBBLES, type Range } from "@/components/results/limits";
import { inWords, MEASURES, NAMES } from "@/components/results/names";
import { Searched, TableDefs } from "@/components/results/searched";
import { CAUGHT, Strips } from "@/components/results/strips";
import { Alarms, AllRuns, CHANGES, Findings, foundIn, runOf, told, Told, ToldKey, type At, type Which } from "@/components/results/wrong";
import { H2, Lede, PageHead, Panel, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { REPO } from "@/lib/facts";
import { cn } from "@/lib/utils";

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-foreground">{children}</b>;
const H3 = ({ children, className }: { children: ReactNode; className?: string }) => <h3 className={cn("display m-0 max-w-[24ch] text-[clamp(30px,3.6vw,44px)] text-balance", className)}>{children}</h3>;
/** A number with the dot that stands for it: told "more", or "less". */
const Mark = ({ k, n }: { k: "m" | "l"; n: number }) => <span className="whitespace-nowrap"><span aria-hidden="true" className={`rw-key rw-key-${k}`} /><B>{n}</B></span>;
const num = (v: number) => v.toLocaleString("en-GB"), of100 = (v: number) => Math.round(v * 100), span = ([a, b]: Range, times = 1) => `${a * times} to ${b * times}`;
/** "1 in 5", from a share. Past 1 in 12 it's rounded to the nearest five, and says so: "about 1 in 30". */
export const oneIn = (share: number) => { const n = 1 / share; return n > 12 ? `about 1 in ${Math.round(n / 5) * 5}` : `1 in ${Math.max(1, Math.round(n))}`; };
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
const share = (n: number) => of100(n / FAMILIES), still = runOf(0), inRuns = runOf(0, "home", { tie: TIED });
/** How many families in whom nothing changed were told that something had. And of those who really came to look `grow` cm further, or
 *  less far, how many in a hundred were told so. */
const wrong = (rule: Which, at: At = 1, c = still) => { const t = told(c, rule, at); return t.more + t.less; }, noticed = (rule: Which, grow: number, at: At = 1, level: "home" | "standard" = "home") => { const t = told(runOf(grow, level), rule, at); return share(grow > 0 ? t.more : t.less); };
const [then, now] = [told(still, "before", 1), told(still, "now", 1)], ever = (rule: Which, at: At) => share(told(still, rule, at).ever), punished = (rule: Which) => share(told(runOf(20), rule, 1).less), kept = runOf(0, "standard");
/** "Missing more than usual" in the therapist's list: looks at which it's up, families that had it at least once, and how many in a
 *  hundred have it within `n` rounds of a sudden drop. */
const list = still.list, up = (rule: Which) => of100(list[rule].looks / (FAMILIES * (ROUNDS - 4))), within = (rule: Which, n: number, drop: number = DROPS[0]) => share((drop ? DATA.drops.find((d) => d.drop === drop && d.level === "home")!.list : list)[rule].since[n - 1]);
/** The finding about change that's most often shown when nothing has. */
const most = (Object.keys(CHANGES) as (keyof typeof CHANGES)[]).reduce((a, b) => (foundIn(still, 1, b) > foundIn(still, 1, a) ? b : a));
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
            <li><a href="#wrong">We tried our own rule, and changed it.</a> It told {oneIn(wrong("before") / FAMILIES)} simulated families that something had changed when nothing had. Now it’s {oneIn(wrong("now") / FAMILIES)}, and a real change takes longer to show.</li>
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
        <Lede className="mt-6">The family’s page and the therapist’s both say when more is being found on the side they miss, or less. So we simulated {FAMILIES} families in whom nothing changes, let each play {inWords(ROUNDS)} rounds, one a day, and read what they were told.</Lede>
        <H3 className="mt-14 max-w-[34ch]"><span className="block">{oneIn(wrong("before") / FAMILIES)} was told something changed. </span>Now it’s {oneIn(wrong("now") / FAMILIES)}</H3>
        <div className="mt-9 grid gap-x-16 gap-y-12 md:grid-cols-2">
          <figure className="m-0"><Alarms rule="before" /><figcaption className="mt-5 text-[18px] leading-[1.55]"><B>Until {CHANGED_ON}.</B> <Mark k="m" n={then.more} /> read “more”, and <Mark k="l" n={then.less} /> read “less”.</figcaption></figure>
          <figure className="m-0"><Alarms rule="now" /><figcaption className="mt-5 text-[18px] leading-[1.55]"><B>Now.</B> <Mark k="m" n={now.more} /> read “more”, and <Mark k="l" n={now.less} /> read “less”.</figcaption></figure>
        </div>
        <p className="m-0 mt-6 text-[17px] text-muted-foreground">Simulated. One dot for each family in whom nothing changed, after {inWords(ROUNDS)} rounds. Whoever has a coloured one read something that isn’t so.</p>
        <div className="mt-10 grid gap-x-16 gap-y-6 text-[19px] text-muted-foreground lg:grid-cols-2">
          <p className="m-0 max-w-[58ch]"><B>We tried our own rule, and changed it.</B> It held the first three rounds against the last three, and a few good days were enough. Now every day is compared with every later day, among rounds played the same way. Purna speaks only when chance alone would do that less than 1 time in 20, and a second day in a row agrees. <a href="/docs/measures#when-purna-says-more-or-less">The rule, step by step</a></p>
          <p className="m-0 max-w-[58ch]"><B>We got one number wrong.</B> Until 24 December 2026 this page said that the first rule told 20 in 100 of those who had come to look 20 cm further that they were finding less. It was {punished("before")}. Some of our simulated players had handed in hard rounds empty. They play them now, and every number here was counted again.</p>
          <p className="m-0 max-w-[58ch]"><B>It still adds up.</B> Whoever looks after every round has more chances to be told wrongly: {ever("now", 0)} in 100 have been by the twelfth round, and {ever("now", 1)} by the {inWords(ROUNDS)}th. By the first rule it was {ever("before", 0)} and {ever("before", 1)}.</p>
          <p className="m-0 max-w-[58ch]"><B>Good and bad days may come in runs.</B> In these families, one day says nothing about the next. When half of each day is left over from the one before, the rule is wrong for {share(wrong("now", 1, inRuns))} in 100, and the first one for {share(wrong("before", 1, inRuns))}. How it is for people, we don’t know yet.</p>
        </div>
        <H3 className="mt-24">The price: a real change takes longer to show</H3>
        <p className="m-0 mt-4 mb-9 max-w-[62ch] text-[19px] text-muted-foreground">Now they really do come to look further to the left, by 10 or 20 cm: a little more with each of the first {inWords(GROWS_OVER)} rounds, and then no more. 10 cm is about the width of a hand. This is what they’re told.</p>
        <ToldKey />
        <div className="mt-10"><Told /></div>
        <p className="m-0 mt-8 text-[17px] text-muted-foreground">Simulated. {FAMILIES} families in every bar. “Before” is until {CHANGED_ON}.</p>
        <div className="mt-10 grid gap-x-16 gap-y-6 text-[19px] text-muted-foreground lg:grid-cols-2">
          <p className="m-0 max-w-[58ch]"><B>“No clear change yet” doesn’t mean that nothing has changed.</B> Of those who come to look 10 cm further, {noticed("now", 10, 0)} in 100 read “more” after twelve rounds and {noticed("now", 10)} after {inWords(ROUNDS)}. By the first rule it was {noticed("before", 10, 0)} and {noticed("before", 10)}. We chose it this way round: a wrong “less” frightens a family, and a wrong “more” lets them down.</p>
          <p className="m-0 max-w-[58ch]"><B>It’s as slow the other way.</B> Of those who come to look 10 cm less far, {noticed("now", -10)} in 100 read “less” after {inWords(ROUNDS)} rounds. So Purna is no alarm. If someone suddenly misses more, <a href="/docs/safety#emergencies">don’t wait for a page to say so</a>.</p>
          <p className="m-0 max-w-[58ch]"><B>Two ways to know sooner.</B> A steady level: when a therapist keeps it on Standard, 10 cm shows {noticed("now", 10, 1, "standard")} times in 100, not {noticed("now", 10)}, and with nothing to see it’s wrong {compared(share(wrong("now", 1, kept)), share(wrong("now")))}. Or a few checks: the average of three before and three after shows the same 10 cm {of100(thrice.noticed[ten])} times in 100.</p>
          <p className="m-0 max-w-[58ch]"><B>The therapist’s page says a little more.</B> Five of its findings speak of change, by the same rule. With nothing changed, {share(foundIn(still, 1))} pages in 100 show at least one, most often “{CHANGES[most]}”.</p>
          <p className="m-0 max-w-[58ch]"><B>A sudden drop has a line of its own.</B> “Missing more on the left than usual”, beside a name in the therapist’s list, went by the last round alone. With nothing changed, {share(list.before.ever)} in 100 had it at least once. Now it takes the last three days, held against the twelve before, and it’s {share(list.now.ever)}. When {DROPS[0]} cm are gone from one day to the next, {within("now", 6)} in 100 have it within six rounds, and {within("before", 6)} did before. The price is the first day: it was up for {within("before", 1)} then, and now for {within("now", 1) || "none"}.</p>
        </div>
        <details className="rr-more mt-5">
          <summary>Every run, and what we assumed</summary>
          <p className="m-0 mb-5 max-w-[68ch] text-[18px] text-muted-foreground">Simulated. Everybody here misses the left, with habits drawn between the same limits as above. How far they look goes up and down from day to day by about {WOBBLE} cm: two days in three stay within that. We tried {WOBBLES[0]} and {WOBBLES[2]} cm too, and it hardly matters: with nothing changed, the rule is wrong for {[...new Set(WOBBLES.map((w) => share(wrong("now", 1, runOf(0, "home", { wobble: w })))))].join(" or ")} in 100 whichever it is. “In runs” means that half of each day is left over from the one before. All numbers are out of 100.</p>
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
            <p className="m-0"><B>How much a search moves from one day to the next.</B> We took it from a paper test, done twice within an hour. Days may differ more, or hang together more, and everything we can say about change rests on it.</p>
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
            <p className="m-0 max-w-[60ch]">The CSV is {(DATA.bytes / 1e6).toFixed(1)} MB: {num(DATA.rows)} rounds, one to a row, and the first column of each says <i>simulated</i>. In it are all five players on {num(TABLES)} tables, {FAMILIES} families in whom nothing changed, the same families with a reach that grew by 10 cm, {inWords(ROUNDS)} rounds each, and {num(TABLES)} players who did a check twice.</p>
            <p className="m-0 max-w-[60ch]">Know a better rule for “more” and “less”? This is the file to try it on. How far each player really looked that day is in it, and it’s yours to use, <a href={`${REPO}/blob/main/LICENSE`}>under the MIT licence</a>.</p>
            <pre className="m-0 rounded-3xl bg-[#2a1140] p-6 text-[17px] leading-[1.6] whitespace-pre-wrap text-white [overflow-wrap:anywhere]"><code>{`git clone ${REPO}\ncd purna/tools && npm ci && npm test\ncd ../family && npm ci && npm run results`}</code></pre>
            <p className="m-0 max-w-[60ch] text-[18px] text-muted-foreground">The last line plays every round again and takes about ten minutes. The code: <a href={`${REPO}/blob/main/tools/test/bench.ts`}>the players</a>, <a href={`${REPO}/blob/main/family/scripts/results.ts`}>the script</a>, <a href={`${REPO}/blob/main/family/web/src/lib/change.ts`}>the rule</a>. And <a href="/docs/results">the written record</a> of our other tests.</p>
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
