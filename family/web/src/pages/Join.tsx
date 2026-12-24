import { useEffect, useState } from "react";
import { Logo } from "@/components/purna/logo";
import { takeFragment } from "@/lib/api";
import { holdInvite } from "@/lib/invite";

/** Hands the key in an invite to the family's page, which asks before it takes another page's place. It goes along in the
 *  address only when this browser keeps nothing from one page to the next. */
export function Join() {
  const [lost, setLost] = useState(false);
  useEffect(() => {
    document.documentElement.removeAttribute("data-wait");                 // public/theme.js hides a page until it's in their language, and this one is in English only
    const k = takeFragment("k");
    if (k) location.replace(holdInvite(k) ? "/family" : `/family#k=${k}`);
    else setLost(true);
  }, []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-5 text-center">
      <Logo className="h-11" />
      <div id="out" className="flex flex-col items-center gap-4">
        <h1 className={lost ? "display m-0 max-w-[16ch] text-[clamp(34px,5vw,52px)] leading-[1.05] text-balance" : "m-0 font-sans text-[19px] font-normal tracking-normal text-muted-foreground"}>{lost ? "This invite link is missing its key." : "Opening the family’s page…"}</h1>
        {lost && <p className="m-0 max-w-[40ch] text-[19px] text-muted-foreground">Ask your family to copy it again, all of it: the key is at the end. If this device has a page already, <a href="/family">it opens here</a>.</p>}
      </div>
    </main>
  );
}
