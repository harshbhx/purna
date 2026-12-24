import { useEffect, useState } from "react";
import { TWICE_MS } from "@/lib/twice";

/** False in the first moment after something has come up on the screen. The finger that brought it is still there, and a hand that shakes
 *  presses twice: what it hits now, nobody meant (lib/twice). */
export function useSteady(): boolean {
  const [steady, setSteady] = useState(false);
  useEffect(() => { const late = window.setTimeout(() => setSteady(true), TWICE_MS); return () => clearTimeout(late); }, []);
  return steady;
}
