// FamilySender: POSTs the session to Purna Family (docs/03-ARCHITECTURE.md §6.2) and reports what happened.
// On any failure (no network, bad answer, timeout) the caller shows "Couldn't send. Saved to the Logger."
// The session JSON is always printed to the Logger first, so nothing is lost.

import { SessionJson } from "./Core/Report";

export const DEFAULT_ENDPOINT = "https://purna.dualmindlab.tech/api/v1/sessions";
const TIMEOUT_S = 8;

export interface SendResult {
  ok: boolean;
  /** Pairing code to show, when the glasses are not paired to a family yet. */
  pairCode?: string;
  linked?: boolean;
  /** Short reason on failure, for the Logger. */
  error?: string;
}

/** A stable random id for this pair of glasses: 32 hex characters, kept in persistent storage. */
export function deviceId(): string {
  const key = "purna.deviceId";
  try {
    const store = global.persistentStorageSystem.store;
    const have = store.getString(key);
    if (have && /^[0-9a-f]{32}$/.test(have)) return have;
    let id = "";
    for (let i = 0; i < 32; i++) id += Math.floor(Math.random() * 16).toString(16);
    store.putString(key, id);
    return id;
  } catch (e) {
    let id = "";
    for (let i = 0; i < 32; i++) id += Math.floor(Math.random() * 16).toString(16);
    return id;
  }
}

export class FamilySender {
  private owner: BaseScriptComponent;
  private busy = false;

  constructor(owner: BaseScriptComponent) {
    this.owner = owner;
  }

  isBusy(): boolean {
    return this.busy;
  }

  /** Send once; `done` is called exactly once, with the result. */
  send(session: SessionJson, endpoint: string, done: (r: SendResult) => void) {
    if (this.busy) return;
    this.busy = true;
    let finished = false;
    const finish = (r: SendResult) => {
      if (finished) return;
      finished = true;
      this.busy = false;
      done(r);
    };

    // Timeout: 8 s, whatever the network does.
    const timer = this.owner.createEvent("DelayedCallbackEvent");
    timer.bind(() => finish({ ok: false, error: "timeout" }));
    timer.reset(TIMEOUT_S);

    let internet: InternetModule;
    try {
      internet = require("LensStudio:InternetModule") as InternetModule;
    } catch (e) {
      finish({ ok: false, error: "no internet module" });
      return;
    }
    try {
      const body = JSON.stringify({ deviceId: deviceId(), session: session });
      const req = new Request(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: body });
      internet
        .fetch(req)
        .then((resp) => {
          if (resp.status !== 201 && resp.status !== 200) {
            finish({ ok: false, error: "status " + resp.status });
            return;
          }
          return resp.json().then((j) => {
            finish({ ok: true, pairCode: j && j.pairCode ? String(j.pairCode) : undefined, linked: !!(j && j.linked) });
          });
        })
        .catch((e) => finish({ ok: false, error: String(e) }));
    } catch (e) {
      finish({ ok: false, error: String(e) });
    }
  }
}
