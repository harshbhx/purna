// Three plain faces for "How did that feel?", as lines in a box 48 wide: on the page they're SVG (play/face.tsx), and in a
// headset they're drawn on the sheet of words (xr/sheet.ts).
import type { Comfort } from "../../../../Assets/Scripts/Core/PurnaTypes";

export interface Line { d: string; /** How thick, when it isn't the usual 2.6. */ wide?: number; /** Moved to the right by this much. */ right?: number }
export const FACE_LINE = 2.6;
const ROUND: Line = { d: "M4 24a20 20 0 1 0 40 0a20 20 0 1 0-40 0" };
export const FACES: Record<Comfort, Line[]> = {
  fine: [ROUND, { d: "M17 18.5v2.5M31 18.5v2.5", wide: 3.8 }, { d: "M15 28c2 4.4 5.2 6.4 9 6.4s7-2 9-6.4" }],
  tired: [ROUND, { d: "M12.8 20.5c1.8 2 5 2 6.8 0M28.4 20.5c1.8 2 5 2 6.8 0" }, { d: "M19.5 32.5h9" }],
  dizzy: [
    ROUND, { d: "M17 21a1.2 1.2 0 1 1 1.3 1.3 2.7 2.7 0 1 1 2.6-2.8M31 21a1.2 1.2 0 1 1 1.3 1.3 2.7 2.7 0 1 1 2.6-2.8", wide: 2.1, right: -1.6 },
    { d: "M14.5 33c1.6-2.6 3.2-2.6 4.8 0s3.2 2.6 4.8 0 3.2-2.6 4.8 0 3.2 2.6 4.8 0" },
  ],
};
