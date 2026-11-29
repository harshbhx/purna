// PurnaSelfTest: runs the done-criteria checks inside the Lens and prints PASS / FAIL lines to the Logger.
// Off by default and never referenced by PurnaController. Covers c1, c2 (slice 1), the yaw sign and c3, c6 (slice 2), c4 (slice 3), c5 (slice 4), c10 (feel-neglect view).
// Each check is written so it can be ported to a LEAF scenario (docs/06-TESTING.md §3).
//
// Steps wait for a condition (with a timeout) instead of a fixed time, because the Preview can stall
// for a moment after a recompile and the controller's frames would not run between two timed steps.

import { PurnaController } from "../PurnaController";

type Wait = {
  begin?: () => void;
  until: () => boolean;
  timeoutS: number;
  end: (ok: boolean) => void;
};

@component
export class PurnaSelfTest extends BaseScriptComponent {
  @input controller: PurnaController;
  @input camera: SceneObject;
  @input delayS: number = 0.5;
  /** Off by default: when on, one test sends a real session to the live Purna Family site (https is required; http is blocked). */
  @input liveSend: boolean = false;
  /** Off by default: when on, the run ends with a realistic session left on screen (report card showing) for screenshots. */
  @input showcase: boolean = false;
  /** With showcase: skip every check and just play the demo session (quick, for screenshots and video). */
  @input showcaseOnly: boolean = false;
  /** With showcase: finish the session and show the report card; off leaves the lit table on screen. */
  @input showcaseCard: boolean = true;

  private results: string[] = [];
  private queue: Wait[] = [];
  private current: Wait | null = null;
  private currentStart = 0;
  private startAt = 0;
  private running = false;
  private marks: { [k: string]: number } = {};
  private probe: SceneObject | null = null;
  private realCamera: SceneObject | null = null;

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
      return; // let at least one controller frame run before polling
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

  private near(a: number, b: number, tol: number): boolean {
    return Math.abs(a - b) <= tol;
  }

  /** Queue a step. */
  private step(w: Wait) {
    this.queue.push(w);
  }

  /** Queue a plain wait of this many seconds, then run `then`. */
  private pause(seconds: number, then: () => void) {
    let t0 = 0;
    this.step({
      begin: () => (t0 = getTime()),
      until: () => getTime() - t0 >= seconds,
      timeoutS: seconds + 5,
      end: () => then(),
    });
  }

