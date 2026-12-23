// Thirty dots round a cup of tea, one for each second you wait before you help. On the page they fill to show how long you
// really waited; on paper you go round them with your pen.
import { WAIT } from "./kit";

/** The cup in media/kit/mug: its middle and its radius in the picture's own pixels, so the dots stand round the cup and not
 *  round the cup and its handle. */
export const CUP = { w: 1092, h: 784, x: 281.5, y: 281.5, r: 228.5 };
/** Half the side of the square everything is drawn in, and how far out the dots stand. In cups: the cup's radius is 1. */
export const REACH = 2.36, OUT = 2;

/** Where the picture of the cup goes in that square, in percent. */
export const cupPlace = { left: `${((REACH - CUP.x / CUP.r) / (2 * REACH)) * 100}%`, top: `${((REACH - CUP.y / CUP.r) / (2 * REACH)) * 100}%`, width: `${(CUP.w / CUP.r / (2 * REACH)) * 100}%` };

/** `lit`: how many are filled, clockwise from the top. */
export function Ring({ lit = 0, className }: { lit?: number; className?: string }) {
  return (
    <svg viewBox={`${-REACH} ${-REACH} ${2 * REACH} ${2 * REACH}`} aria-hidden="true" className={className}>
      {Array.from({ length: WAIT }, (_, i) => {
        const a = ((i + 1) / WAIT) * 2 * Math.PI;
        return <circle key={i} cx={(Math.sin(a) * OUT).toFixed(3)} cy={(-Math.cos(a) * OUT).toFixed(3)} r=".09" data-lit={i < lit || undefined} style={{ transitionDelay: `${i * 22}ms` }} className="tr-dot" />;
      })}
    </svg>
  );
}
