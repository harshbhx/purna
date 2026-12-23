// The logo, the colours, the words and the facts, for anyone writing about Purna or putting its name next to theirs.
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Flower, Logo, Mark } from "@/components/brand/flower";
import { Cut } from "@/components/site/cut";
import { H2, Lede, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { CONTACT, FACTS, mailto, SITE } from "@/lib/facts";
import { flowerFrom } from "@/lib/flower";
import { cn } from "@/lib/utils";

const COLOURS = [
  { name: "Marigold", hex: "#ffb11a", use: "The lit petal. Big shapes and buttons, never words on white.", dark: false },
  { name: "Night", hex: "#2a1140", use: "Words, dark panels, the table in the evening.", dark: true },
  { name: "Violet", hex: "#5b2f8f", use: "Links, and the right side in every chart.", dark: true },
  { name: "Dusk", hex: "#f4effa", use: "The quiet background, cool.", dark: false },
  { name: "Petal", hex: "#fff3da", use: "The quiet background, warm.", dark: false },
  { name: "White", hex: "#ffffff", use: "The page, and the right petals at night.", dark: false },
];
const VOICE: [string, string][] = [
  ["The side they miss", "The neglected side"], ["They stop noticing", "They ignore"], ["Practice, a round", "Rehab, therapy, treatment, a game"], ["The person you care for", "The patient, the user"],
  ["We don’t know yet whether it helps", "Proven, clinically tested, AI-powered"],
];
const LOGOS = [
  { file: "purna-logo", on: "bg-white text-[#2a1140] ring-1 ring-border", tone: "default", name: "On white" }, { file: "purna-logo-night", on: "bg-[#2a1140]", tone: "night", name: "On night" },
  { file: "purna-logo-marigold", on: "bg-marigold", tone: "marigold", name: "On marigold" },
] as const;
const ABOUT = {
  "One line": "Purna is free home practice for people who stop noticing one side of the world after a stroke.",
  "Fifty words": "After a stroke, many people stop noticing one side of the world: half the plate, half the page. It’s called spatial neglect. Purna is a few minutes of practice a day, on a phone or a laptop, with a plain page for the family and a detailed one for the therapist. It’s free.",
  "A hundred words": "After a stroke, about 4 in 10 people with damage to the right side of the brain stop noticing the left side of the world. It’s called spatial neglect, and many don’t know they have it. Purna turns a test therapists have used on paper for decades into a few minutes of practice at home: find the whole lamps, leave the broken ones, on both sides of a table. Stuck? A bell rings from the side they miss. The family gets one plain sentence and a flower after every round. The therapist gets the whole search. Purna is free and open source. It’s a practice tool, not a medical device, and it hasn’t been tried with patients yet.",
};

function CopyText({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={label} onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }); }}
      className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-current/30 px-4 text-[16px] font-semibold text-inherit outline-none hover:border-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring">
      {done ? <Check className="size-[18px]" aria-hidden="true" /> : <Copy className="size-[18px]" aria-hidden="true" />}{done ? "Copied" : "Copy"}
    </button>
  );
}