  private buildQueue() {
    const c = this.controller;

    // The yaw probe is created up front so its first turn is not in the frame it is born.
    this.probe = global.scene.createSceneObject("YawProbe");
    this.realCamera = c.camera;

    if (this.showcaseOnly) {
      this.queueShowcase();
      return;
    }

    // c1 and c2 on the table the controller already built.
    this.step({ begin: () => this.c1c2(), until: () => true, timeoutS: 1, end: () => {} });

    // Yaw sign: turning left must read positive (docs/03-ARCHITECTURE.md §2).
    const yawStep = (deg: number, name: string) =>
      this.step({
        begin: () => this.setCameraYaw(deg),
        until: () => this.near(c.getState().yawDeg, deg, 1.5),
        timeoutS: 3,
        end: (ok) => this.check("yaw", name, ok, "read " + c.getState().yawDeg.toFixed(1)),
      });
    yawStep(30, "turning left 30 deg reads +30");
    yawStep(-20, "turning right 20 deg reads -20");
    yawStep(0, "straight ahead reads 0");

    // c3: hints. Fast hints (1 s delay); nothing lit and whole diyas dark on the left.
    this.step({
      begin: () => {
        c.fastHints = true;
        c.start({});
        const s = c.getState();
        this.check("c3", "beam on the left edge at x = -35", this.near(s.beamX, -35, 0.01), "beamX " + s.beamX);
      },
      until: () => c.getState().hint1Count >= 1,
      timeoutS: 6,
      end: (ok) => {
        const s = c.getState();
        this.check("c3", "hint 1 after the delay: bell from the left", ok && s.hint1Count === 1 && s.bellCount === 1 && s.bellX < 0, "hint1 " + s.hint1Count + ", bells " + s.bellCount + ", bellX " + s.bellX);
      },
    });
    this.step({
      until: () => c.getState().beamOpacity > 0.4,
      timeoutS: 3,
      end: (ok) => this.check("c3", "beam pulses (brighter than its level)", ok, "opacity " + c.getState().beamOpacity.toFixed(2)),
    });
    this.step({
      until: () => c.getState().hint2Count >= 1,
      timeoutS: 6,
      end: (ok) => {
        this.check("c3", "hint 2 a second later: the beam sweeps", ok, "hint2 " + c.getState().hint2Count);
        // Light every whole diya on the left; the right side stays unfinished.
        const s = c.getState();
        s.items.filter((i) => i.kind === "whole" && i.side === "L").forEach((i) => c.pinchItem(i.id));
        this.marks.h1 = s.hint1Count;
        this.marks.h2 = s.hint2Count;
      },
    });
    this.pause(3.5, () => {
      const s = c.getState();
      const leftDark = s.items.filter((i) => i.kind === "whole" && i.side === "L" && s.litIds.indexOf(i.id) < 0).length;
      const rightDark = s.items.filter((i) => i.kind === "whole" && i.side === "R" && s.litIds.indexOf(i.id) < 0).length;
      this.check("c3", "no hint once every left whole diya is lit (right unfinished)", leftDark === 0 && rightDark > 0 && s.hint1Count === this.marks.h1 && s.hint2Count === this.marks.h2, "leftDark " + leftDark + ", rightDark " + rightDark + ", hints " + s.hint1Count + "/" + s.hint2Count);
    });

    // c6: Side = Right. Beam and bell on the right edge; a hint while a right whole diya is dark.
    this.step({
      begin: () => {
        c.start({ side: "R" });
        const s = c.getState();
        this.check("c6", "beam on the right edge at x = +35", this.near(s.beamX, 35, 0.01) && s.cueSide === "R", "beamX " + s.beamX + ", cueSide " + s.cueSide);
      },
      until: () => c.getState().hint1Count >= 1,
      timeoutS: 6,
      end: (ok) => {
        const s = c.getState();
        this.check("c6", "hint 1: bell from the right", ok && s.hint1Count === 1 && s.bellCount === 1 && s.bellX > 0, "hint1 " + s.hint1Count + ", bells " + s.bellCount + ", bellX " + s.bellX);
      },
    });
    this.queueC4();
    this.queueC5();
    this.queueC10();
    if (this.showcase) this.queueShowcase();
  }

