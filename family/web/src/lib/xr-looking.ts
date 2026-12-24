// Look and hold, for someone who can't pinch or whose hands the headset doesn't see: when it comes by itself, and when it goes.
//
// It's the way in for whoever has no other. But a look also rests on things people are only looking at, so it mustn't go on
// pressing once a hand does: a broken lamp they were making sure of would be put down as touched.
import type { Screen } from "./xr-flow";

/** Why it's on, or nothing. `chosen`: in the settings. `only`: there's nothing else to press with, as for a phone in a
 *  cardboard viewer. `unseen`: the headset saw no hand, and `seen` once it does. `slow`: nobody had pressed for a while. */
export type Why = "" | "chosen" | "only" | "unseen" | "seen" | "slow";

/** After how long it comes (seconds): where there's no hand and no controller at all, and to anyone who hasn't pressed. In a
 *  round it only comes back to someone it has helped before, and later, because people search a long time without pressing. */
export const ALONE_S = 4, OFFER_S = 10, ROUND_S = 20;
/** In a round it also comes to a hand that keeps pressing on nothing: so many times, within so long (seconds). */
export const EMPTY_N = 4, EMPTY_S = 20;

/** How things stand just now. */
export interface Moment {
  screen: Screen; /** When this screen came up (seconds). */ since: number;
  /** Their own table, which has to be found first; and whether there are buttons in view. */ own: boolean; buttons: boolean;
  /** What the headset has: a hand or a controller in sight, eyes that say where they look only at a pinch, or just the head. */
  any: boolean; eyes: boolean; head: boolean;
}

export class Looking {
  why: Why;
  private helped = false; private pressedAt = -1; private cameAt = -1; private empty: number[] = [];
  constructor(chosen: boolean) { this.why = chosen ? "chosen" : ""; }

  get on(): boolean { return this.why !== ""; }
  /** Whether the words should say to look, and not to pinch. */
  get told(): boolean { return this.on && this.why !== "seen"; }

  /** A look has pressed something, or found the table. */
  used() { this.helped = true; }
  /** Something else has: a hand, a trigger, a tap. True when looking stops with that. If it was a slip of a hand that can't,
   *  it comes back (due). */
  touched(t: number): boolean {
    this.pressedAt = t;
    this.empty = [];
    if (!this.on || this.why === "chosen" || this.why === "only") return false;
    this.why = "";
    return true;
  }

  /** In a round: the headset can't see the hand they were asked to lift (Core/Unseen.ts), so looking takes its place. */
  unseen(t: number) { if (!this.on) { this.why = "unseen"; this.cameAt = t; } }
  /** In a round: a hand has pressed, and there was nothing under it. True when looking comes to help with that. */
  missed(t: number): boolean {
    this.empty = [...this.empty.filter((x) => t - x < EMPTY_S), t];
    if (this.on || this.empty.length < EMPTY_N) return false;
    this.empty = [];
    this.why = "slow";
    this.cameAt = t;
    return true;
  }

  /** Asked every frame. True when it has just come, or what it's there for has changed. */
  due(t: number, { screen, since, own, buttons, any, eyes, head }: Moment): boolean {
    const was = this.why;
    if (was === "chosen" || was === "only" || was === "slow") return false;
    const waited = t - Math.max(since, this.pressedAt, this.cameAt), alone = !any && !eyes;
    const first = this.pressedAt < 0 && (screen === "place" || (!own && (screen === "choose" || screen === "learn" || screen === "see")));
    // In the lesson too, to anyone the whole one stays dark for: it's there to find that out before a round.
    const back = screen === "learn" ? this.pressedAt < since && waited > (this.helped ? OFFER_S : ROUND_S) : this.helped && (screen === "round" ? this.pressedAt < since && waited > ROUND_S : buttons && waited > OFFER_S);
    if (was === "unseen" && !alone) this.why = "seen";
    else if (first && head && !any) this.why = "only";
    else if (first && !was && alone && waited > ALONE_S) this.why = "unseen";
    else if (back || (first && was !== "unseen" && waited > OFFER_S)) this.why = "slow";
    if (this.why === was) return false;
    this.cameAt = t;
    return true;
  }
}
