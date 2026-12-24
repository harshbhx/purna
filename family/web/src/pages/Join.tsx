import { useEffect, useState } from "react";
import { Logo } from "@/components/purna/logo";
import { takeFragment } from "@/lib/api";
import { holdInvite } from "@/lib/invite";

/** Hands the key in an invite to the family's page, which asks before it takes another page's place. It goes along in the
 *  address only when this browser keeps nothing from one page to the next. */
export function Join() {
  const [msg, setMsg] = useState("Opening the family page…");
  useEffect(() => {
    const k = takeFragment("k");
    if (k) location.replace(holdInvite(k) ? "/family" : `/family#k=${k}`);
    else setMsg("This invite link is missing its key. Ask your family to copy it again.");
  }, []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-5 text-center">
      <Logo className="h-11" />
      <p id="out" className="m-0 max-w-[40ch] text-[19px] text-muted-foreground">{msg}</p>
    </main>
  );
}
