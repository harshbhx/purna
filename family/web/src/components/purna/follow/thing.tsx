// One thing that floats by: a picture of what the live table draws, as it is and as it is once touched, with its shadow under it and
// the glow behind it. Without the pictures (a screen reader's simple drawing, no internet) it's the drawn one from the flat table.
import { TableItem } from "@/components/purna/table-items";
import type { Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export const picture = (theme: Theme, lit: boolean) => `/media/table/float-${theme}${lit ? "-lit" : ""}.webp`;

export function Thing({ theme, drawn, touched, rocks }: { theme: Theme; drawn: boolean; touched: boolean; /** Goes up each time it's pressed without glowing. */ rocks: number }) {
  return (
    <>
      {!drawn && <span className="fl-shade" />}
      <span className="fl-glow" />
      <span key={rocks} className="fl-body" data-rocks={rocks > 0 || undefined}>
        {drawn
          ? <svg viewBox="-5.25 -5.85 10.5 10.5" className="size-full"><TableItem it={{ id: 0, x: 0, u: 0, kind: "whole", chip: null }} lit={touched} theme={theme} /></svg>
          : <><img src={picture(theme, false)} alt="" draggable={false} /><img src={picture(theme, true)} alt="" draggable={false} className="fl-lit" /></>}
      </span>
      <span className="fl-hold" />
    </>
  );
}
