// What an ethics committee will ask about the pilot: what isn't settled and who settles it, then the straight answers.
import type { ReactNode } from "react";
import { Name, Src } from "./parts";
import { FACTS } from "@/lib/facts";
import { N, STANDS } from "./plan";
import { ICMR_ASKS, SHEET } from "./words";

export const OPEN: { key: string; cells: ReactNode[] }[] = [
  { key: "sponsor", cells: [<Name t="Who signs as the sponsor" />, "The clinic and its committee", <>When a doctor starts a study, India’s guidelines make that doctor or their institution the sponsor. It isn’t a role Purna can take over later. <Src id="icmr">ICMR, 2.6.4</Src></>] },
  { key: "cover", cells: [<Name t="Cover, if someone is harmed" />, "The sponsor arranges it, the committee agrees it", <>Treatment for harm from the study has to be free, with compensation on top. Nothing is in place yet. <Src id="icmr">ICMR, 2.6.2</Src></>] },
  { key: "tablet", cells: [<Name t="Whether results can stay on the tablet" />, "The ethics committee", "It isn’t built yet. Today, coded results go to Purna’s server, which may handle them outside India. If you want them to stay, we need to know early."] },
  { key: "registry", cells: [<Name t="Who puts it on the public registry" />, "The lead doctor and the sponsor", <>India’s registry charges nothing, looks at an entry within ten working days, and asks for the committee’s approval first. <Src id="ctri">CTRI</Src></>] },
  { key: "meeting", cells: [<Name t="The committee’s fee, and its next meeting" />, "The ethics committee", <>We’ll know once a clinic agrees. A committee that reviews health research has to be registered with the Department of Health Research. <Src id="committees">ICMR Bioethics Unit</Src></>] },
  { key: "regulator", cells: [<Name t="Whether the regulator has to be asked" />, "The committee and the lead doctor", <>Purna makes no medical claim, and no regulator has assessed it. We’d settle this before the pilot starts, not after. <a href="/trust">What Purna is and isn’t</a></>] },
];

/** ICMR's ten, each with the headings of our sheet that answer it. */
const Ten = () => (
  <ol aria-label="The ten things, and where the sheet says them" className="m-0 mt-5 list-none p-0 text-[18px]">
    {ICMR_ASKS.map((ask, i) => <li key={ask} className="grid gap-x-8 gap-y-0.5 border-t-2 border-border py-3 sm:grid-cols-[1.25fr_1fr]"><span className="font-semibold text-foreground">{ask}</span><span>{SHEET.parts.filter((p) => p.icmr.includes(i + 1)).map((p) => <span key={p.h} className="block">“{p.h}”</span>)}</span></li>)}
  </ol>
);

export const ANSWERED: { q: string; a: ReactNode }[] = [
  { q: `Why only ${N.start} people?`, a: <>The number follows the question. It’s enough to see whether people manage ten sessions, and what gets in the way. It’s far too few to show whether practice helps, so the pilot doesn’t test that, and nobody will say it did. The advice for randomised pilots gives the same reasons, and they hold here too: <Src id="consort">CONSORT, 2016</Src>.</> },
  { q: "Why isn’t anyone there to compare them with?", a: "Because the question isn’t whether Purna works. A comparison belongs in a bigger study, and only if this one gives a reason for it." },
  { q: "Why at home, and why ten sessions?", a: <>The question is about home, so that’s where it has to happen. Two sessions with a therapist and then ten at home over two weeks is the pattern of an earlier home study (<Src id="rossit" />), and two weeks is short enough for a tired family. The other plan was 8 to 10 people, three times a week for three weeks, in the clinic. That’s easier to watch, but it can’t tell us about home. The lead doctor decides.</> },
  { q: "What could go wrong?", a: <>The likely things are small: tiredness, dizziness, a headache, sore eyes, a stiff neck, and being upset at missing things. Someone sits beside them for every session, Purna asks how it felt after each round, and the therapist phones once a week. Nothing on the screen flashes. Families read the <a href="/docs/safety">safety guide</a> first, and the risks we’ve written down are on the <a href="/trust">trust page</a>.</> },
  { q: "Why leave out anyone who has ever had a seizure?", a: <>Seizures are common after a stroke: about 1 in 10 people develop epilepsy (<Src id="seizures" />). This is a first pilot, so it leaves out the people who’d be hurt most if we’re wrong about something.</> },
  { q: "Does the information sheet say everything it has to?", a: <>ICMR lists ten things that a sheet has to say (<Src id="icmr">box 5.1</Src>). This is where ours says each of them.<Ten /></> },
  { q: "What if they don’t know they have neglect?", a: "Many don’t. That’s why the family is there, why the sheet is read aloud, and why the clinician asks them to say it back. Some people won’t see the point of joining. Then the answer is no, and that’s fine." },
  { q: "What if someone can’t decide for themselves?", a: <>Whether they can join at all is for the lead doctor and the committee. India’s guidelines let the person the law allows sign for them, and the form has a place for that. A no from the person themselves still counts. <Src id="icmr">ICMR, sections 5 and 6</Src></> },
  { q: "What if they can’t read, or can’t sign?", a: <>The sheet is read aloud to everyone. A thumbprint is enough. For someone who can’t read, India’s guidelines ask for a witness who can, who isn’t family and has nothing to do with the study. The form has room for both. <Src id="icmr">ICMR, 5.4</Src></> },
  { q: "Does the tablet film or record anyone?", a: <>No. The microphone is never used. The camera is off unless someone switches on “Turn with your head”, and then each picture is used on the tablet and forgotten at once. Nothing is recorded or sent. <a href="/docs/privacy#the-camera">The camera, in full</a></> },
  { q: "Who made Purna, and does that touch the results?", a: "Harsh Bhanushali, an engineering student, made Purna, and would like it to do well. That’s a conflict of interest, and the papers say so. In this plan Harsh doesn’t choose who joins, ask for consent, do the tests or see a name. The results are published whatever they say." },
  { q: "Does anyone pay, or get paid?", a: "Taking part is free. Travel to the clinic is paid back, once a small grant is in. Whether people should get something for their time is for the committee to say." },
  { q: "What happens when the four weeks are over?", a: "The tablet goes back to the clinic. Purna stays free on any phone, tablet or laptop, so nobody loses it, and their therapist can say whether to go on. Everyone who took part hears what was found, in plain words." },
  { q: "What has been tested so far?", a: <>{STANDS} <a href="/results">The results are all here</a>, with the data. They show that the counting is right. How it feels to a person is what the pilot is for.</> },
  { q: "Have people with neglect had a say in it?", a: `Not yet, and that’s a gap. So far it has been shaped by those who study and treat neglect: we asked ${FACTS.emails} of them, ${FACTS.repliers} wrote back, and Purna changed ${FACTS.feedbackPrs} times because of it. Before the committee sees the information sheet, we’d like a few families at your clinic to read it and tell us what isn’t clear.` },
  { q: "Is anything still missing from the papers?", a: <>Yes: a shorter sheet for the healthy volunteers, the Gujarati and Hindi versions, and everything that’s blank because only your clinic knows it. The five that exist follow what ICMR’s <Src id="forms">application form</Src> asks for.</> },
];
