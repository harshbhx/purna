// One of the four tables of Purna's own check, on a tablet, as it stands before anyone has touched it. It's drawn from the
// same list the check is played from (Core/Check.ts), so what a committee sees here is what a person would be asked to do.
import { TableItem } from "@/components/purna/table-items";
import { checkItems } from "../../../../../Assets/Scripts/Core/Check";
import { N } from "./plan";

/** How big a lamp is drawn: the drawing is made for lamps of 6 cm. */
const DRAWN_CM = 6;

export const CheckTable = ({ className }: { className?: string }) => (
  <svg viewBox="-40 -28 80 56" role="img" aria-label={`A tablet with one of the check’s tables on it, seen from above: ${N.lamps} whole clay lamps standing among ${N.lamps} with a piece missing, as many on the left as on the right.`} className={className}>
    <rect x="-39.6" y="-27.6" width="79.2" height="55.2" rx="4.6" fill="#170a26" stroke="#c8a9f0" strokeWidth=".7" />
    <rect x="-35.4" y="-23.4" width="70.8" height="46.8" rx="1.8" fill="#3b1f58" />
    {checkItems("A", "L").map((it) => <TableItem key={it.id} it={{ ...it, scale: it.sizeCm / DRAWN_CM }} lit={false} />)}
  </svg>
);
