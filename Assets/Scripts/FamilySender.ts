// Talks to Purna Family (docs/03-ARCHITECTURE.md §6.2): sends a round when the person asks for it, and asks whether their therapist has
// chosen the next one. On any failure the round goes on, and the session is in the Logger already, so nothing is lost.

import { TherapistPlan } from "./Core/Next";
import { BellVolume, CueMode, Feedback } from "./Core/PurnaTypes";
import { SessionJson } from "./Core/Report";
import { keep, kept } from "./Keep";
import { SITE } from "./Site";

const TIMEOUT_S = 8;

export interface SendResult {
  ok: boolean;
  /** A code to show, when these glasses don't belong to a family yet. */
  pairCode?: string;
  /** Why it failed, for the Logger. */
  error?: string;
}
/** The round a therapist chose, with the settings that go with it. One for every round may also say how things stand: `aside`, a round has
 *  made them dizzy since, so it waits until it's set again; `unwell`, something in the last day felt tired or dizzy. */
export interface Plan extends TherapistPlan { cueMode?: CueMode; adaptiveDelay?: boolean; bellVolume?: BellVolume; feedback?: Feedback; aside?: boolean; unwell?: boolean }

let made = "";
/** A stable random id for this pair of glasses: 32 hex characters, kept on them. */
export function deviceId(): string {
  const have = kept("deviceId") || made;
  if (/^[0-9a-f]{32}$/.test(have)) return have;
  made = "";
  for (let i = 0; i < 32; i++) made += Math.floor(Math.random() * 16).toString(16);
  keep("deviceId", made);
  return made;
}

export class FamilySender {
  private busy = false;
  constructor(private owner: BaseScriptComponent) {}

  /** One request; `done` is called once, with what came back or null and why. */
  private ask(url: string, init: { method: string; headers: { [k: string]: string }; body?: string }, done: (status: number, body: { [k: string]: unknown } | null, error: string) => void) {
    let finished = false;
    const finish = (status: number, body: { [k: string]: unknown } | null, error: string) => {
      if (finished) return;
      finished = true;
      done(status, body, error);
    };
    const timer = this.owner.createEvent("DelayedCallbackEvent");
    timer.bind(() => finish(0, null, "timeout"));
    timer.reset(TIMEOUT_S);
    try {
      const internet = require("LensStudio:InternetModule") as InternetModule;
      internet
        .fetch(new Request(url, init))
        .then((r) => r.json().then((body) => finish(r.status, body, ""), () => finish(r.status, null, "no answer to read")))
        .catch((e) => finish(0, null, String(e)));
    } catch (e) {
      finish(0, null, String(e));
    }
  }

  /** Sends a round. Nothing leaves the glasses until somebody presses the button. An empty address means the usual one. */
  send(session: SessionJson, address: string, done: (r: SendResult) => void) {
    if (this.busy) { done({ ok: false, error: "still sending the last one" }); return; }
    this.busy = true;
    const body = JSON.stringify({ deviceId: deviceId(), session });
    this.ask(address || SITE + "/api/v1/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body }, (status, answer, error) => {
      this.busy = false;
      if (status !== 200 && status !== 201) { done({ ok: false, error: error || "status " + status }); return; }
      keep("sent", "yes");
      done({ ok: true, pairCode: answer && answer.pairCode ? String(answer.pairCode) : undefined });
    });
  }

  /** What their therapist chose: the next round, if one is waiting, and every round, if they set that. Only a random id for these glasses
   *  is sent. */
  plan(done: (next: Plan | null, every: Plan | null) => void) {
    this.ask(SITE + "/api/v1/devices/" + deviceId() + "/next", { method: "GET", headers: {} }, (status, answer) => {
      const said = status === 200 && answer ? answer : {}, next = (said.plan as Plan) || null;
      done(next && !next.stands ? next : null, (said.standing as Plan) || null);
    });
  }
}
