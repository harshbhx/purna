// Brand and press: the words, the logo, everything for paper and for social, the pictures and the colours, for anyone who writes about
// Purna or puts its name on a wall. What each piece is and says comes from components/brand/pack.ts; scripts/brand draws them.
import { Logo } from "@/components/brand/flower";
import { Posts, Profile, Sizes, Stories } from "@/components/brand/for-social";
import { Grounds, Rules } from "@/components/brand/logo-rules";
import { CopyText } from "@/components/brand/look";
import { OnPaper } from "@/components/brand/on-paper";
import { ABOUT, DAISY, HOST, KIT_MB, PREVALENCE } from "@/components/brand/pack";
import { Palette } from "@/components/brand/palette";
import { Cut } from "@/components/site/cut";
import { H2, Lede, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { CONTACT, FACTS, mailto } from "@/lib/facts";

const HERE = [["#facts", "The words"], ["#logo", "The logo"], ["#paper", "On paper"], ["#social", "For social"], ["#pictures", "Pictures"], ["#colours", "Colours and type"]];
const KNOWN: [string, string][] = [
  ["Made by", "Harsh Bhanushali, an engineering student in Vadodara, India"], ["Started", "November 2026"], ["Where it stands", "First pilot in preparation. The headset version runs in simulators so far."],
  ["Shaped by", `${FACTS.emails} researchers and clinicians in ${FACTS.countries} countries and regions were asked, ${FACTS.repliers} wrote back, and it changed ${FACTS.feedbackPrs} times`],
  ["Runs on", "Any modern phone, tablet or laptop browser"], ["Costs", "Nothing. Open source, MIT licence"], ["Recognition", "Top 10 of 212 entries, Learn AR with SPECS, Round 2 (Devpost and Snap)"], ["Address", HOST],
];
const VOICE: [string, string][] = [
  ["The side they miss", "The neglected side"], ["They stop noticing", "They ignore"], ["Practice, a round", "Rehab, therapy, treatment, a game"], ["The person you care for", "The patient, the user"],
  ["We don’t know yet whether it helps", "Proven, clinically tested, a breakthrough"],
];
const PICTURES = [
  ["scenes/half-home-wide", "Half a home", "A home seen from above. The right half is in daylight, the left half is dark."], ["devices/own-wide", "The headset version", "Clay lamps on a wooden table in a living room, with the words “Find the whole lamps”. A simulated headset, over a photo of a room."],
  ["table/lamps", "A round with clay lamps", "Clay lamps on a dark table. Some are lit, and two are broken."], ["table/flowers", "A round with daisies", "Daisies on a light table. Some are marigold, some are white, and three have petals missing on one side."],
] as const;

const SUB = "display m-0 text-[clamp(30px,3.4vw,44px)]";

export function Brand() {
  const [line, fifty, hundred] = ABOUT;
  return (
    <SiteFrame english plain>
      <section aria-labelledby="page-h" className="px-3 md:px-4">
        <div className="panel on-marigold">
          <div className="wrap flex min-h-[min(700px,84svh)] flex-col justify-between gap-12 pt-12 pb-6 md:pt-20 md:pb-8">
            <h1 id="page-h" className="m-0"><Logo tone="marigold" className="h-auto w-full max-w-[980px]" /><span className="sr-only">Purna: brand and press</span></h1>
            <div>
              <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
                <p className="m-0 max-w-[34ch] text-[22px] leading-[1.4] text-balance md:text-[27px]">For your article, your waiting room, your slide or your feed. Take anything. No need to ask.</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><Button asChild size="xl"><a href="/logos/purna-brand.zip" download>Download it all</a></Button><span className="text-[18px]">One zip, {KIT_MB} MB</span></div>
              </div>
              <nav aria-label="On this page" className="mt-10 border-t-2 border-border pt-3 md:mt-14">
                <ul className="m-0 flex list-none flex-wrap gap-x-8 p-0">{HERE.map(([to, name]) => <li key={to}><a href={to} className="inline-flex min-h-12 items-center text-[18px] font-semibold md:text-[19px]">{name}</a></li>)}</ul>
              </nav>
            </div>
          </div>
        </div>
      </section>

      <Section id="facts" labelledBy="facts-h">
        <H2 id="facts-h" className="sr-only">The words</H2>
        <p className="display m-0 max-w-[21ch] text-[clamp(36px,5.6vw,76px)] text-balance">{line.text}</p>
        <CopyText text={line.text} label="Copy the line" className="mt-7">Copy the line</CopyText>
        <div className="mt-16 grid gap-x-16 gap-y-12 md:mt-24 lg:grid-cols-[1fr_1.35fr]">
          <div><h3 className="display m-0 text-[27px]">{fifty.size}</h3><p className="m-0 mt-3 mb-6 text-[20px]">{fifty.text}</p><CopyText text={fifty.text} label="Copy the fifty words" /></div>
          <div><h3 className="display m-0 text-[27px]">{hundred.size}</h3><p className="m-0 mt-3 mb-6 text-[20px]">{hundred.text}</p><CopyText text={hundred.text} label="Copy the hundred words" /></div>
        </div>
        <dl className="m-0 mt-16 grid gap-x-12 gap-y-8 border-t-2 border-border pt-10 text-[18px] sm:grid-cols-2 lg:grid-cols-4">
          {KNOWN.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="m-0 mt-0.5 text-muted-foreground">{v}</dd></div>)}
        </dl>
        <p className="m-0 mt-8 text-[18px] text-muted-foreground">Where “4 in 10” comes from: <a href={PREVALENCE.link}>Esposito, Shekhtman and Chen, 2021</a>, a review of 41 studies.</p>
      </Section>

      <Panel id="logo" labelledBy="logo-h">
        <H2 id="logo-h">The logo</H2>
        <div className="mt-12"><Grounds /></div>
        <Rules />
      </Panel>
      <Section labelledBy="why-h">
        <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.25fr]">
          <Cut name="drawing" alt="A pencil drawing of a daisy that has petals only on its right side." className="mx-auto w-[74%] max-w-[340px]" />
          <div>
            <H2 id="why-h">Why a daisy</H2>
            <Lede className="mt-6">Ask someone with left neglect to copy a daisy and they’ll often leave out the petals on its left (<a href={DAISY.link}>{DAISY.short}</a>). Purna’s flower has all eight, and those four are lit.</Lede>
            <p className="m-0 mt-5 max-w-[52ch] text-[20px] text-muted-foreground md:text-[22px]">Purna, <span lang="hi" className="font-deva">पूर्ण</span>, is Sanskrit and Hindi for whole. Say “poor-na”.</p>
          </div>
        </div>
      </Section>

      <Panel on="petal" id="paper" labelledBy="paper-h">
        <H2 id="paper-h">On paper</H2>
        <Lede className="mt-5">For a ward, a waiting room or a kitchen table. Print as many as you like. No clinician has reviewed the poster and the leaflet yet, so please read them first.</Lede>
        <OnPaper />
      </Panel>

      <Panel on="night" id="social" labelledBy="social-h">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
          <div><H2 id="social-h">For social</H2><Lede className="mt-5">Press a picture for words that are ready to post, and a description for people who can’t see it.</Lede></div>
          <Button asChild size="lg" variant="night"><a href="/logos/posts/purna-captions.md" download>All the words in one file</a></Button>
        </div>
        <div className="mt-12"><Posts /></div>
        <div className="mt-20 grid gap-x-16 gap-y-7 md:mt-28 lg:grid-cols-[1fr_2fr]">
          <div><h3 className={SUB}>Three stories</h3><p className="m-0 mt-4 max-w-[34ch] text-[19px] text-muted-foreground">Post them one after another. The plate stands in the same place in the first two, so a tap turns it round.</p></div>
          <Stories />
        </div>
        <h3 className={`${SUB} mt-20 md:mt-28`}>Profile and covers</h3>
        <div className="mt-7 grid gap-x-16 gap-y-8 lg:grid-cols-[1.35fr_1fr]"><Profile /><Sizes /></div>
      </Panel>

      <Section id="pictures" labelledBy="pictures-h">
        <H2 id="pictures-h">Pictures</H2>
        <Lede className="mt-5">Free to use with an article about Purna. The rounds are played by simulated players. Prefer it moving? <a href={FACTS.video}>The film</a> takes three minutes.</Lede>
        <ul className="m-0 mt-12 grid list-none grid-cols-2 gap-x-3 gap-y-5 p-0 md:gap-x-4 md:gap-y-7">
          {PICTURES.map(([src, name, alt]) => (
            <li key={src}><Still src={src} alt={alt} width={1440} height={900} className="aspect-[4/3] rounded-2xl object-cover md:aspect-[8/5] md:rounded-[36px]" />
              <p className="m-0 mt-2 flex flex-col text-[17px] md:mt-1.5 md:flex-row md:items-center md:justify-between md:gap-x-4"><b className="font-semibold">{name}</b><a href={`/media/${src}.webp`} download className="inline-flex min-h-12 items-center" aria-label={`Download the picture: ${name}`}>Download</a></p></li>
          ))}
        </ul>
      </Section>

      <Panel id="colours" labelledBy="colours-h">
        <H2 id="colours-h">One marigold at night</H2>
        <div className="mt-12"><Palette /></div>
        <div className="mt-16 grid gap-x-14 gap-y-12 md:grid-cols-3">
          <div><p className="display m-0 text-[clamp(38px,4vw,54px)] leading-none">Gabarito</p><p className="m-0 mt-4 max-w-[32ch] text-[18px] text-muted-foreground">Names, headlines and big numbers. Round, like the petals. By Naipe Foundry.</p></div>
          <div><p className="m-0 text-[clamp(30px,3vw,40px)] leading-[1.08] font-semibold">Atkinson Hyperlegible Next</p><p className="m-0 mt-4 max-w-[32ch] text-[18px] text-muted-foreground">Everything people read. The Braille Institute drew it for people who see less well.</p></div>
          <div><p className="font-deva m-0 text-[clamp(38px,4vw,54px)] !leading-none font-semibold">Mukta <span lang="hi">पूर्ण</span></p><p className="m-0 mt-4 max-w-[32ch] text-[18px] text-muted-foreground">Hindi, and its sister Mukta Vaani for Gujarati. By Ek Type. All of them are free, under the SIL Open Font License.</p></div>
        </div>
        <div className="mt-20 grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]">
          <div><h2 id="voice-h" className="display m-0 text-[clamp(34px,4vw,52px)]">How Purna talks</h2><Lede className="mt-5">Like a kind person who knows what they’re talking about and has no time for long words.</Lede></div>
          <table aria-labelledby="voice-h" className="w-full border-collapse text-left text-[19px]">
            <thead><tr><th scope="col" className="w-1/2 pr-6 pb-3 text-[18px] font-semibold">We say</th><th scope="col" className="pb-3 text-[18px] font-semibold">We don’t say</th></tr></thead>
            <tbody>{VOICE.map(([a, b]) => <tr key={a} className="border-t-2 border-border"><td className="py-4 pr-6 align-top font-semibold">{a}</td><td className="py-4 align-top text-muted-foreground">{b}</td></tr>)}</tbody>
          </table>
        </div>
      </Panel>
      <Section labelledBy="ask-h" className="!py-20">
        <h2 id="ask-h" className="display m-0 max-w-[24ch] text-[clamp(30px,3.6vw,46px)] text-balance">Questions, an interview, another size?<br /><a href={mailto("Purna: press")} className="inline-block py-2 [overflow-wrap:anywhere]">{CONTACT}</a></h2>
      </Section>
    </SiteFrame>
  );
}
