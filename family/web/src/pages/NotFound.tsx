// The page for any address that doesn't exist. Served with HTTP 404 by the Worker's static assets.
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/purna/logo";
import { Lamp } from "@/components/purna/night-table";
import { SiteFooter } from "@/components/purna/site-footer";
import { SkipLink } from "@/components/purna/skip-link";

export function NotFound() {
  return (
    <>
      <SkipLink />
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-5">
          <a href="/" className="no-underline"><Logo /><span className="sr-only">, home</span></a>
        </div>
      </header>
      <main id="main" className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-start justify-center gap-5 px-5 py-16">
        <svg viewBox="-16 -8 32 12" width="224" height="84" role="img" aria-label="Two lit diyas, and an empty place where a third would be" className="rounded-xl bg-[#241a14]">
          <Lamp it={{ id: 1, x: -9, u: 0, kind: "whole", chip: null }} lit />
          <Lamp it={{ id: 2, x: 0, u: 0, kind: "whole", chip: null }} lit />
          <ellipse cx="9" cy="2.1" rx="3" ry=".5" fill="none" stroke="#8a6a55" strokeWidth=".3" strokeDasharray=".8 .8" />
        </svg>
        <h1 className="m-0 text-[clamp(28px,5vw,40px)] font-semibold leading-tight">This lamp isn't here.</h1>
        <p className="m-0 text-[17px] text-muted-foreground">The page you asked for doesn't exist, or it has moved. Nothing is wrong with your sessions.</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild><a href="/" className="no-underline">Go to the home page</a></Button>
          <Button asChild variant="outline"><a href="/play" className="no-underline">Try a round</a></Button>
          <Button asChild variant="outline"><a href="/docs" className="no-underline">Read the docs</a></Button>
        </div>
        <p className="m-0 text-[14.5px] text-muted-foreground">Came here from a link a family shared with you? Ask them for a fresh one: therapist links stop working after seven days.</p>
      </main>
      <SiteFooter />
    </>
  );
}
