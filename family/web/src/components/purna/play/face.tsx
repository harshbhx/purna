// Three plain faces for "How did that feel?". After a stroke, reading can be the hard part; a face says it too.
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export function Face({ feel, className }: { feel: Comfort; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="24" r="20" />
      {feel === "fine" && <><path d="M17 18.5v2.5M31 18.5v2.5" strokeWidth="3.8" /><path d="M15 28c2 4.4 5.2 6.4 9 6.4s7-2 9-6.4" /></>}
      {feel === "tired" && <><path d="M12.8 20.5c1.8 2 5 2 6.8 0M28.4 20.5c1.8 2 5 2 6.8 0" /><path d="M19.5 32.5h9" /></>}
      {feel === "dizzy" && <><path d="M17 21a1.2 1.2 0 1 1 1.3 1.3 2.7 2.7 0 1 1 2.6-2.8M31 21a1.2 1.2 0 1 1 1.3 1.3 2.7 2.7 0 1 1 2.6-2.8" strokeWidth="2.1" transform="translate(-1.6 0)" /><path d="M14.5 33c1.6-2.6 3.2-2.6 4.8 0s3.2 2.6 4.8 0 3.2-2.6 4.8 0 3.2 2.6 4.8 0" /></>}
    </svg>
  );
}
