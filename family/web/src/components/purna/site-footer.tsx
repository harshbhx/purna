import { Logo } from "./logo";

const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  { title: "Purna", links: [{ label: "How it works", href: "/#how" }, { label: "Reading a session", href: "/#read" }, { label: "For families", href: "/#families" }, { label: "For therapists", href: "/#therapists" }, { label: "On your glasses", href: "/#get" }, { label: "I have a code", href: "/#code" }] },
  { title: "Docs", links: [{ label: "Safety", href: "/docs#safety" }, { label: "Setting up the glasses", href: "/docs#setup" }, { label: "Guide for carers", href: "/docs#carers" }, { label: "Guide for therapists", href: "/docs#therapists" }, { label: "For clinicians", href: "/docs#clinicians" }, { label: "Results so far", href: "/docs#results" }, { label: "Glossary", href: "/docs#glossary" }, { label: "Privacy", href: "/docs#privacy" }, { label: "Terms", href: "/docs#terms" }, { label: "Accessibility", href: "/docs#accessibility" }] },
  { title: "Project", links: [{ label: "Research behind it", href: "/docs#research" }, { label: "Source on GitHub", href: "https://github.com/harshbhx/purna" }, { label: "Design brief", href: "https://github.com/harshbhx/purna/blob/main/devpost/design-brief.md" }, { label: "Security", href: "https://github.com/harshbhx/purna/blob/main/SECURITY.md" }] },
  { title: "Built with", links: [{ label: "Snap SPECS and Lens Studio", href: "https://developers.specs.com/" }, { label: "Cloudflare Workers and D1", href: "https://developers.cloudflare.com/workers/" }, { label: "shadcn/ui, React Bits and Paper Shaders", href: "https://github.com/harshbhx/purna/blob/main/family/THIRD_PARTY.md" }] },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-surface">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-flame/70 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-[-10%] h-80 w-[60%] rounded-full bg-[radial-gradient(closest-side,var(--glow-soft),transparent)] blur-2xl" />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-12 sm:grid-cols-2 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="flex flex-col gap-5">
          <Logo />
          <p className="m-0 max-w-xs text-[15.5px] leading-relaxed text-muted-foreground">Practice for people who miss the left side after a stroke, at their own dining table.</p>
          <p className="m-0 max-w-xs text-[13.5px] leading-relaxed text-muted-foreground">Purna is a practice tool, not a medical device. It doesn’t diagnose or treat. Talk to your therapist, and read the <a href="/docs#safety">safety guide</a> before using it.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2 className="m-0 text-[14px] font-semibold text-foreground">{c.title}</h2>
            <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 p-0">
              {c.links.map((l) => (
                <li key={l.label}><a href={l.href} className="text-[15px] text-muted-foreground no-underline transition-colors hover:text-foreground">{l.label}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p aria-hidden="true" className="display pointer-events-none relative m-0 -mb-[0.22em] overflow-hidden px-5 text-center text-[clamp(88px,19vw,260px)] leading-none font-medium tracking-[-0.05em] bg-[linear-gradient(180deg,color-mix(in_oklch,var(--foreground)_16%,transparent),transparent_88%)] bg-clip-text text-transparent select-none">
        Purna <span lang="hi" className="font-deva tracking-normal">पूर्ण</span>
      </p>
      <div className="relative border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[13.5px] text-muted-foreground">
          <span>© 2026 Harsh Bhanushali. MIT licence.</span>
          <span>No ads and no tracking. Built for Learn AR with SPECS.</span>
        </div>
      </div>
    </footer>
  );
}
