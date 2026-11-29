// PurnaSelfTest: runs the done-criteria checks inside the Lens and prints PASS / FAIL lines to the Logger.
// Off by default and never referenced by PurnaController. Covers c1, c2 (slice 1), the yaw sign and c3, c6 (slice 2), c4 (slice 3).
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