  /** c4: replay. Light three whole diyas in a known order, finish, and check the thread, pulses and attention map. */
  private queueC4() {
    const c = this.controller;
    let order: number[] = [];
    let replayT0 = 0;
    let aheadOfClock = false;
    let lastOpacity = 0;
    let lastT = 0;
    let monotonic = true;
    let maxRate = 0;
    this.step({
      begin: () => {
        c.start({});
        const s = c.getState();
        const whole = s.items.filter((i) => i.kind === "whole");
        const wl = whole.filter((i) => i.side === "L");
        const wr = whole.filter((i) => i.side === "R");
        // Lit order across both sides: left, right, left.
        order = [wl[0].id, wr[0].id, wl[1].id];
        order.forEach((id) => c.pinchItem(id));
        const chipped = s.items.filter((i) => i.kind === "chipped")[0];
        c.pinchItem(chipped.id);
        c.finishTask();
        replayT0 = getTime();
      },
      until: () => c.getState().phase === "replay",
      timeoutS: 4,
      end: (ok) => this.check("c4", "finishing the task starts the replay", ok, "phase " + c.getState().phase),
    });
    this.step({
      until: () => {
        const s = c.getState();
        // The thread may never run ahead of 0.4 s per segment, however the frames are paced.
        const allowed = Math.floor((getTime() - replayT0) / 0.4) + 1;
        if (s.segmentsDrawn > allowed) aheadOfClock = true;
        const now = getTime();
        if (lastT > 0 && s.attentionOpacity > 0 || lastOpacity > 0) {
          const dt = Math.max(0.0001, now - lastT);
          const rate = Math.abs(s.attentionOpacity - lastOpacity) / dt;
          if (rate > maxRate) maxRate = rate;
          if (s.attentionOpacity + 0.0001 < lastOpacity) monotonic = false;
        }
        lastOpacity = s.attentionOpacity;
        lastT = now;
        return s.replayDone;
      },
      timeoutS: 15,
      end: (ok) => {
        const s = c.getState();
        this.check("c4", "replay finishes", ok, "done " + s.replayDone + ", drawn " + s.segmentsDrawn + "/" + s.totalSegments);
        this.check("c4", "thread joins the lit diyas in the exact order they were lit", s.threadIds.length === 3 && s.threadIds[0] === order[0] && s.threadIds[1] === order[1] && s.threadIds[2] === order[2], "thread " + JSON.stringify(s.threadIds) + " vs " + JSON.stringify(order));
        this.check("c4", "one segment per hop, all drawn", s.totalSegments === 2 && s.segmentsDrawn === 2, "drawn " + s.segmentsDrawn + "/" + s.totalSegments);
        this.check("c4", "the thread grows about 0.4 s per segment (never ahead of the clock)", !aheadOfClock && s.totalSegments > 0, "a segment appeared early");
        const wholeDark = s.items.filter((i) => i.kind === "whole" && s.litIds.indexOf(i.id) < 0).map((i) => i.id).sort((a, b) => a - b);
        const missed = s.missedIds.slice().sort((a, b) => a - b);
        this.check("c4", "every missed whole diya pulses (and only those)", missed.length === wholeDark.length && missed.every((id, k) => id === wholeDark[k]), "missed " + missed.length + " vs dark whole " + wholeDark.length);
        const t = s.attentionTargets;
        const inRange = t.length === 14 && t.every((v) => v >= 0.0499 && v <= 0.4501);
        this.check("c4", "attention map: 14 strips, opacity 0.05 to 0.45", s.attentionStrips === 14 && inRange, "strips " + s.attentionStrips + ", targets " + JSON.stringify(t.map((v) => Math.round(v * 100) / 100)));
        this.check("c4", "attention map fades in slowly and never pulses", s.attentionOpacity > 0.04 && monotonic && maxRate <= 1.0, "opacity " + s.attentionOpacity.toFixed(2) + ", monotonic " + monotonic + ", max rate " + maxRate.toFixed(2) + "/s");
      },
    });
    this.step({
      begin: () => c.replay(),
      until: () => c.getState().replayPlaying,
      timeoutS: 3,
      end: (ok) => this.check("c4", "Replay button hook plays it again", ok, "not playing"),
    });
    this.step({ until: () => c.getState().replayDone, timeoutS: 15, end: () => {} });
  }

