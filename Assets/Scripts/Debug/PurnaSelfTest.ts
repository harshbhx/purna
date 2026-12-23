// PurnaSelfTest: checks the Lens from inside it and prints PASS and FAIL lines to the Logger. Its object is switched off in the
// scene and PurnaController never refers to it. The same checks run in Node against a stand-in for Lens Studio
// (tools/test/lens.test.ts), so what's new here in Lens Studio is that the real meshes, materials and kit are used.
//
//   c1, c2 the table and a pinch   c3, c6 hints   c4 the replay   c5 the question, sending   c7 the whole loop
//   c8 every shape and word can be built   c9 look and hold   c10 Feel neglect
//
// Steps wait for something to happen (up to a limit) and not for a fixed time, because the Preview can stall after a recompile.

import { PurnaState, PurnaController } from "../PurnaController";
import { Item, THEMES, Theme } from "../Core/PurnaTypes";
import { keep, kept } from "../Keep";
import { Look, halfMesh, mesh, thingMesh } from "../Meshes";
import { words } from "../Letters";
import { SAY, THINGS } from "../Things";

interface Step { begin?: () => void; until: () => boolean; timeoutS: number; end: (ok: boolean) => void }

const NOWHERE = "https://127.0.0.1:9/api/v1/sessions";
/** What the glasses remember; the tests put it all back afterwards. */
const KEPT = ["theme", "side", "learned", "rounds", "input", "sent"];

@component
export class PurnaSelfTest extends BaseScriptComponent {
  @input controller: PurnaController;
  @input camera: SceneObject;
  @input delayS: number = 0.5;
  /** Off by default: when on, one test sends a real session to the live Purna Family site (https is required; http is blocked). */
  @input liveSend: boolean = false;
  /** Off by default: when on, the run ends with a realistic round left on screen, for screenshots. */
  @input showcase: boolean = false;
  /** With showcase: skip every check and just play the round (quick, for screenshots and video). */
  @input showcaseOnly: boolean = false;
  /** With showcase: finish the round and grow its flower; off leaves the table with the lit ones. */
  @input showcaseCard: boolean = true;

