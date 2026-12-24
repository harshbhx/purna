// Purna sends nobody a message, and no therapist either, so a week without practice is only seen by whoever thinks of looking. This puts the
// looking into their own calendar, on the day they're here today, every week: a file made on this device, with nobody's name in it.
import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { makeReminder } from "@/lib/calendar";
import { fromMonday } from "@/lib/family";
import { saveFile } from "@/lib/my-data";

export function EveryWeek() {
  const [added, setAdded] = useState(false), [now] = useState(() => new Date()), day = now.toLocaleDateString("en-GB", { weekday: "long" });
  const add = () => {
    saveFile("purna-list.ics", "text/calendar;charset=utf-8", makeReminder({ days: [fromMonday(now)], time: "09:00", url: `${location.origin}/doctor`, title: "Purna: who practised this week?", body: "Open your list. Whoever has a reason to look stands first." }));
    setAdded(true);
  };
  return (
    <section id="every-week" aria-labelledby="every-week-h" className="flex max-w-[760px] flex-wrap items-center justify-between gap-x-8 gap-y-3.5 px-1">
      <div className="min-w-0 flex-[1_1_300px]">
        <h2 id="every-week-h" className="m-0 font-sans text-[19px] leading-snug font-semibold tracking-normal">See next week who practised</h2>
        <p className="m-0 mt-1 text-[17px] leading-normal text-muted-foreground" role="status">{added ? "Open the file, and your calendar asks to add it." : "Purna sends no messages, so nobody tells you when somebody stops."}</p>
      </div>
      <Button size="lg" variant="outline" onClick={add}><CalendarPlus />Every {day}, in my calendar</Button>
    </section>
  );
}
