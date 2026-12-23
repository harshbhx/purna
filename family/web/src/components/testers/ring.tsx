// Thirty dots round a cup of tea, one for each second you wait before you help. On the page they fill to show how long you
// really waited; on paper you go round them with your pen.
import { OUT, REACH } from "./cup";
import { WAIT } from "./kit";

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