export function Brand() {
  return (
    <SiteFrame english plain>
      <section aria-labelledby="page-h" className="px-3 md:px-4">
        <div className="panel on-marigold">
          <div className="wrap flex min-h-[min(640px,80svh)] flex-col justify-between gap-16 py-12 md:py-20">
            <h1 id="page-h" className="sr-only">Brand and press</h1>
            <Logo tone="marigold" className="h-auto w-full max-w-[980px]" />
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
              <p className="m-0 max-w-[40ch] text-[21px] leading-[1.45] md:text-[24px]">Everything you need to write about Purna, or to put its name next to yours. Use any of it; no need to ask.</p>
              <Button asChild size="xl"><a href="/logos/purna-brand.zip" download>Download the kit</a></Button>
            </div>
          </div>
        </div>
      </section>
      <Section labelledBy="logo-h">
        <H2 id="logo-h">The logo</H2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {LOGOS.map((l) => (
            <figure key={l.file} className="m-0">
              <div className={cn("grid aspect-[4/3] place-items-center rounded-3xl p-[12%] md:rounded-[36px]", l.on)}><Logo tone={l.tone} className="h-auto w-full [--mark-right:#2a1140]" /></div>
              <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-4 text-[17px]"><span className="font-semibold">{l.name}</span><span className="flex gap-4"><a href={`/logos/${l.file}.svg`} download>SVG</a><a href={`/logos/${l.file}.png`} download>PNG</a></span></figcaption>
            </figure>
          ))}
        </div>
        <ul className="m-0 mt-12 grid list-none gap-x-12 gap-y-7 p-0 text-[19px] md:grid-cols-3">
          <li><b className="font-semibold">Never mirror it.</b> <span className="text-muted-foreground">The lit petals are on the left. Flipped, it says the opposite.</span></li>
          <li><b className="font-semibold">Give it room.</b> <span className="text-muted-foreground">At least one petal’s length of empty space on every side.</span></li>
          <li><b className="font-semibold">Leave its colours alone.</b> <span className="text-muted-foreground">On a photo or a colour that isn’t ours, use the one-colour version in the kit.</span></li>
        </ul>
      </Section>
      <Panel labelledBy="why-h">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <H2 id="why-h">Why a daisy</H2>
            <Lede className="mt-6">Ask someone with left neglect to copy a daisy and they’ll often draw petals only on its right. Therapists have used that drawing for decades. Purna’s flower has all eight, and the left four are lit.</Lede>
            <p className="m-0 mt-5 max-w-[52ch] text-[20px] text-muted-foreground md:text-[22px]">Purna, पूर्ण, is Sanskrit and Hindi for whole. Say “poor-na”.</p>
          </div>
          <div className="mx-auto flex w-full max-w-[460px] items-center gap-6"><Mark className="size-full" /></div>
        </div>
      </Panel>
      <Section labelledBy="colour-h">
        <H2 id="colour-h">One marigold at night</H2>
        <ul className="m-0 mt-12 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {COLOURS.map((c) => (
            <li key={c.name} style={{ background: c.hex, color: c.dark ? "#ffffff" : "#2a1140" }} className={cn("flex min-h-[230px] flex-col justify-between rounded-3xl p-6 md:rounded-[36px] md:p-8", c.hex === "#ffffff" && "ring-1 ring-border")}>
              <div><p className="display m-0 text-[30px]">{c.name}</p><p className="m-0 mt-1.5 max-w-[30ch] text-[17px]">{c.use}</p></div>
              <div className="flex items-center justify-between gap-3"><span className="text-[19px] font-semibold tabular-nums">{c.hex}</span><CopyText text={c.hex} label={`Copy ${c.name}, ${c.hex}`} /></div>
            </li>
          ))}
        </ul>
      </Section>
      <Panel on="night" labelledBy="type-h">
        <H2 id="type-h">Two voices, one for Hindi</H2>
        <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-3">
          <div><p className="display m-0 text-[84px] leading-none">Aa</p><p className="display m-0 mt-5 text-[28px]">Gabarito</p><p className="m-0 mt-1.5 max-w-[34ch] text-[18px] text-night-muted">Names, headlines and big numbers. Round, like the petals. By Naipe Foundry.</p></div>
          <div><p className="m-0 text-[84px] leading-none font-semibold">Aa</p><p className="m-0 mt-5 text-[28px] font-semibold">Atkinson Hyperlegible Next</p><p className="m-0 mt-1.5 max-w-[34ch] text-[18px] text-night-muted">Everything people read. Drawn by the Braille Institute for people who see less well.</p></div>
          <div><p lang="hi" className="font-deva m-0 text-[84px] !leading-none font-semibold">अआ</p><p className="font-deva m-0 mt-5 text-[28px] font-semibold">Mukta</p><p className="m-0 mt-1.5 max-w-[34ch] text-[18px] text-night-muted">Hindi. By Ek Type.</p></div>
        </div>
        <p className="m-0 mt-12 text-[18px] text-night-muted">All three are free and open, under the SIL Open Font License.</p>
      </Panel>
      <Section labelledBy="voice-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]">
          <div><H2 id="voice-h">How Purna talks</H2><Lede className="mt-6">Like a kind person who knows what they’re talking about and has no time for long words.</Lede></div>
          <table className="w-full border-collapse text-left text-[19px]">
            <thead><tr><th scope="col" className="w-1/2 pr-6 pb-3 text-[18px] font-semibold">We say</th><th scope="col" className="pb-3 text-[18px] font-semibold">We don’t say</th></tr></thead>
            <tbody>{VOICE.map(([a, b]) => <tr key={a} className="border-t-2 border-border"><td className="py-4 pr-6 align-top font-semibold">{a}</td><td className="py-4 align-top text-muted-foreground">{b}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Panel on="petal" id="facts" labelledBy="facts-h">
        <H2 id="facts-h">Facts to copy</H2>
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {Object.entries(ABOUT).map(([k, v]) => (
            <div key={k} className="flex flex-col justify-between gap-6 rounded-3xl bg-card p-6 text-foreground md:rounded-[36px] md:p-8">
              <div><h3 className="display m-0 text-[25px]">{k}</h3><p className="m-0 mt-3 text-[18px] leading-[1.5]">{v}</p></div>
              <div><CopyText text={v} label={`Copy: ${k.toLowerCase()}`} /></div>
            </div>
          ))}
        </div>
        <dl className="m-0 mt-12 grid gap-x-12 gap-y-6 text-[19px] sm:grid-cols-2 lg:grid-cols-4">
          {[["Made by", "Harsh Bhanushali, an engineering student in Vadodara, India"], ["Started", "November 2026"], ["Asked for feedback", `${FACTS.emails} researchers and clinicians in ${FACTS.countries} countries and regions; ${FACTS.repliers} wrote back`], ["Costs", "Nothing. Open source, MIT licence"],
            ["Runs on", "Any modern phone, tablet or laptop browser"], ["Recognition", "Top 10 of 212 entries, Learn AR with SPECS, Round 2 (Devpost and Snap)"], ["Not yet", "Tried with patients, or on a real headset"], ["Address", SITE.replace("https://", "")]].map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="m-0 mt-0.5 text-muted-foreground">{v}</dd></div>)}
        </dl>
      </Panel>
      <Section labelledBy="pictures-h">
        <H2 id="pictures-h">Pictures</H2>
        <Lede className="mt-5">Free to use with an article about Purna. The rounds shown are played by simulated players.</Lede>
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          {([["scenes/half-home-wide", "A home seen from above. The right half is in daylight, the left half is dark."], ["devices/own-wide", "The headset version: clay lamps on a table in a living room"], ["table/lamps", "Clay lamps on the table"], ["table/flowers", "Daisies on the table"]] as const).map(([src, alt]) => <a key={src} href={`/media/${src}.webp`} download className="block"><Still src={src} alt={alt} width={1440} height={900} className="aspect-[8/5] rounded-3xl object-cover md:rounded-[36px]" /></a>)}
          <div className="relative aspect-[8/5] rounded-3xl bg-[#2a1140] md:rounded-[36px]"><Flower petals={flowerFrom(5, 6, 6, 6)} label="A round’s flower: every petal on the right is lit, and five of six on the left." className="absolute inset-0 m-auto aspect-square h-[84%] w-auto" /></div>
          <div className="grid aspect-[8/5] place-items-center overflow-clip rounded-3xl bg-marigold md:rounded-[36px]"><Cut name="plate" alt="A plate with only its right half eaten." className="mx-auto w-[56%]" /></div>
        </div>
        <p className="m-0 mt-14 text-[21px]">Questions, an interview, another format? <a href={mailto("Purna: press")}>{CONTACT}</a></p>
      </Section>
    </SiteFrame>
  );
}
