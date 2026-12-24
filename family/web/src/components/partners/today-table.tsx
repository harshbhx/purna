// What there is today for people with neglect, and where each thing stops. Purna is in the same table and gets the same
// question. Every claim about somebody else's work links to where it was read (numbers.ts).
import type { ReactNode } from "react";
import { H2, Lede } from "@/components/site/parts";
import { cn } from "@/lib/utils";
import { SOURCES } from "./numbers";

const Src = ({ s, children }: { s: keyof typeof SOURCES; children: ReactNode }) => <a href={SOURCES[s].href}>{children}</a>;

const ROWS: { what: string; about: string; well: ReactNode; stops: ReactNode; ours?: boolean }[] = [
  {
    what: "Paper tests", about: "Bells, Apples, Ota: cross out every target on a sheet",
    well: <>Quick and trusted. Crossing-out and drawing are what <Src s="survey">clinicians use most</Src>.</>,
    stops: <>It’s one sheet, on one day, with a clinician in the room. Tests built on daily life <Src s="common">find neglect more often</Src>: in 53% of people, against 24%.</>,
  },
  {
    what: "Therapy in person", about: "Practising the search, prism glasses, and more",
    well: <>Practice may make people <Src s="scanning">better at searching</Src>, and some experts would <Src s="prism">start with prism glasses</Src>.</>,
    stops: <>It takes a therapist and many visits. And a <Src s="cochrane">review of 65 trials</Src> couldn’t say whether any of it helps in daily life. It asks clinicians to carry on, and to take part in trials.</>,
  },
  {
    what: "Apps and home training", about: "Some from research groups, some for sale, one free",
    well: <>In two small trials, people who trained did better than those they were compared with: <Src s="negami">with an app on a tablet</Src>, in hospital, and <Src s="rossit">in ten sessions alone at home</Src>. Five small trials of <Src s="virtual">practice in virtual reality</Src> found a small gain in everyday life, with low certainty.</>,
    stops: <>Those trials are small. The free one, <Src s="eyesearch">Eye-Search</Src>, was made for lost sight: in its study, <Src s="sixteen">16 people who had only neglect</Src> showed no clear gain. What’s missing is bigger trials that look at daily life.</>,
  },
  {
    what: "Purna", about: "About ten minutes, most days, on a phone they already have", ours: true,
    well: <>Free and at home. The family and the therapist see the same round, and anyone can read the code.</>,
    stops: <>Tested so far with simulated players. The first pilot with people who have neglect is in preparation. Whether it helps in daily life, nobody knows yet.</>,
  },
];

export function TodayTable() {
  const heads = ["What it does well", "Where it stops"];
  return (
    <>
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <H2 id="today-h">What there is today, and where it stops</H2>
        <Lede>Purna is in the same table, and gets the same question.</Lede>
      </div>
      <table className="pt-rows mt-12 w-full border-collapse text-left text-[18.5px] leading-[1.5] md:mt-14">
        <thead><tr><th scope="col" className="w-[25%]"><span className="sr-only">What</span></th>{heads.map((h) => <th key={h} scope="col" className="pr-8 pb-3 text-[18px] font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.what} className={cn("align-top", r.ours && "pt-ours")}>
              <th scope="row" className="font-normal"><span className="display block text-[27px] leading-[1.12]">{r.what}</span><span className="mt-1.5 block max-w-[24ch] text-[17px] leading-snug text-muted-foreground">{r.about}</span></th>
              <td data-h={heads[0]}>{r.well}</td>
              <td data-h={heads[1]}>{r.stops}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
