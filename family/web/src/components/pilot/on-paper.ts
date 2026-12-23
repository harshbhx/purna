// The page itself, when someone prints it. Browsers leave backgrounds out, and white words would go with them; and every
// answer is closed on the screen, so a committee with paper in its hands would get sixteen questions and no answers.
import { useEffect, type RefObject } from "react";

/** Dark words and lines on white, whatever the screen shows. For the page, and again for each night panel on it. */
export const PAPER = "print:bg-white! print:text-[#2a1140]! print:[--background:#fff]! print:[--foreground:#2a1140]! print:[--muted-foreground:#4a3560]! print:[--night-muted:#4a3560]! print:[--border:#cfc3de]! print:[--night-line:#cfc3de]! print:[--petal-line:#cfc3de]! print:[--link:#5b2f8f]! print:[--right:#5b2f8f]! print:[--thing-edge:#2a1140]!";
/** Nothing that belongs together is torn apart by the end of a sheet. */
export const WHOLE = "[&_:is(h2,h3)]:break-after-avoid [&_:is(li,figure,details,form,dl>div,[role=row])]:break-inside-avoid";

/** Opens every answer while the page is printed, and puts them back as they were. */
export function useAnswersOnPaper(page: RefObject<HTMLElement>) {
  useEffect(() => {
    let was: { el: HTMLDetailsElement; open: boolean; name: string | null }[] = [];
    const before = () => {
      was = [...(page.current?.querySelectorAll("details") ?? [])].map((el) => ({ el, open: el.open, name: el.getAttribute("name") }));
      for (const { el } of was) el.removeAttribute("name");      // with a shared name, only one can be open
      for (const { el } of was) el.open = true;
    };
    const after = () => {
      for (const { el, open } of was) el.open = open;
      for (const { el, name } of was) if (name) el.setAttribute("name", name);
      was = [];
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, [page]);
}
