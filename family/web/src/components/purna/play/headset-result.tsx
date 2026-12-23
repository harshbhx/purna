// What a test of the headset itself came to: one line that says whether a round can be played on it, one for each part, and
// the whole report to pass on. It's for whoever unpacked the headset, so every "no" says what to try.
import { Check, Copy, Info, Mail, Minus, Play as PlayIcon, RotateCcw, Send, X } from "lucide-react";
import { useState } from "react";
import { useCopy } from "@/components/family/send-link";
import { Button } from "@/components/ui/button";
import { CONTACT } from "@/lib/facts";
import { cn } from "@/lib/utils";
import { judge, ready, reportText, type HeadsetReport, type Verdict } from "@/lib/xr-report";
import type { XrTestText } from "@/lib/xr-test-text";

const MARK: Record<Verdict, { icon: typeof Check; look: string }> = {
  yes: { icon: Check, look: "bg-[#8fd6a4] text-[#0d2a17]" }, no: { icon: X, look: "bg-[#ffb4a6] text-[#4a0f05]" },
  so: { icon: Info, look: "bg-marigold text-[#2a1140]" }, skip: { icon: Minus, look: "bg-white/14 text-white" },
};

const PLAIN = "inline-flex cursor-pointer items-center gap-2 rounded-sm border-0 bg-transparent p-0 text-link underline underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function HeadsetResult({ report, t, onPlay, onAgain }: { report: HeadsetReport; t: XrTestText; onPlay: () => void; onAgain: () => void }) {
  const lines = judge(report), text = reportText(report), can = ready(lines), known = lines.some((l) => l.is === "so" || l.is === "no"), [copied, copy] = useCopy();
  const [sent, setSent] = useState<"no" | "going" | "yes" | "failed">("no");
  async function send() {
    setSent("going");
    try { const r = await fetch("/api/v1/headsets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(report) }); setSent(r.ok ? "yes" : "failed"); } catch { setSent("failed"); }
  }
  const mail = `mailto:${CONTACT}?subject=${encodeURIComponent("Purna headset test")}&body=${encodeURIComponent(text)}`;
  return (
    <div id="xr-report" className="grid items-start gap-x-20 gap-y-12 lg:grid-cols-[1fr_1.15fr]">
      <div className="lg:sticky lg:top-28">
        <h1 id="report-h" tabIndex={-1} className="display m-0 max-w-[14ch] text-[clamp(38px,5vw,68px)] leading-[1.03] text-balance outline-none">{!can ? t.notH : known ? t.soH : t.readyH}</h1>
        <div className="mt-8 flex flex-wrap gap-3">
          {can ? <Button id="report-play" size="xl" variant="flame" onClick={onPlay}><PlayIcon />{t.play}</Button> : <Button id="report-again" size="xl" variant="flame" onClick={onAgain}><RotateCcw />{t.again}</Button>}
          <Button id="report-send" size="xl" variant="night" disabled={sent === "going" || sent === "yes"} onClick={() => void send()}>{sent === "yes" ? <Check /> : <Send />}{sent === "yes" ? t.sent : t.send}</Button>
        </div>
        <p id="report-unsent" role="status" className="m-0 mt-4 text-[17px] empty:hidden">{sent === "failed" ? t.unsent : ""}</p>
        <p className="m-0 mt-5 flex flex-wrap gap-x-6 gap-y-3 text-[17px]">
          <button id="report-copy" type="button" className={PLAIN} onClick={() => void copy(text)}><Copy className="size-[18px]" aria-hidden="true" />{copied ? t.copied : t.copy}</button>
          <a id="report-mail" href={mail} className="inline-flex items-center gap-2"><Mail className="size-[18px]" aria-hidden="true" />{t.mail}</a>
          {can && <button id="report-again" type="button" className={PLAIN} onClick={onAgain}><RotateCcw className="size-[18px]" aria-hidden="true" />{t.again}</button>}
        </p>
        <p className="m-0 mt-6 max-w-[44ch] text-[16px] leading-normal text-night-muted">{t.foot}</p>
      </div>
      <div>
        <ul className="m-0 flex list-none flex-col gap-5 p-0">
          {[...lines.filter((l) => l.is !== "skip").map((l) => ({ ...l, says: t.lines[l.id][l.is] })), ...(lines.some((l) => l.is === "skip") ? [{ id: "skip", is: "skip" as const, says: t.skip }] : [])].map(({ id, is, says }) => {
            const { icon: Icon, look } = MARK[is];
            return (
              <li key={id} data-line={id} data-is={is} className="grid grid-cols-[36px_1fr] items-start gap-x-4">
                <span className={cn("grid size-9 place-items-center rounded-full", look)} aria-hidden="true"><Icon className="size-5" strokeWidth={2.75} /></span>
                <p className={cn("m-0 pt-0.5 text-[clamp(18px,1.6vw,21px)] leading-snug text-pretty", is === "skip" && "text-night-muted")}>{says}</p>
              </li>
            );
          })}
        </ul>
        <details className="group mt-10">
          <summary className="cursor-pointer text-[17px] text-link underline underline-offset-4">{t.details}</summary>
          <pre lang="en" id="report-text" className="mt-4 overflow-x-auto rounded-3xl bg-white/7 p-6 font-mono text-[14px] leading-relaxed whitespace-pre-wrap">{text}</pre>
        </details>
      </div>
    </div>
  );
}
