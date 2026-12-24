// Something that's open closes when somebody presses, or moves on to, anything outside it.
import type { RefObject } from "react";

/** Runs this when that happens. Gives back a way to stop watching. */
export function whenLeft(box: RefObject<HTMLElement>, run: () => void): () => void {
  const pressed = (e: Event) => { if (!box.current?.contains(e.target as Node)) run(); };
  // Safari doesn't put the focus on a link that's pressed, but on whatever holds it that can have it: here, the whole page.
  // That isn't leaving, and closing on it would take the link away before the press has landed.
  const moved = (e: Event) => { const to = e.target as Node; if (!box.current?.contains(to) && !to.contains(box.current)) run(); };
  document.addEventListener("pointerdown", pressed);
  document.addEventListener("focusin", moved);
  return () => { document.removeEventListener("pointerdown", pressed); document.removeEventListener("focusin", moved); };
}
