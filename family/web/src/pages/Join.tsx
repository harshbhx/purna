import { useEffect, useState } from "react";
import { Logo } from "@/components/purna/logo";
import { setKey, takeFragment } from "@/lib/api";

export function Join() {
  const [msg, setMsg] = useState("Opening the family page…");
  useEffect(() => {
    const k = takeFragment("k");
    if (k && setKey(k)) location.replace("/");
    else setMsg(k ? "This browser won’t save the link (private mode?). Open it in a normal window." : "This invite link is missing its key. Ask your family to copy it again.");
  }, []);
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-background px-5 text-center">
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)] blur-3xl" />
      <Logo size="lg" className="relative" />
      <p id="out" className="relative m-0 text-lg text-muted-foreground">{msg}</p>
    </main>
  );
}
