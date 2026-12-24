// The page that comes out last, for whoever sits beside them: what to do on the left, and on the right the key, with every whole
// one in a ring and the count for each side. It never shares a page with a sheet, so nobody hands it over by mistake. Where the
// key leaves room, there are lines to write on.
import type { CSSProperties } from "react";
import { Logo } from "@/components/brand/flower";
import { SITE } from "@/lib/facts";
import { ADVICE, RINGED } from "./advice";
import { nameOf, STEPS, type SheetId } from "./deal";
import { Key, PAPERS, type Paper } from "./sheet";

export function LastPage({ sheets, paper }: { sheets: SheetId[]; paper: Paper }) {
  const { w, h } = PAPERS[paper], room = w - 28 - 88 - 13, [cols, across, lines] = sheets.length > 5 ? [3, 47.5, 0] : sheets.length > 1 ? [3, (room - 10) / 3, 4] : [1, Math.min(room, 158), 2];
  return (
    <div className="leaf" style={{ "--w": w, "--h": h, "--cols": cols, "--across": across } as CSSProperties}>
      <div className="leaf-in">
        <div className="leaf-do">
          <p className="leaf-h">For you, beside them</p>
          <ul>{ADVICE.map((a) => <li key={a.t}><b>{a.t}</b> {a.b}</li>)}</ul>
          <p className="leaf-now">A drooping face, a weak arm, sudden trouble speaking: it can be a stroke. Call your emergency number now: {paper === "a4" ? "112 in India and the EU, 999 in the UK" : "911 in the US and Canada"}.</p>
        </div>
        <div className="leaf-key">
          <p className="leaf-h">The key</p>
          <p className="leaf-ringed">{RINGED}</p>
          <ul>{sheets.map((s) => { const each = STEPS[s.step - 1].each / 2; return <li key={s.number}><Key s={s} across={across} /><p><b>{nameOf(s)}</b> {each} left, {each} right</p></li>; })}</ul>
          {lines > 0 && <div className="leaf-notes"><b>Something to tell their therapist</b>{Array.from({ length: lines }, (_, i) => <i key={i} />)}</div>}
        </div>
        <p className="leaf-foot"><Logo tone="plain" /> <span>{SITE.replace("https://", "")}/paper. A practice tool, not a medical device. First pilot in preparation.</span></p>
      </div>
    </div>
  );
}
