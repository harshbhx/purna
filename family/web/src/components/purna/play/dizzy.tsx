// What to do when somebody is dizzy. What comes first stands large and in the middle, where whoever misses one side sees it too:
// as one paragraph it began at the far left of a phone, and "Stop for today" was what they'd miss. Then when it's a reason to call for help.
import { Alert } from "@/components/ui/alert";
import { sentences, type PlayText } from "@/lib/play-text";

/** It takes the place of the button that was pressed, so it's there for the focus as well: whoever shows it gives it that. */
export function DizzyAdvice({ t }: { t: PlayText }) {
  const [first, ...more] = sentences(t.dizzyB);
  return (
    <Alert id="dizzy-advice" variant="danger" tabIndex={-1} className="block outline-none max-w-[40rem] rounded-3xl p-6 text-center text-[19px]">
      <span className="display block text-[clamp(29px,3.6vw,40px)] leading-[1.08] text-balance">{first}</span>{" "}
      <span className="mt-4 block text-pretty">{more.join(" ")}</span>
    </Alert>
  );
}
