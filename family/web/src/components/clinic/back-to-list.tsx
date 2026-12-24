// On /play, after the first round of somebody a therapist has just started with: the way back to the therapist's page, where theirs
// is made (new-person.tsx). For the therapist, so in English like that page, whatever language the round is in.
import { Button } from "@/components/ui/button";
import { noNewcomer } from "@/lib/new-person";

export function BackToList({ name, onNobody }: { name: string; /** It was somebody else after all. */ onNobody: () => void }) {
  return (
    <section id="back-to-list" lang="en" aria-labelledby="back-h" className="on-marigold flex w-full flex-col items-start gap-4 rounded-3xl p-6 sm:p-7 [overflow-wrap:anywhere]">
      <div><h2 id="back-h" className="display m-0 text-[28px] leading-tight">Now make {name}’s page</h2><p className="m-0 mt-2 text-[18px] leading-normal">Nothing is kept yet. It’s made on your own list, with this round on it.</p></div>
      <div className="flex w-full flex-wrap gap-3"><Button asChild size="lg" className="max-sm:w-full"><a href="/doctor#played">To your list</a></Button><Button size="lg" variant="outline" className="max-sm:w-full" onClick={() => { noNewcomer(); onNobody(); }}>It wasn’t {name}</Button></div>
    </section>
  );
}
