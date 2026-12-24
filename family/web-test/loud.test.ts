// The bell at its loudest: nothing over what a speaker can give, and the quiet part left alone (lib/use-sounds.ts).
import { describe, expect, it } from "vitest";
import { rounded } from "@/lib/use-sounds";

describe("the loudest bell", () => {
  it("never goes over the top, and gets louder all the way up to it", () => {
    let last = -1;
    for (let y = -3; y <= 3; y += 0.01) {
      const v = rounded(y);
      expect(Math.abs(v)).toBeLessThan(1);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
  });
  it("leaves what isn't loud as it is", () => {
    for (const y of [-0.6, -0.3, 0, 0.1, 0.59]) expect(rounded(y)).toBe(y);
  });
});
