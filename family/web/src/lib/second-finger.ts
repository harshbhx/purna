// Somebody rests a hand on the glass and presses with another finger. Browsers make a click out of the first finger alone, so for
// the second one the button acts when it's lifted. It goes beside `onClick`, which takes every other press.
import type { PointerEvent } from "react";

export const secondFinger = (act: () => void) => ({ onPointerUp: (e: PointerEvent) => { if (e.pointerType === "touch" && !e.isPrimary) act(); } });