  private results: string[] = [];
  private queue: Step[] = [];
  private current: Step | null = null;
  private currentStart = 0;
  private startAt = 0;
  private running = false;
  private marks: { [k: string]: number } = {};
  private remembered: { [k: string]: string } = {};
  private probe: SceneObject;
  private realCamera: SceneObject;

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => {
      this.startAt = getTime() + this.delayS;
      this.buildQueue();
      this.running = true;
    });
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  private tick() {
    if (!this.running || getTime() < this.startAt) return;
    if (!this.current) {
      this.current = this.queue.shift() || null;
      if (!this.current) {
        this.running = false;
        const failed = this.results.filter((r) => r.indexOf("FAIL") === 0).length;
        print("[SelfTest] DONE " + (this.results.length - failed) + " pass, " + failed + " fail");
        return;
      }
      this.currentStart = getTime();
      if (this.current.begin) this.current.begin();
      return; // at least one of the controller's frames runs before the first look
    }
    const w = this.current;
    if (w.until()) {
      this.current = null;
      w.end(true);
    } else if (getTime() - this.currentStart > w.timeoutS) {
      this.current = null;
      w.end(false);
    }
  }

  private check(id: string, name: string, ok: boolean, detail: string) {
    const line = (ok ? "PASS " : "FAIL ") + id + " " + name + (ok ? "" : " :: " + detail);
    this.results.push(line);
    print("[SelfTest] " + line);
  }
  private near(a: number, b: number, tol: number): boolean { return Math.abs(a - b) <= tol; }
  private step(w: Step) { this.queue.push(w); }
  private do(what: () => void) { this.step({ begin: what, until: () => true, timeoutS: 1, end: () => {} }); }
  /** Waits until something is true, then checks it with what the state says then. */
  private expect(id: string, name: string, timeoutS: number, until: (s: PurnaState) => boolean, also: (s: PurnaState) => boolean = () => true) {
    const c = this.controller;
    this.step({
      until: () => until(c.getState()), timeoutS,
      end: (ok) => {
        const s = c.getState();
        this.check(id, name, ok && also(s), JSON.stringify({ screen: s.screen, title: s.title, line: s.line, buttons: s.buttons, passing: s.passing, theme: s.theme, petals: s.petals, lit: s.petalsLit, counts: s.counts, send: s.sendStatus }));
      },
    });
  }
  private pause(seconds: number, then: () => void) {
    let t0 = 0;
    this.step({ begin: () => (t0 = getTime()), until: () => getTime() - t0 >= seconds, timeoutS: seconds + 5, end: () => then() });
  }
  /** Buttons answer once they've come in, so a person has time to see what they're about to press. */
  private press(label: string, after = 0.8) { this.pause(after, () => { this.controller.press(label); }); }
  private whole(side?: "L" | "R"): Item[] { return this.controller.getState().items.filter((i) => i.kind === "whole" && (!side || i.side === side)); }

  private buildQueue() {
    const c = this.controller;
    // Made at once, so its first turn isn't in the frame it's born.
    this.probe = global.scene.createSceneObject("YawProbe");
    this.realCamera = c.camera;
    if (this.showcaseOnly) { this.queueShowcase(); return; }
    for (const k of KEPT) this.remembered[k] = kept(k);

    this.queueShapes();
    this.do(() => { c.start({}); });
    this.do(() => this.table());
    this.queueYaw();
    this.queueHints();
    this.queueReplay();
    this.queueSending();
    this.queueLoop();
    this.queueLook();
    this.queueNeglect();
    this.do(() => {
      for (const k of KEPT) keep(k, this.remembered[k]);
      c.lookOverride = null;
      c.lookToLight = false;
      c.camera = this.realCamera;
      c.endpoint = "";
    });
    if (this.showcase) this.queueShowcase();
    else this.do(() => c.open());
  }

  /** c8: every mesh the Lens can need, so a problem with one shows here and not in the middle of a round. */
  private queueShapes() {
    for (const theme of THEMES) this.do(() => {
      let bad = "", made = 0;
      for (const look of ["whole", "found", "brokenL", "brokenR"] as Look[]) {
        try {
          if (thingMesh(theme, look)) made++;
          if (halfMesh(theme, look, "L") && halfMesh(theme, look, "R")) made++;
        } catch (e) { bad += look + ": " + e + " "; }
      }
      this.check("c8", THINGS[theme].name + ": whole, found, and broken on each side can be built", made === 8, "built " + made + " of 8. " + bad);
    });
    this.do(() => {
      let bad = "";
      const all = SAY as unknown as { [k: string]: string };
      for (const k of Object.keys(all)) if (typeof all[k] === "string") {
        try { mesh("test " + k, () => words(all[k], "bold")); } catch (e) { bad += k + ": " + e + " "; }
      }
      this.check("c8", "every sentence can be drawn", bad === "", bad);
    });
  }

  /** c1 and c2: what's on the table, and what a pinch does. */
  private table() {
    const c = this.controller, st = c.getState(), items = st.items;
    const count = (kind: string, side: string) => items.filter((i) => i.kind === kind && i.side === side).length;
    const gaps = (chip: string) => items.filter((i) => i.chip === chip).length;
    this.check("c1", "24 things", items.length === 24, "got " + items.length);
    this.check("c1", "6 whole and 6 broken on each side", count("whole", "L") === 6 && count("whole", "R") === 6 && count("chipped", "L") === 6 && count("chipped", "R") === 6, "whole " + count("whole", "L") + "/" + count("whole", "R") + ", broken " + count("chipped", "L") + "/" + count("chipped", "R"));
    this.check("c1", "as many broken on their left as on their right", gaps("L") === gaps("R"), gaps("L") + " and " + gaps("R"));
    this.check("c1", "nothing in the 3 cm down the middle", items.every((i) => Math.abs(i.x) >= 3), "something has |x| < 3");
    this.check("c1", "the light stands on the left edge, x = -35", this.near(st.beamX, -35, 0.01), "beamX " + st.beamX);
    this.check("c1", "nothing on the shelf during a round", st.title === "" && st.line === "" && st.buttons.length === 0, JSON.stringify([st.title, st.line, st.buttons]));

    const w = this.whole("L")[0], b = items.filter((i) => i.kind === "chipped")[0];
    const k1 = c.pinchItem(w.id), k2 = c.pinchItem(b.id), k3 = c.pinchItem(w.id), lit = c.getState().litIds, ev = c.getEvents();
    this.check("c2", "a whole one, pinched, is found and shows it", k1 === "lit" && lit.indexOf(w.id) >= 0 && c.foundShows(w.id), "got " + k1);
    this.check("c2", "a broken one isn't", k2 === "chipped" && lit.indexOf(b.id) < 0 && !c.foundShows(b.id), "got " + k2);
    this.check("c2", "a second pinch on a found one changes nothing", k3 === "revisit", "got " + k3);
    this.check("c2", "each pinch is logged, with its side and time", ev.length === 3 && ev[0].kind === "lit" && ev[1].kind === "chipped" && ev[2].kind === "revisit" && ev.every((e) => (e.side === "L" || e.side === "R") && e.t >= 0), JSON.stringify(ev));
  }

  /** Turning left reads positive (docs/03-ARCHITECTURE.md section 2). */
  private queueYaw() {
    const c = this.controller;
    for (const [deg, name] of [[30, "turning left 30 degrees reads +30"], [-20, "turning right 20 degrees reads -20"], [0, "straight ahead reads 0"]] as [number, string][]) this.step({
      begin: () => this.aim(deg),
      until: () => this.near(c.getState().yawDeg, deg, 1.5), timeoutS: 3,
      end: (ok) => this.check("yaw", name, ok, "read " + c.getState().yawDeg.toFixed(1)),
    });
  }

  /** c3 and c6: hints, on both sides. */
  private queueHints() {
    const c = this.controller;
    this.do(() => { c.fastHints = true; c.start({}); });
    this.expect("c3", "the first hint: a bell from the left, and it says so in words", 6, (s) => s.hint1Count >= 1, (s) => s.hint1Count === 1 && s.bellCount === 1 && s.bellX < 0 && s.passing === SAY.bell("L"));
    this.expect("c3", "the light there swells", 3, (s) => s.beamOpacity > 0.4);
    this.expect("c3", "the second hint: the light sweeps", 6, (s) => s.hint2Count >= 1);
    this.do(() => {
      this.whole("L").forEach((i) => c.pinchItem(i.id));
      const s = c.getState();
      this.marks.h1 = s.hint1Count;
      this.marks.h2 = s.hint2Count;
    });
    this.pause(3.5, () => {
      const s = c.getState(), dark = (side: "L" | "R") => this.whole(side).filter((i) => s.litIds.indexOf(i.id) < 0).length;
      this.check("c3", "no hint once everything on the left is found, though the right isn't", dark("L") === 0 && dark("R") > 0 && s.hint1Count === this.marks.h1 && s.hint2Count === this.marks.h2, "left " + dark("L") + ", right " + dark("R") + ", hints " + s.hint1Count + "/" + s.hint2Count);
      c.start({ side: "R" });
      const r = c.getState();
      this.check("c6", "the right side: the light stands at x = +35", this.near(r.beamX, 35, 0.01) && r.cueSide === "R", "beamX " + r.beamX + ", side " + r.cueSide);
    });
    this.expect("c6", "and the bell rings from there", 6, (s) => s.hint1Count >= 1, (s) => s.bellCount === 1 && s.bellX > 0 && s.passing === SAY.bell("R"));
  }

  /** c4: the search, drawn back on the table. */
  private queueReplay() {
    const c = this.controller;
    let order: number[] = [], t0 = 0, early = false, last = 0, lastT = 0, falls = false, rate = 0;
    this.do(() => {
      c.fastHints = false;
      c.start({});
      const l = this.whole("L"), r = this.whole("R");
      order = [l[0].id, r[0].id, l[1].id];
      order.forEach((id) => c.pinchItem(id));
      c.pinchItem(c.getState().items.filter((i) => i.kind === "chipped")[0].id);
      c.finishTask();
      t0 = getTime();
    });
    this.expect("c4", "finishing starts the replay", 4, (s) => s.phase === "replay" && s.replayPlaying);
    this.step({
      until: () => {
        const s = c.getState(), now = getTime();
        if (s.segmentsDrawn > Math.floor((now - t0) / 0.4) + 1) early = true;
        if (lastT > 0) {
          rate = Math.max(rate, Math.abs(s.attentionOpacity - last) / Math.max(0.0001, now - lastT));
          if (s.attentionOpacity + 0.0001 < last && !s.replayDone) falls = true;
        }
        last = s.attentionOpacity;
        lastT = now;
        return s.replayDone;
      },
      timeoutS: 15,
      end: (ok) => {
        const s = c.getState(), dark = this.whole().filter((i) => s.litIds.indexOf(i.id) < 0).map((i) => i.id).sort((a, b) => a - b), missed = s.missedIds.slice().sort((a, b) => a - b), t = s.attentionTargets;
        this.check("c4", "the replay finishes", ok, "drawn " + s.segmentsDrawn + "/" + s.totalSegments);
        this.check("c4", "the line joins what was found, in the order it was found", s.threadIds.join() === order.join(), s.threadIds.join() + " and " + order.join());
        this.check("c4", "one piece for each step, all drawn, never ahead of 0.4 s each", s.totalSegments === 2 && s.segmentsDrawn === 2 && !early, "drawn " + s.segmentsDrawn + "/" + s.totalSegments + ", early " + early);
        this.check("c4", "every whole one nobody found glows, and nothing else", missed.join() === dark.join(), "glowing " + missed.length + ", not found " + dark.length);
        this.check("c4", "light shows where they looked, on all 14 strips of the table", s.attentionStrips === 14 && t.every((v) => v >= 0.0499 && v <= 0.5001), JSON.stringify(t));
        this.check("c4", "it comes in slowly and never flickers", s.attentionOpacity > 0.04 && !falls && rate <= 1, "at " + s.attentionOpacity.toFixed(2) + ", fell " + falls + ", fastest " + rate.toFixed(2) + " a second");
      },
    });
  }

  /** c5: how it felt, the record, and sending. */
  private queueSending() {
    const c = this.controller;
    this.expect("c5", "then: How did that feel? with Good, Tired and Dizzy", 6, (s) => s.screen === "feel", (s) => s.replayDone && s.title === SAY.feel && s.buttons.join() === [SAY.good, SAY.tired, SAY.dizzy].join());
    this.press(SAY.dizzy);
    this.expect("c5", "Dizzy: rest first, and nothing to press", 5, (s) => s.screen === "rest", (s) => s.title.replace("\n", " ") === SAY.rest && s.buttons.length === 0 && s.petals === 0);
    this.do(() => {
      const s = c.getState(), j = s.session;
      this.check("c5", "the record is whole, says dizzy, and is in the Logger", !!j && j.schema === "purna.session.v1" && j.comfort === "dizzy" && s.logged && JSON.stringify(j).length < 65536, j ? j.schema + " " + j.comfort : "none");
      c.endpoint = NOWHERE;
      c.start({ share: true });
      this.whole().slice(0, 3).forEach((i) => c.pinchItem(i.id));
      c.finishTask();
    });
    this.expect("c5", "the question again", 15, (s) => s.screen === "feel");
    this.press(SAY.good);
    this.expect("c5", "Good: the flower grows, a petal for each whole one", 12, (s) => s.flowerOpen && s.buttons.length > 0, (s) => s.petals === 12 && s.petalsLit === 3 && s.counts.length === 2);
    this.press(SAY.done, 1.6);
    this.expect("c5", "Done offers to send it", 5, (s) => s.screen === "bye", (s) => s.buttons.indexOf(SAY.send) >= 0);
    this.press(SAY.send);
    this.expect("c5", "with no network it says so, and the round is still in the Logger", 14, (s) => s.sendStatus === "failed" && s.line.replace("\n", " ") === SAY.failed);
    if (!this.liveSend) print("[SelfTest] SKIP c5 a real send (turn on liveSend to post one session to the live site)");
    else {
      this.pause(0.8, () => { c.endpoint = ""; c.press(SAY.send); });
      this.expect("c5", "a real send: the family's code shows", 14, (s) => s.sendStatus === "pair" || s.sendStatus === "sent" || s.sendStatus === "failed", (s) => s.sendStatus !== "failed" && (s.sendStatus === "sent" || s.title === s.pairCode));
    }
    this.do(() => {
      c.endpoint = NOWHERE;
      c.start({ share: false });
      this.whole().slice(0, 2).forEach((i) => c.pinchItem(i.id));
      c.finishTask();
    });
  }

  /** c7: the whole loop, the way a person goes through it the first time. */
  private queueLoop() {
    const c = this.controller, thing: Theme = "cups";
    let frames = 0, from = 0;
    this.do(() => {
      for (const k of KEPT) keep(k, "");
      c.camera = this.realCamera;
      c.open();
    });
    this.expect("c7", "it opens with its name and what it's for", 3, (s) => s.screen === "place", (s) => s.title === SAY.purna && s.line === SAY.tagline);
    this.expect("c7", "then asks where the table is", 6, (s) => s.title === SAY.place, (s) => s.line === SAY.placeHow);
    this.pause(0.5, () => c.fixPlace(false));
    this.expect("c7", "a pinch places it, and asks what's on it", 4, (s) => s.screen === "choose", (s) => s.theme === "lamps" && s.buttons.indexOf(SAY.start) >= 0 && s.buttons.indexOf(SAY.side("L")) >= 0);
    this.pause(0.8, () => c.chooseThing(thing));
    this.expect("c7", "another thing can be chosen, and is remembered", 3, (s) => s.theme === thing, () => kept("theme") === thing);
    this.press(SAY.side("L"), 0.6);
    this.expect("c7", "the side can be changed", 3, (s) => s.buttons.indexOf(SAY.side("R")) >= 0, () => kept("side") === "R");
    this.press(SAY.side("R"));
    this.expect("c7", "and changed back", 3, (s) => s.buttons.indexOf(SAY.side("L")) >= 0);
    this.do(() => c.pressCorner());
    this.expect("c7", "the table can be moved", 4, (s) => s.screen === "place");
    this.pause(0.5, () => c.fixPlace(false));
    this.expect("c7", "and what was chosen is still chosen", 4, (s) => s.screen === "choose", (s) => s.theme === thing);
    this.press(SAY.start);
    this.expect("c7", "the first time, it shows the rule", 4, (s) => s.screen === "learn", (s) => s.buttons.join() === SAY.gotIt);
    this.press(SAY.gotIt, 2.4); // the words come first, and the button last
    this.expect("c7", "then an easy round, with what was chosen", 4, (s) => s.screen === "round", (s) => s.items.length === 16 && s.theme === thing && s.cueSide === "L" && s.buttons.length === 0);
    this.step({
      begin: () => { frames = 0; from = getTime(); }, until: () => { frames++; return getTime() - from >= 3; }, timeoutS: 8,
      end: () => print("[SelfTest] INFO " + Math.round(frames / Math.max(0.001, getTime() - from)) + " frames a second in a round of 16"),
    });
    this.do(() => c.pressCorner());
    this.expect("c7", "Finish asks first: everything waits", 3, (s) => s.screen === "paused", (s) => s.title === SAY.paused && s.buttons.indexOf(SAY.on) >= 0 && s.buttons.indexOf(SAY.finish) >= 0);
    this.press(SAY.on);
    this.expect("c7", "Carry on goes back to it", 3, (s) => s.screen === "round");
    this.do(() => {
      this.whole("R").forEach((i) => c.pinchItem(i.id));
      this.whole("L").slice(0, 1).forEach((i) => c.pinchItem(i.id));
      c.finishTask();
    });
    this.expect("c7", "then where they looked, and how it felt", 15, (s) => s.screen === "feel");
    this.press(SAY.good);
    this.expect("c7", "the flower: one petal for each cup, the found ones lit, each side counted", 14, (s) => s.flowerOpen, (s) => s.screen === "flower" && s.petals === 8 && s.petalsLit === 5 && s.counts.join() === [SAY.of(1, 4), SAY.of(4, 4)].join());
    this.expect("c7", "one sentence, and two buttons", 4, (s) => s.buttons.length === 2, (s) => s.title.indexOf("5 cups") >= 0 && s.buttons.indexOf(SAY.again) >= 0 && s.buttons.indexOf(SAY.done) >= 0);
    this.press(SAY.again, 2);
    this.expect("c7", "Another round goes back to choosing, with the same thing", 4, (s) => s.screen === "choose", (s) => s.theme === thing);
    this.press(SAY.start);
    this.expect("c7", "and the rule isn't shown twice", 4, (s) => s.screen === "round");
  }

  /** c9: nothing needs a hand. */
  private queueLook() {
    const c = this.controller;
    const at = (p: vec3 | null) => { if (p) c.lookOverride = p.sub(c.camera.getTransform().getWorldPosition()).normalize(); };
    this.do(() => { c.lookToLight = true; c.lookOverride = new vec3(0, -0.45, -0.9).normalize(); c.open(); });
    this.expect("c9", "looking at the table and holding still places it", 14, (s) => s.screen === "choose");
    this.pause(0.8, () => at(c.buttonWorld(SAY.start)));
    this.expect("c9", "looking at Start for two seconds presses it", 6, (s) => s.screen === "round");
    this.pause(0.6, () => at(c.thingWorldPosition(this.whole("R")[0].id)));
    this.expect("c9", "looking at a whole one finds it", 6, (s) => s.litIds.length === 1);
    this.do(() => { c.lookToLight = false; c.lookOverride = null; });
  }

  /** Aim the head by turning the probe (the preview drives the real camera) and pointing the controller at it. */
  private aim(deg: number) {
    this.probe.getTransform().setWorldRotation(quat.fromEulerVec(new vec3(0, (deg * Math.PI) / 180, 0)));
    this.controller.camera = this.probe;
  }

  /** c10: Feel neglect, what somebody who misses a side sees. */
  private queueNeglect() {
    const c = this.controller, SEEN = (s: PurnaState, i: Item) => s.seenById[i.id];
    const farLeft = (s: PurnaState) => s.items.filter((i) => i.x <= -14), farRight = (s: PurnaState) => s.items.filter((i) => i.x >= 14), midRight = (s: PurnaState) => s.items.filter((i) => i.x >= 3);
    const settled = (s: PurnaState, want: number) => s.neglect === want && Object.keys(s.seenById).length === 24;
    this.do(() => { c.start({}); c.setNeglect(2); this.aim(0); });
    this.expect("c10", "strong, looking ahead: what's on the left is gone, what's right of the look is all there", 5, (s) => settled(s, 2) && farLeft(s).every((i) => SEEN(s, i) < 0.05), (s) => farLeft(s).length > 3 && midRight(s).every((i) => SEEN(s, i) > 0.99) && !s.halfHidden);
    this.expect("c10", "and so is the light on the left edge", 3, (s) => s.beamSeen < 0.05);
    this.do(() => c.setNeglect(3));
    this.expect("c10", "level 3: the left half of each thing goes too", 5, (s) => settled(s, 3) && s.halfHidden);
    this.do(() => { c.setNeglect(2); this.aim(45); });
    this.expect("c10", "turning the head left brings it all back", 5, (s) => farLeft(s).every((i) => SEEN(s, i) > 0.99) && s.beamSeen > 0.99);
    this.do(() => { this.aim(0); c.setNeglect(1); });
    this.expect("c10", "mild: the left fades, and never quite goes", 5, (s) => settled(s, 1) && !s.halfHidden && farLeft(s).every((i) => SEEN(s, i) >= 0.15 && SEEN(s, i) < 0.95));
    this.do(() => c.setNeglect(0));
    this.expect("c10", "off: everything is back", 5, (s) => settled(s, 0) && s.items.every((i) => SEEN(s, i) > 0.999), (s) => s.beamSeen > 0.999 && !s.halfHidden);
    this.do(() => { c.start({}); c.setNeglect(2); c.setFamilyView(true); this.aim(0); });
    this.expect("c10", "the family's view: what's missed is a faint ghost, the rest is as it was", 5, (s) => settled(s, 2) && s.familyView && farLeft(s).every((i) => SEEN(s, i) >= 0.2 && SEEN(s, i) <= 0.26), (s) => midRight(s).every((i) => SEEN(s, i) > 0.99));
    this.do(() => { c.setFamilyView(false); c.start({ side: "R" }); c.setNeglect(2); this.aim(0); });
    this.expect("c10", "the right side mirrors it", 5, (s) => settled(s, 2) && s.cueSide === "R" && farRight(s).every((i) => SEEN(s, i) < 0.05), (s) => farRight(s).length > 3 && s.items.filter((i) => i.x <= -3).every((i) => SEEN(s, i) > 0.99));
    this.do(() => c.setNeglect(0));
  }

  /** A believable round, left on screen: its flower, or the table with the lit ones. */
  private queueShowcase() {
    const c = this.controller;
    this.do(() => {
      c.camera = this.realCamera;
      c.setNeglect(0);
      c.start({ side: "L" });
      this.whole("R").forEach((i) => c.pinchItem(i.id));
      c.pinchItem(c.getState().items.filter((i) => i.kind === "chipped" && i.side === "R")[0].id);
      this.whole("L").slice(0, 4).forEach((i) => c.pinchItem(i.id));
      if (this.showcaseCard) c.finishTask();
    });
    if (!this.showcaseCard) { this.do(() => print("[SelfTest] showcase: the table is on screen")); return; }
    this.step({ until: () => c.getState().screen === "feel", timeoutS: 20, end: () => {} });
    this.press(SAY.good);
    this.step({ until: () => c.getState().flowerOpen, timeoutS: 12, end: () => print("[SelfTest] showcase: the flower is on screen") });
  }
}
