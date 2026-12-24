// A hand the headset can't see. Cameras lose a hand under a sleeve, in poor light, or held against the body, and a weak hand
// more easily than a strong one. Somebody who presses and presses without being seen would seem to have missed every lamp.
//
// But a hand that rests in the lap is out of sight as well, and that's as it should be: people look for a long time before they
// press. So nothing happens for a while. Then they're asked, once, to lift it. If it still isn't seen, whoever calls this offers
// another way (look and hold). Meanwhile the round waits (PurnaEngine.hand).

/** No hand in sight for so long, in seconds, and they're asked to lift it. */
export const UNSEEN_S = 10;
/** Still none so long after that, and there has to be another way to press. */
export const LIFT_S = 8;
/** How often they're asked in one round. After that it's their own way of doing it, not a fault. */
export const ASKS = 2;

/** `ask`: ask them to lift their hand, now. `back`: there it is. `other`: offer another way to press. */
export type HandNews = "" | "ask" | "back" | "other";

export class HandWatch {
  private goneAt = -1;
  private askedAt = -1;
  private asks = 0;

  /** Call every frame of a round, while a hand is all they have to press with. `busy`: something else is being said or rung, so
   *  asking would have to wait. */
  update(t: number, seen: boolean, busy = false): HandNews {
    if (seen) {
      const asked = this.askedAt >= 0;
      this.goneAt = this.askedAt = -1;
      return asked ? "back" : "";
    }
    if (this.goneAt < 0) this.goneAt = t;
    if (this.askedAt >= 0) {
      if (t - this.askedAt < LIFT_S) return "";
      this.goneAt = this.askedAt = -1;
      this.asks = ASKS;
      return "other";
    }
    if (busy || this.asks >= ASKS || t - this.goneAt < UNSEEN_S) return "";
    this.askedAt = t;
    this.asks++;
    return "ask";
  }

  /** The round stood still for a while: the wait starts again. */
  again(): void {
    this.goneAt = this.askedAt = -1;
  }
}