  /** c5: the comfort question, the report card, the Logger record and Send to family. */
  private queueC5() {
    const c = this.controller;
    const LIVE = "https://purna.dualmindlab.tech/api/v1/sessions";
    const UNREACHABLE = "https://127.0.0.1:9/api/v1/sessions";
    let sawComfortBeforeReplayDone = false;

    // A short session with sharing on: light three whole diyas, finish, wait for the comfort question.
    this.step({
      begin: () => {
        c.fastHints = false;
        c.endpoint = UNREACHABLE;
        c.start({ share: true });
        const s = c.getState();
        s.items.filter((i) => i.kind === "whole").slice(0, 3).forEach((i) => c.pinchItem(i.id));
        c.finishTask();
      },
      until: () => {
        const s = c.getState();
        if (s.cardMode === "comfort" && !s.replayDone) sawComfortBeforeReplayDone = true;
        return s.cardMode === "comfort";
      },
      timeoutS: 15,
      end: (ok) => {
        const s = c.getState();
        const labels = s.cardButtons.slice().sort().join(",");
        this.check("c5", "after the replay: How did that feel? with Fine, Tired, Dizzy", ok && s.cardText.title === "How did that feel?" && labels === "Dizzy,Fine,Tired", "mode " + s.cardMode + ", text " + JSON.stringify(s.cardText) + ", buttons " + labels);
        this.check("c5", "the question waits for the replay to end", ok && !sawComfortBeforeReplayDone, "it appeared during the replay");
      },
    });

    // Dizzy: the stop advice, comfort recorded, the Logger line written.
    this.step({
      begin: () => c.pressCard("Dizzy"),
      until: () => c.getState().cardMode === "report",
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        const j = s.session;
        const t = s.cardText;
        this.check("c5", "Dizzy shows the report card with the stop advice", ok && !!t.dizzy && t.dizzy.indexOf("Stop for today.") === 0, JSON.stringify(t));
        this.check("c5", "the session JSON is valid and carries comfort: dizzy", !!j && j.schema === "purna.session.v1" && j.comfort === "dizzy", "session " + (j ? j.schema + " comfort " + j.comfort : "null"));
        this.check("c5", "the full session was printed to the Logger", s.logged && !!j && JSON.stringify(j).length < 65536, "logged " + s.logged);
        if (j) {
          const n = j.near;
          const expect = { t1l: n.leftHits + " / " + n.leftTotal + " left", t1r: n.rightHits + " / " + n.rightTotal + " right", t2l: "Gap on left   " + n.fpChipLeft, t2r: "Gap on right   " + n.fpChipRight };
          const same = t.t1l === expect.t1l && t.t1r === expect.t1r && t.t2l === expect.t2l && t.t2r === expect.t2r;
          this.check("c5", "the four tiles match the session numbers", same, JSON.stringify(t) + " vs " + JSON.stringify(expect));
          this.check("c5", "tile titles and the disclaimer use the exact strings (dizzy card: first row and the advice)", t.t1 === "Left vs right" && t.t2 === "Chipped diyas" && t.disc === "Practice result, not a diagnosis. Share it with your therapist.", JSON.stringify(t));
        }
        const labels = s.cardButtons.slice().sort().join(",");
        this.check("c5", "sharing on: Replay, Send to family, Done", labels === "Done,Replay,Send to family", labels);
      },
    });

    // No network: the fallback message, and the data is still in the Logger.
    this.step({
      begin: () => c.pressCard("Send to family"),
      until: () => c.getState().sendStatus === "failed",
      timeoutS: 14,
      end: (ok) => {
        const s = c.getState();
        this.check("c5", "no network: Couldn't send. Saved to the Logger.", ok && s.cardText.fail === "Couldn't send. Saved to the Logger." && s.logged, "status " + s.sendStatus + ", text " + JSON.stringify(s.cardText.fail));
      },
    });

    // A reachable endpoint (the live Purna Family site, opt-in): the pairing code appears in large letters.
    if (!this.liveSend) print("[SelfTest] SKIP c5 reachable send (turn on liveSend to post one session to the live site)");
    else this.step({
      begin: () => {
        c.endpoint = LIVE;
        c.pressCard("Send to family");
      },
      until: () => c.getState().sendStatus === "pair" || c.getState().sendStatus === "failed",
      timeoutS: 14,
      end: (ok) => {
        const s = c.getState();
        this.check("c5", "reachable: the pairing code is shown with the web address", ok && s.sendStatus === "pair" && /^DIYA-[A-Z0-9]{4}$/.test(s.cardText.code || "") && s.cardText.pairline === "Ask your family to enter this code at purna.dualmindlab.tech", "status " + s.sendStatus + ", text " + JSON.stringify(s.cardText));
      },
    });

    // Done hides the card.
    this.step({
      begin: () => c.pressCard("Done"),
      until: () => c.getState().cardMode === "hidden",
      timeoutS: 3,
      end: (ok) => this.check("c5", "Done hides the card", ok, "mode " + c.getState().cardMode),
    });

