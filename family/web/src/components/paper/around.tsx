// What stands around the sheets on the page: how to sit down to one, whether it helps, and what people ask.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { H2, Questions } from "@/components/site/parts";
import { KESSLER } from "@/lib/facts";
import { ADVICE } from "./advice";
import type { Desk } from "./choice";
import { nameOf, pile } from "./deal";
import { LastPage } from "./last-page";
import { PAPERS } from "./sheet";

/** A page laid out at its full size and then made smaller, so its lines break where they'll break on paper. */
function Shrunk({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [k, setK] = useState(0.47), full = Math.round((w * 96) / 25.4);
  useEffect(() => {
    const el = box.current!, fit = () => { if (el.clientWidth) setK(el.clientWidth / full); };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(fit);
    seen.observe(el);
    return () => seen.disconnect();
  }, [full]);
  return <div ref={box} className="relative overflow-hidden bg-white" style={{ aspectRatio: `${w} / ${h}` }}><div className="absolute top-0 left-0 origin-top-left" style={{ width: full, scale: String(k) }}>{children}</div></div>;
}

/** What to do, in the words of the last page, and that page itself with the key to the sheets above. */
export function Beside({ job }: { job: Desk["job"] }) {
  const sheets = pile(job.s, job.many);
  return (
    <div className="grid items-start gap-x-16 gap-y-14 lg:grid-cols-[1.12fr_1fr]">
      <div>
        <H2 id="beside-h">Sit on the side they miss</H2>
        <dl className="m-0 mt-10">
          {ADVICE.map((a) => <div key={a.t} className="grid gap-x-8 gap-y-1.5 border-t-2 border-petal-line py-5 sm:grid-cols-[minmax(0,190px)_1fr]"><dt className="display text-[23px] leading-[1.12] text-balance">{a.t}</dt><dd className="m-0 text-[19px] text-pretty">{a.b}</dd></div>)}
        </dl>
        <p className="m-0 border-t-2 border-petal-line pt-5 text-[17px] text-muted-foreground">Where to sit, the quiet room and why not to say “look left” come from <a href={KESSLER}>Kessler Foundation’s guide for families</a>. The rest is our own, as in <a href="/guides">our guides</a>. No clinician has reviewed it yet.</p>
      </div>
      <figure className="m-0 lg:sticky lg:top-28">
        <div role="img" aria-label={`The page that prints last: these seven things to do, and the key to ${sheets.length > 1 ? `the ${sheets.length} sheets` : `sheet ${nameOf(sheets[0])}`}, with every whole one in a ring.`} className="shadow-[12px_20px_40px_-14px_rgb(23_10_38/0.5)]"><Shrunk w={PAPERS[job.paper].w} h={PAPERS[job.paper].h}><LastPage sheets={sheets} paper={job.paper} /></Shrunk></div>
        <figcaption className="mt-7 max-w-[46ch] text-[18px] text-muted-foreground">You don’t have to remember it. It prints as the last page, next to the key, so nobody hands the answers over by mistake.</figcaption>
      </figure>
    </div>
  );
}

const COCHRANE = "https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/";
/** The numbers are from the review's first summary table: visual treatments, tests of neglect, straight after (7 trials, 142 people). */
export function Helps() {
  const big = "display m-0 text-[clamp(32px,3.9vw,54px)] text-balance", say = "m-0 mt-5 max-w-[44ch] text-[20px] leading-[1.5] text-muted-foreground";
  return (
    <>
      <H2 id="helps-h">Does it help?</H2>
      <div className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">
        <div><p className={big}>With searching, perhaps.</p><p className={say}>A handbook on stroke care says practising a search makes people better at searching, but that the evidence is too weak to recommend it. <a href="https://www.ncbi.nlm.nih.gov/books/NBK585577/">Clinical Pathways in Stroke Rehabilitation, 2021</a></p><p className={say}>Seven trials of ways to get the eyes searching, with 142 people, showed no clear gain on tests of neglect. <a href={COCHRANE}>Cochrane review, 2021</a></p></div>
        <div><p className={big}>With daily life, nobody knows.</p><p className={say}>A review of 65 trials with 1,951 people couldn’t say whether any treatment for neglect makes daily life easier. <a href={COCHRANE}>Cochrane review, 2021</a></p></div>
      </div>
      <div className="mt-14 border-t-2 border-border pt-8"><p className="m-0 max-w-[58ch] text-[20px] leading-[1.5]">So this is practice, not treatment. Ask their therapist whether it suits them now, how often, and on which side. Do it beside what they’ve been given to do, never in its place.</p></div>
    </>
  );
}

const ASKED: { q: string; a: ReactNode }[] = [
  { q: "What is a visual scanning worksheet?", a: "A page of small pictures where someone looks for every one of a kind. Therapists use them after a stroke, with people whose attention stops short of one side. That’s called spatial neglect. The point is to look all the way across, every time." },
  { q: "Are they really free?", a: "Yes. Print as many as you like, at home, on a ward or for a class. There’s no account, and we don’t ask for your email. Nothing you choose here is sent anywhere." },
  { q: "Do they work for the right side too?", a: "Yes. Choose Right, and the bright line moves over. The sheets themselves are the same for both, with as many whole ones on the left as on the right." },
  { q: "How long, and how often?", a: <>Nobody knows the right amount. Let their therapist set it, and let tiredness end it. <a href="/guides/practising-at-home">Practising at home</a> says what studies have tried.</> },
  { q: "Can I find out with this whether someone has neglect?", a: <>No. Nobody has measured what people usually find on these sheets. Write down what you see at home, and on which side, and tell their doctor or therapist. <a href="/guides/how-therapists-test-for-neglect">How therapists test for neglect</a></> },
  { q: "Is paper better than a screen?", a: <>Nobody can say that it is. Paper needs no battery, and some people like a pencil. <a href="/play">On a screen</a>, a bell rings when they’re stuck, and their family and therapist can see the whole search.</> },
  { q: "Can the line at the top be in another language?", a: "It can be in Spanish, French, Portuguese, Hindi or Gujarati. Choose the language at the top of this page, and the sheet follows." },
];
export const Asked = () => <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.6fr]"><H2 id="asked-h">What people ask</H2><Questions list={ASKED} /></div>;
