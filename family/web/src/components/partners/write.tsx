// One way to write. Say who you are, and the email opens in your own mail app with its subject filled in.
import { useState } from "react";
import { H2 } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { CONTACT, mailto } from "@/lib/facts";

export const READERS: { id: string; label: string; subject: string }[] = [
  { id: "clinic", label: "A clinic or hospital", subject: "Purna: a clinic or hospital" },
  { id: "funder", label: "A funder", subject: "Purna: a funder" },
  { id: "university", label: "A university or incubator", subject: "Purna: a university or incubator" },
  { id: "company", label: "A company", subject: "Purna: a company" },
  { id: "research", label: "A research group", subject: "Purna: a research group" },
  { id: "press", label: "A journalist", subject: "Purna: a journalist" },
  { id: "other", label: "Someone else", subject: "Purna" },
];

export function Write() {
  const [who, setWho] = useState(READERS[0]);
  return (
    <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <H2 id="write-h" className="text-[clamp(46px,7vw,100px)]">Write to Harsh</H2>
        <p className="m-0 mt-6 max-w-[44ch] text-[21px] leading-[1.45] text-pretty md:text-[23px]">Harsh Bhanushali, an engineering student in Vadodara, India, makes Purna and reads every email himself. Say who you are, and your email opens with the subject filled in.</p>
        <p className="display m-0 mt-9 text-[clamp(24px,3.4vw,44px)]"><a href={mailto(who.subject)}>{CONTACT}</a></p>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="p-0 text-[19px] font-semibold">I’m writing as</legend>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {READERS.map((r) => (
            <label key={r.id} className="relative cursor-pointer">
              <input type="radio" name="reader" value={r.id} checked={who.id === r.id} onChange={() => setWho(r)} className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0" />
              <span className="flex min-h-[52px] items-center rounded-full border-2 border-[#2a1140]/35 px-5 text-[18px] font-semibold peer-checked:border-[#2a1140] peer-checked:bg-[#2a1140] peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#2a1140]">{r.label}</span>
            </label>
          ))}
        </div>
        <Button asChild size="xl" className="mt-8"><a href={mailto(who.subject)}>Write the email</a></Button>
      </fieldset>
    </div>
  );
}
