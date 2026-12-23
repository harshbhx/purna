// What we're looking for, said straight: what each one asks of you, what you'd get, and a way to write with the subject filled in.
import { H2, Lede } from "@/components/site/parts";
import { mailto } from "@/lib/facts";

export const ASKS: { who: string; ask: string; get: string; subject: string; write: string; see?: { href: string; words: string } }[] = [
  {
    who: "A clinic to lead the first pilot", subject: "Purna: leading the first pilot", write: "Write about leading it",
    ask: "A doctor who leads and decides, a therapist for two sessions a person and a call a week, someone to do the tests, and your ethics committee.",
    get: "Purna, free and set up for your plan. The changes you want before it starts. Every number as a file, and results we publish together, whatever they say.",
  },
  {
    who: "A clinical lead or adviser", subject: "Purna: advising on it", write: "Write about advising",
    ask: "Twenty minutes to begin with. Play a round, read the plan, and tell us what’s wrong with them.",
    get: "A say in what’s built and how it’s tested. We use your name only if you agree in writing.",
  },
  {
    who: "A small grant for the pilot", subject: "Purna: funding the first pilot", write: "Write about funding it",
    ask: "Tablets to lend, an independent assessor’s time, families’ travel, forms and printing. The software is already built.",
    get: "The budget, line by line, when you write. A public report at the end, good or bad.",
  },
  {
    who: "Headsets and glasses to test on", subject: "Purna: a device to test on", write: "Write about a device",
    ask: "The loan of a Meta Quest 3 or 3S, a Samsung Galaxy XR, or Snap SPECS.",
    get: "What worked on your device and what didn’t, written up, with the fixes in the open.",
  },
  {
    who: "People who speak other languages", subject: "Purna: another language", write: "Write about a language", see: { href: "/words", words: "Hear every line" },
    ask: "Listen to Purna in Spanish, French, Portuguese, Hindi or Gujarati, and write better whatever sounds wrong. Or help us add your own.",
    get: "Purna in your language, free for everyone who speaks it, and thanks by name if you’d like that.",
  },
  {
    who: "Research groups", subject: "Purna: a study", write: "Write about a study",
    ask: "A question you’d like answered, and someone who knows how to ask it well.",
    get: "An open task with fixed tables, every find and hint with its time as JSON or CSV, and code you can change.",
  },
];

export function Asks() {
  const heads = ["What we’d ask of you", "What you’d get"];
  return (
    <>
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <H2 id="asks-h">What we’re looking for</H2>
        <Lede>Can’t do any of these, but know someone who might? An introduction helps as much.</Lede>
      </div>
      <table className="pt-rows mt-12 w-full border-collapse text-left text-[18.5px] leading-[1.5] md:mt-14">
        <thead><tr><th scope="col" className="w-[27%]"><span className="sr-only">Who</span></th>{heads.map((h) => <th key={h} scope="col" className="pr-8 pb-3 text-[18px] font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {ASKS.map((a) => (
            <tr key={a.who} className="align-top">
              <th scope="row" className="display text-[26px] leading-[1.14] text-balance">{a.who}</th>
              <td data-h={heads[0]}>{a.ask}</td>
              <td data-h={heads[1]}>{a.get}<span className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 font-semibold">{a.see && <a href={a.see.href}>{a.see.words}</a>}<a href={mailto(a.subject)}>{a.write}</a></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