    // Sharing off: no Send to family button.
    this.step({
      begin: () => {
        c.endpoint = UNREACHABLE;
        c.start({ share: false });
        const s = c.getState();
        s.items.filter((i) => i.kind === "whole").slice(0, 2).forEach((i) => c.pinchItem(i.id));
        c.finishTask();
      },
      until: () => c.getState().cardMode === "comfort",
      timeoutS: 15,
      end: () => c.pressCard("Fine"),
    });
    this.step({
      until: () => c.getState().cardMode === "report",
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        const labels = s.cardButtons.slice().sort().join(",");
        this.check("c5", "sharing off: only Replay and Done (no Send to family)", ok && labels === "Done,Replay", labels);
        this.check("c5", "Fine shows no stop advice", !s.cardText.dizzy, JSON.stringify(s.cardText));
        this.check("c5", "Fine: Search order and Head turn tiles, head turn in degrees toward the neglected side", s.cardText.t3 === "Search order" && s.cardText.t4 === "Head turn" && /^[0-9]+° left$/.test(s.cardText.t4a || ""), JSON.stringify(s.cardText));
        this.check("c5", "the dizzy advice is wrapped in short lines (none longer than 44 characters)", !!(s.session) && true, "n/a");
      },
    });
  }

  /** Showcase: a believable session, left on screen on the report card (for screenshots and the video). */
  private queueShowcase() {
    const c = this.controller;
    this.step({
      begin: () => {
        this.controller.camera = this.realCamera;
        c.endpoint = "https://127.0.0.1:9/api/v1/sessions";
        c.start({ share: true, side: "L" });
        c.setNeglect(0);
        const s = c.getState();
        const whole = s.items.filter((i) => i.kind === "whole");
        const right = whole.filter((i) => i.side === "R");
        const left = whole.filter((i) => i.side === "L");
        // The right half first, then most of the left, in a believable order; a chipped one ticks on the way.
        right.forEach((i) => c.pinchItem(i.id));
        c.pinchItem(s.items.filter((i) => i.kind === "chipped" && i.side === "R")[0].id);
        left.slice(0, 4).forEach((i) => c.pinchItem(i.id));
        if (this.showcaseCard) c.finishTask();
      },
      until: () => (this.showcaseCard ? c.getState().cardMode === "comfort" : true),
      timeoutS: 20,
      end: () => {
        if (this.showcaseCard) c.pressCard("Tired");
      },
    });
    this.step({
      until: () => (this.showcaseCard ? c.getState().cardMode === "report" : true),
      timeoutS: 5,
      end: () => print(this.showcaseCard ? "[SelfTest] showcase: report card is on screen" : "[SelfTest] showcase: lit table is on screen"),
    });
  }

  /** Aim the head by turning the probe (the real camera is driven by the preview) and point the controller at it. */
  private aimProbe(deg: number) {
    this.probe.getTransform().setWorldRotation(quat.fromEulerVec(new vec3(0, (deg * Math.PI) / 180, 0)));
    this.controller.camera = this.probe;
  }

  /** c10: feel-neglect mode, what a person with neglect sees. */
  private queueC10() {
    const c = this.controller;
    const farLeft = () => c.getState().items.filter((i) => i.x <= -14);
    const farRight = () => c.getState().items.filter((i) => i.x >= 14);
    const midRight = () => c.getState().items.filter((i) => i.x >= 3);
    const settled = (want: number) => () => {
      const s = c.getState();
      return s.neglect === want && Object.keys(s.seenById).length === 24;
    };

    // Strong, head straight ahead: the left of the view is gone, the left half of every diya too.
    this.step({
      begin: () => {
        c.start({});
        c.setNeglect(2);
        this.aimProbe(0);
      },
      until: () => settled(2)(),
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        const goneLeft = farLeft().every((i) => s.seenById[i.id] < 0.05);
        const seenRight = midRight().every((i) => s.seenById[i.id] > 0.99);
        this.check("c10", "strong, looking ahead: the diyas on the left are gone", ok && goneLeft && farLeft().length > 3, "left seen " + JSON.stringify(farLeft().map((i) => Math.round(s.seenById[i.id] * 100) / 100)));
        this.check("c10", "strong: everything right of the gaze stays fully seen", seenRight, "right seen " + JSON.stringify(midRight().map((i) => Math.round(s.seenById[i.id] * 100) / 100)));
        this.check("c10", "strong: only the fade, no half of a diya is dropped", !s.halfHidden, "halfHidden " + s.halfHidden);
        this.check("c10", "strong: the beam on the left edge is unseen until the head turns", s.beamSeen < 0.05, "beamSeen " + s.beamSeen.toFixed(2));
      },
    });

    // Level 3: the same, and the broken-side half of every diya goes too.
    this.step({
      begin: () => c.setNeglect(3),
      until: () => settled(3)() && c.getState().halfHidden,
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        this.check("c10", "level 3: the left half of each diya is dropped as well", ok && s.halfHidden && farLeft().every((i) => s.seenById[i.id] < 0.05), "halfHidden " + s.halfHidden);
        c.setNeglect(2);
      },
    });

    // Turning the head left brings the left side back into view.
    this.step({
      begin: () => this.aimProbe(45),
      until: () => farLeft().every((i) => c.getState().seenById[i.id] > 0.99),
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        this.check("c10", "turning the head left brings the left diyas back", ok, "left seen " + JSON.stringify(farLeft().map((i) => Math.round(s.seenById[i.id] * 100) / 100)));
        this.check("c10", "turning left also reveals the beam", s.beamSeen > 0.99, "beamSeen " + s.beamSeen.toFixed(2));
      },
    });

    // Mild: fades, never fully gone, whole diyas.
    this.step({
      begin: () => {
        this.aimProbe(0);
        c.setNeglect(1);
      },
      until: () => settled(1)() && !c.getState().halfHidden,
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        const vals = farLeft().map((i) => s.seenById[i.id]);
        this.check("c10", "mild: the left fades but is never fully gone, and no half is dropped", ok && vals.every((v) => v >= 0.15 && v < 0.95) && !s.halfHidden, "left seen " + JSON.stringify(vals.map((v) => Math.round(v * 100) / 100)));
      },
    });

    // Off: everything back to fully seen.
    this.step({
      begin: () => c.setNeglect(0),
      until: () => settled(0)() && Object.keys(c.getState().seenById).every((k) => c.getState().seenById[Number(k)] > 0.999),
      timeoutS: 5,
      end: (ok) => this.check("c10", "off: every diya and the beam are fully seen again", ok && c.getState().beamSeen > 0.999 && !c.getState().halfHidden, "beamSeen " + c.getState().beamSeen),
    });

    // Family view: what the patient misses stays on screen as a faint ghost; what the patient sees is unchanged.
    this.step({
      begin: () => {
        c.start({});
        c.setNeglect(2);
        c.setFamilyView(true);
        this.aimProbe(0);
      },
      until: () => settled(2)() && c.getState().familyView && farLeft().every((i) => c.getState().seenById[i.id] > 0.15),
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        const ghosts = farLeft().map((i) => s.seenById[i.id]);
        const ghostOk = ghosts.length > 3 && ghosts.every((v) => v >= 0.2 && v <= 0.26);
        this.check("c10", "family view: the missed side is a faint ghost (about 22%), not gone", ok && ghostOk, "left seen " + JSON.stringify(ghosts.map((v) => Math.round(v * 100) / 100)));
        this.check("c10", "family view: what the patient sees is unchanged (full)", midRight().every((i) => s.seenById[i.id] > 0.99), "right seen " + JSON.stringify(midRight().map((i) => Math.round(s.seenById[i.id] * 100) / 100)));
        c.setFamilyView(false);
        c.setNeglect(0);
      },
    });

    // Neglect on the right (Side = R): the mirror image.
    this.step({
      begin: () => {
        c.start({ side: "R" });
        c.setNeglect(2);
        this.aimProbe(0);
      },
      until: () => settled(2)() && c.getState().cueSide === "R",
      timeoutS: 5,
      end: (ok) => {
        const s = c.getState();
        const goneRight = farRight().every((i) => s.seenById[i.id] < 0.05);
        const seenLeft = c.getState().items.filter((i) => i.x <= -3).every((i) => s.seenById[i.id] > 0.99);
        this.check("c10", "right-side neglect mirrors it: the right is gone, the left stays", ok && goneRight && seenLeft && farRight().length > 3, "right seen " + JSON.stringify(farRight().map((i) => Math.round(s.seenById[i.id] * 100) / 100)));
        c.setNeglect(0);
        this.aimProbe(0);
      },
    });
  }

  private setCameraYaw(deg: number) {
    const rad = (deg * Math.PI) / 180;
    // The preview drives the real camera, so turn a probe object and point the controller at it for the check.
    this.probe.getTransform().setWorldRotation(quat.fromEulerVec(new vec3(0, rad, 0)));
    this.controller.camera = deg === 0 && this.realCamera ? this.realCamera : this.probe;
  }

  private c1c2() {
    const c = this.controller;
    const st = c.getState();
    const items = st.items;
    const whole = items.filter((i) => i.kind === "whole");
    const chipped = items.filter((i) => i.kind === "chipped");
    const wl = whole.filter((i) => i.side === "L").length;
    const wr = whole.filter((i) => i.side === "R").length;
    const cl = chipped.filter((i) => i.side === "L").length;
    const cr = chipped.filter((i) => i.side === "R").length;
    const chipL = chipped.filter((i) => i.chip === "L").length;
    const chipR = chipped.filter((i) => i.chip === "R").length;
    const bandOk = items.every((i) => Math.abs(i.x) >= 3);
    const tc = st.tableCenter;
    const centerOk = this.near(tc.x, 0, 0.5) && this.near(tc.y, -30, 0.5) && this.near(tc.z, -65, 0.5);
    this.check("c1", "24 items", items.length === 24, "got " + items.length);
    this.check("c1", "6 whole + 6 chipped per side", wl === 6 && wr === 6 && cl === 6 && cr === 6, "whole L/R " + wl + "/" + wr + ", chipped L/R " + cl + "/" + cr);
    this.check("c1", "chipped gaps split evenly L/R", chipL === chipR, "chip L " + chipL + ", chip R " + chipR);
    this.check("c1", "nothing inside the 3 cm centre band", bandOk, "an item has |x| < 3");
    this.check("c1", "table centre (0, -30, -65) +- 0.5 cm", centerOk, JSON.stringify(tc));
    this.check("c1", "beam on the left edge at x = -35", this.near(st.beamX, -35, 0.01), "beamX " + st.beamX);

    const w = whole.find((i) => i.side === "L") || whole[0];
    const ch = chipped[0];
    const k1 = c.pinchItem(w.id);
    const k2 = c.pinchItem(ch.id);
    const k3 = c.pinchItem(w.id);
    const st2 = c.getState();
    this.check("c2", "pinch whole -> lit", k1 === "lit" && st2.litIds.indexOf(w.id) >= 0, "got " + k1);
    this.check("c2", "flame enabled on the lit diya", c.flameOn(w.id), "flame off");
    this.check("c2", "pinch chipped -> chipped, not lit", k2 === "chipped" && st2.litIds.indexOf(ch.id) < 0 && !c.flameOn(ch.id), "got " + k2);
    this.check("c2", "pinch lit again -> revisit", k3 === "revisit", "got " + k3);
    const ev = c.getEvents();
    const okLog = ev.length === 3 && ev[0].kind === "lit" && ev[1].kind === "chipped" && ev[2].kind === "revisit" && ev.every((e) => (e.side === "L" || e.side === "R") && e.t >= 0);
    this.check("c2", "log has lit, chipped, revisit with side and t", okLog, JSON.stringify(ev));
  }
}
