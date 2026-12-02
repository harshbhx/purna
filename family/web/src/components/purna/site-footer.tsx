// The footer is the end of the evening, dark in both themes: a closing line, the links, and a row of diyas that light
// one by one from the left when it comes into view, under the name, which they light from below. The docs use the
// compact version: the same links in one quiet row, so reading pages end calmly.
import { ArrowUp, CirclePlay, GitBranch, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FACTS } from "@/lib/facts";
import { Logo } from "./logo";
import { Lamp } from "./night-table";

const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  { title: "Purna", links: [{ label: "How it works", href: "/#how" }, { label: "Reading a session", href: "/#read" }, { label: "For families", href: "/#families" }, { label: "For therapists", href: "/#therapists" }, { label: "On your glasses", href: "/#get" }, { label: "I have a code", href: "/#code" }] },
  { title: "Docs", links: [{ label: "Safety", href: "/docs#safety" }, { label: "Setting up the glasses", href: "/docs#setup" }, { label: "Guide for carers", href: "/docs#carers" }, { label: "Guide for therapists", href: "/docs#therapists" }, { label: "For clinicians", href: "/docs#clinicians" }, { label: "Results so far", href: "/docs#results" }, { label: "Glossary", href: "/docs#glossary" }, { label: "Privacy", href: "/docs#privacy" }, { label: "Terms", href: "/docs#terms" }, { label: "Accessibility", href: "/docs#accessibility" }] },
  { title: "Project", links: [{ label: "Research behind it", href: "/docs#research" }, { label: "Design brief", href: "https://github.com/harshbhx/purna/blob/main/devpost/design-brief.md" }, { label: "Security", href: "https://github.com/harshbhx/purna/blob/main/SECURITY.md" }, { label: "Snap SPECS and Lens Studio", href: "https://developers.specs.com/" }, { label: "Cloudflare Workers and D1", href: "https://developers.cloudflare.com/workers/" }, { label: "Credits and licences", href: "https://github.com/harshbhx/purna/blob/main/family/THIRD_PARTY.md" }] },
];

const LAMPS = 15;

/** A row of diyas that light from the left, one after another, the first time the footer is seen. */
function LampRow() {
  const ref = useRef<SVGSVGElement>(null);
  const [lit, setLit] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setLit(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLit(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const gap = 100 / (LAMPS - 1);
  return (
    <svg ref={ref} viewBox="-4 -9 108 13" aria-hidden="true" className="footer-lamps block h-auto w-full">
      <defs>
        <radialGradient id="ft-glow"><stop offset="0" stopColor="#ffb23f" stopOpacity=".55" /><stop offset="1" stopColor="#ffb23f" stopOpacity="0" /></radialGradient>
      </defs>
      {Array.from({ length: LAMPS }, (_, i) => (
        <g key={i} style={{ ["--d" as string]: `${i * 110}ms` }}>
          <Lamp it={{ id: i, x: i * gap, u: 0, kind: "whole", chip: null, scale: 0.62 }} lit={lit} />
        </g>
      ))}
    </svg>
  );
}

const COMPACT = [
  { label: "Home", href: "/" }, { label: "Try the table", href: "/play" }, { label: "Watch the film", href: FACTS.video },
  { label: "Safety", href: "/docs#safety" }, { label: "Privacy", href: "/docs#privacy" }, { label: "Terms", href: "/docs#terms" },
  { label: "Accessibility", href: "/docs#accessibility" }, { label: "Source on GitHub", href: "https://github.com/harshbhx/purna" },
  { label: "Credits", href: "https://github.com/harshbhx/purna/blob/main/family/THIRD_PARTY.md" },
];

function toTop() {
  window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  if (compact) return (
    <footer className="no-print border-t border-border">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div>
          <Logo />
          <p className="mt-3 mb-0 max-w-[52ch] text-[14px] leading-relaxed text-muted-foreground">A practice tool for spatial neglect, not a medical device: it doesn’t diagnose or treat. Free and open source.</p>
        </div>
        <nav aria-label="Footer" className="md:max-w-[440px]">
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2.5 p-0 text-[14px] md:justify-end">
            {COMPACT.map((l) => <li key={l.label}><a href={l.href} className="text-muted-foreground no-underline transition-colors hover:text-foreground">{l.label}</a></li>)}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-6">
          <span>© 2026 Harsh Bhanushali. MIT licence. No ads and no tracking.</span>
          <button type="button" onClick={toTop} className="inline-flex min-h-6 items-center gap-1.5 bg-transparent p-0 text-[13px] text-muted-foreground hover:text-foreground">
            <ArrowUp className="size-3.5" aria-hidden="true" />Back to top
          </button>
        </div>
      </div>
    </footer>
  );
  return (
    <footer className="band-night relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-flame/60 to-transparent" />
        <div className="absolute -bottom-40 -left-40 h-[640px] w-[70%] rounded-full bg-[radial-gradient(closest-side,oklch(0.78_0.16_62/0.28),transparent)] blur-2xl" />
        <div className="absolute -top-56 right-[-15%] h-[520px] w-[60%] rounded-full bg-[radial-gradient(closest-side,oklch(0.5_0.13_275/0.35),transparent)] blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 pt-20 md:pt-24">
        <div className="grid gap-14 lg:grid-cols-[1.05fr_1.2fr]">
          <div>
            <Logo tone="light" />
            <p className="display mt-8 mb-0 max-w-[14ch] text-[40px] leading-[1.02] font-semibold text-night-foreground md:text-[54px]">Every lamp, on both sides of the table.</p>
            <p className="mt-5 mb-0 max-w-[46ch] text-[15.5px] leading-relaxed text-night-muted">Purna is free and open source. It’s a practice tool, not a medical device: it doesn’t diagnose or treat. Talk to your therapist, and read the <a href="/docs#safety">safety guide</a> before using it.</p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Button asChild variant="flame" className="rounded-full"><a href="/play" className="no-underline"><Play aria-hidden="true" />Try the table</a></Button>
              <Button asChild variant="night" className="rounded-full"><a href={FACTS.video} rel="noreferrer" className="no-underline"><CirclePlay aria-hidden="true" />Watch the film</a></Button>
              <Button asChild variant="night" className="rounded-full"><a href="https://github.com/harshbhx/purna" className="no-underline"><GitBranch aria-hidden="true" />Source on GitHub</a></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3">
            {COLS.map((c) => (
              <div key={c.title}>
                <h2 className="m-0 font-sans text-[14px] font-semibold text-night-foreground">{c.title}</h2>
                <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 p-0">
                  {c.links.map((l) => (
                    <li key={l.label}><a href={l.href} className="footer-link text-[15px] text-night-muted no-underline">{l.label}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="relative mx-auto mt-16 max-w-6xl px-5 md:mt-20">
        <LampRow />
        <p className="footer-word display m-0 text-center font-semibold select-none">
          Purna <span lang="hi" className="font-deva">पूर्ण</span>
        </p>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5 text-[13.5px] text-night-muted">
          <span>© 2026 Harsh Bhanushali. MIT licence.</span>
          <span>No ads and no tracking. Built for Learn AR with SPECS.</span>
          <button type="button" onClick={toTop}
            className="inline-flex min-h-6 items-center gap-1.5 bg-transparent p-0 text-[13.5px] text-night-muted hover:text-night-foreground">
            <ArrowUp className="size-3.5" aria-hidden="true" />Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}
