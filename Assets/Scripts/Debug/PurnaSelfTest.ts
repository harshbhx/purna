// PurnaSelfTest: runs the done-criteria checks inside the Lens and prints PASS / FAIL lines to the Logger.
// Off by default and never referenced by PurnaController. Slice 1 covers c1 and c2; later slices add c3 to c9.
// The same checks are written to be ported to LEAF scenarios (docs/06-TESTING.md §3).

import { PurnaController } from "../PurnaController";

@component
export class PurnaSelfTest extends BaseScriptComponent {
  @input controller: PurnaController;
  @input delayS: number = 0.5;

  private results: string[] = [];

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => {
      const d = this.createEvent("DelayedCallbackEvent");
      d.bind(() => this.run());
      d.reset(this.delayS);
    });
  }

  private check(id: string, name: string, ok: boolean, detail: string) {
    const line = (ok ? "PASS " : "FAIL ") + id + " " + name + (ok ? "" : " :: " + detail);
    this.results.push(line);
    print("[SelfTest] " + line);
  }

  private run() {
    const c = this.controller;
    const st = c.getState();

    // c1: the table sets up (Standard)
    const items = st.items;
    const whole = items.filter((i) => i.kind === "whole");
    const chipped = items.filter((i) => i.kind === "chipped");
    const left = items.filter((i) => i.side === "L");
    const right = items.filter((i) => i.side === "R");
    const wl = whole.filter((i) => i.side === "L").length;
    const wr = whole.filter((i) => i.side === "R").length;
    const cl = chipped.filter((i) => i.side === "L").length;
    const cr = chipped.filter((i) => i.side === "R").length;
    const chipL = chipped.filter((i) => i.chip === "L").length;
    const chipR = chipped.filter((i) => i.chip === "R").length;
    const bandOk = items.every((i) => Math.abs(i.x) >= 3);
    const tc = st.tableCenter;
    const centerOk = Math.abs(tc.x) <= 0.5 && Math.abs(tc.y + 30) <= 0.5 && Math.abs(tc.z + 65) <= 0.5;
    this.check("c1", "24 items", items.length === 24, "got " + items.length);
    this.check("c1", "6 whole + 6 chipped per side", wl === 6 && wr === 6 && cl === 6 && cr === 6, "whole L/R " + wl + "/" + wr + ", chipped L/R " + cl + "/" + cr);
    this.check("c1", "chipped gaps split evenly L/R", chipL === chipR, "chip L " + chipL + ", chip R " + chipR);
    this.check("c1", "nothing inside the 3 cm centre band", bandOk, "an item has |x| < 3");
    this.check("c1", "table centre (0, -30, -65) +- 0.5 cm", centerOk, JSON.stringify(tc));
    this.check("c1", "beam at x = -35 (slice 2)", false, "not built yet: slice 2");
    if (left.length + right.length !== 24) this.check("c1", "every item has a side", false, "sides do not cover 24");

    // c2: pinches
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

    const failed = this.results.filter((r) => r.indexOf("FAIL") === 0).length;
    print("[SelfTest] DONE " + (this.results.length - failed) + " pass, " + failed + " fail");
  }
}
