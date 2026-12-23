// Three plain faces for "How did that feel?". After a stroke, reading can be the hard part; a face says it too.
import { FACE_LINE, FACES } from "@/lib/faces";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export function Face({ feel, className }: { feel: Comfort; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={FACE_LINE} strokeLinecap="round" strokeLinejoin="round">
      {FACES[feel].map((l) => <path key={l.d} d={l.d} strokeWidth={l.wide} transform={l.right ? `translate(${l.right} 0)` : undefined} />)}
    </svg>
  );
}
