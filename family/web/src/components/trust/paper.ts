// On paper nothing can be opened, so whatever folds on /trust opens before it's printed, and goes back to how it was after.
import { useEffect } from "react";

export function useOpenOnPaper(): void {
  useEffect(() => {
    let were: [HTMLDetailsElement, boolean][] = [];
    const before = () => { were = [...document.querySelectorAll<HTMLDetailsElement>("main details")].map((d) => [d, d.open]); were.forEach(([d]) => { d.open = true; }); };
    const after = () => { were.forEach(([d, open]) => { d.open = open; }); were = []; };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);
}
