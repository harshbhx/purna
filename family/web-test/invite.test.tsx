// The key on this device may be the only one there is to a family's page. A link that's tapped never takes its place unasked,
// a link that doesn't work changes nothing, and nothing the server says throws the key away: only the person does.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveCard } from "@/components/purna/play/save-card";
import { getKey, setKey } from "@/lib/api";
import { dropInvite, heldInvite } from "@/lib/invite";
import { answer, startOwn } from "@/lib/on-device";
import { HERE } from "@/lib/own";
import { PLAY } from "@/lib/play-text";
import type { Me } from "@/lib/types";
import { keepUnsent, readUnsent, sendUnsent } from "@/lib/unsent";
import { Doctor } from "@/pages/Doctor";
import { Family } from "@/pages/Family";
import { Join } from "@/pages/Join";
import { fakeServer, json, meOf, opened, press, refusal, roundsUntil, tabLink, type Call } from "./fake-family";
import { setReducedMotion } from "./setup";

const PAPA = "P".repeat(43), NANI = "N".repeat(43), DEAD = "D".repeat(43), rounds = roundsUntil(1);
const papa = meOf(rounds, { patient: { name: "Papa" } }), nani = meOf([]);
/** What each key opens. */
let pages: Record<string, Me>, up: boolean;
const serve = (over: Parameters<typeof fakeServer>[2] = {}) => fakeServer(() => papa, rounds, {
  "GET /me": (c) => { if (!up) throw new TypeError("offline"); const me = pages[c.auth?.slice(7) ?? ""]; return me ? json(me) : refusal("This family link isn't valid any more.", 401, "bad_key"); },
  "POST /me/import": (c) => { if (!up) throw new TypeError("offline"); return pages[c.auth?.slice(7) ?? ""] ? json({ sessionId: "s" }, 201) : refusal("x", 401, "bad_key"); }, ...over,
});
const gets = (calls: Call[]) => calls.filter((c) => c.path === "/me").map((c) => c.auth!.slice(7, 8)).join("");
const go = (hash: string) => history.replaceState(null, "", "/family" + hash);
const buttons = () => [...document.querySelectorAll("#which button")].map((b) => b.textContent);
const asked = (h: string) => screen.findByRole("heading", { level: 1, name: h });
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => { localStorage.clear(); dropInvite(); setReducedMotion(true); go(""); pages = { [PAPA]: papa, [NANI]: nani }; up = true; });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); setReducedMotion(false); localStorage.clear(); sessionStorage.clear(); go(""); });

describe("a link on a device without a page", () => {
  it("simply opens, and leaves nothing behind but the key", async () => {
    const calls = serve();
    go("#k=" + NANI);
    render(<Family />);
    await opened();
    expect([getKey(), location.hash, gets(calls), heldInvite()]).toEqual([NANI, "", "N", null]);
  });

  it("says so when it doesn't work, and keeps the rounds that waited here", async () => {
    keepUnsent([rounds[0]], "Dad");
    const calls = serve();
    go("#k=" + DEAD);
    render(<Family />);
    expect(await screen.findByText(/isn’t valid any more/)).toBeTruthy();
    expect(screen.getByLabelText("Code")).toBeTruthy();
    expect([getKey(), heldInvite(), readUnsent().map((u) => u.name)]).toEqual([null, null, ["Dad"]]);
    expect(calls.every((c) => c.method === "GET")).toBe(true);                   // and no page was made for them under its nose
  });

  it("is kept when Purna can't be reached, and opens once it can", async () => {
    up = false;
    serve();
    go("#k=" + NANI);
    render(<Family />);
    await asked("We can’t reach Purna just now");
    expect(getKey()).toBe(NANI);
    up = true;
    await press(button("Try again"));
    await opened();
  });

  it("opens for this visit when the browser keeps nothing, and says what to do about it", async () => {
    serve();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    go("#k=" + NANI);
    render(<Family />);
    await opened();
    expect(localStorage.getItem("purna.familyKey")).toBeNull();
    expect(document.getElementById("unkept")!.textContent).toBe("This browser won’t remember this page. Before you close it, press “Family”, then “Show the invite”, and send the invite to yourself.");
    await press(tabLink("Family"));
    fireEvent.click(button("Show the invite"));
    expect(document.querySelector("#invite-link .linkbox")!.textContent).toMatch(new RegExp(`/join#k=${NANI}$`));
  });
});

describe("a link on a device that has a page", () => {
  beforeEach(() => { setKey(PAPA); localStorage.setItem("purna.here", JSON.stringify({ of: PAPA.slice(0, 8), links: { sh_1: "T".repeat(43) } })); });
  const kept = () => [getKey(), localStorage.getItem("purna.here")?.includes("TTT") ?? false];

  it("says whose page is here and whose the link is for, and keeping is the first choice", async () => {
    const calls = serve();
    go("#k=" + NANI);
    render(<Family />);
    await asked("This device already has Papa’s page");
    expect(screen.getByText("The link you opened is for Nani’s page.")).toBeTruthy();
    expect(buttons()).toEqual(["Keep Papa’s page", "Open Nani’s page"]);
    expect(document.activeElement).toBe(document.getElementById("page-h"));
    expect(document.getElementById("which")!.textContent).toMatch(/9 rounds since .+No rounds yet.+this device forgets the one it has\. To come back to it, you need its invite\./);
    expect([kept(), location.hash]).toEqual([[PAPA, true], ""]);
    await press(button("Keep Papa’s page"));
    await opened("Papa");
    expect([kept(), heldInvite(), gets(calls)]).toEqual([[PAPA, true], null, "NP"]);
  });

  it("the other one opens when it's chosen; only then does the old key go, and rounds that waited still reach their own page", async () => {
    up = false;
    keepUnsent([rounds[0]], "Papa");
    const calls = serve({ "POST /me/import": () => { throw new TypeError("offline"); } });
    up = true;
    go("#k=" + NANI);
    render(<Family />);
    await asked("This device already has Papa’s page");
    await press(button("Open Nani’s page"));
    await opened();
    expect(kept()).toEqual([NANI, false]);
    expect(readUnsent().map((u) => u.auth)).toEqual([PAPA]);
    expect(gets(calls)).toBe("NP");
  });

  it("tells two pages with one name apart", async () => {
    pages[NANI] = meOf([], { patient: { name: "papa " } });
    serve();
    go("#k=" + NANI);
    render(<Family />);
    await asked("This device already has Papa’s page");
    expect(screen.getByText("The link you opened is for another page, also called papa .")).toBeTruthy();
    expect(buttons()).toEqual(["Keep the page that’s here", "Open the other page"]);
    expect(document.getElementById("which")!.textContent).toMatch(/9 rounds since .+No rounds yet/);
  });

  it("a link that doesn't work says so, and changes nothing", async () => {
    up = false;
    keepUnsent([rounds[0]], "Papa");
    serve({ "POST /me/import": () => { throw new TypeError("offline"); } });
    up = true;
    go("#k=" + DEAD);
    render(<Family />);
    await asked("That link doesn’t work any more");
    expect(screen.getByText("Ask for a new one. Nothing has changed on this device.")).toBeTruthy();
    expect([kept(), readUnsent().length]).toEqual([[PAPA, true], 1]);
    await press(button("Open Papa’s page"));
    await opened("Papa");
  });

  it("isn't lost when Purna can't be reached: it can be tried again, now or after the page is opened anew", async () => {
    up = false;
    serve();
    go("#k=" + NANI);
    const first = render(<Family />);
    await asked("We can’t reach Purna just now");
    expect(buttons()).toEqual(["Try again", "Keep the page that’s here"]);
    expect(kept()).toEqual([PAPA, true]);
    first.unmount();
    render(<Family />);
    await asked("We can’t reach Purna just now");
    up = true;
    await press(button("Try again"));
    await asked("This device already has Papa’s page");
  });

  it("isn't taken for a page when the answer makes no sense", async () => {
    serve({ "GET /me": (c) => (c.auth === `Bearer ${NANI}` ? new Response("<html>Sign in to the Wi-Fi</html>") : json(papa)) });
    go("#k=" + NANI);
    render(<Family />);
    await asked("We can’t reach Purna just now");
    expect(buttons()).toEqual(["Try again", "Keep Papa’s page"]);
    expect(kept()).toEqual([PAPA, true]);
  });

  it("comes first when the page that was here doesn't open any more", async () => {
    pages = { [NANI]: nani };
    serve();
    go("#k=" + NANI);
    render(<Family />);
    await asked("The page on this device doesn’t open any more");
    expect(buttons()).toEqual(["Open Nani’s page", "Not now"]);
    expect(kept()).toEqual([PAPA, true]);
    await press(button("Not now"));
    await asked("Your page didn’t open");
    expect(kept()).toEqual([PAPA, true]);
  });

  it("opens for this visit when there's no room for its key, and the old one stays", async () => {
    serve();
    go("#k=" + NANI);
    render(<Family />);
    await asked("This device already has Papa’s page");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    await press(button("Open Nani’s page"));
    await opened();
    expect(document.getElementById("unkept")).not.toBeNull();
    expect(kept()).toEqual([PAPA, true]);
  });

  it("one for the same page just opens it, and one pasted over the page's own address is asked about too", async () => {
    const calls = serve();
    go("#k=" + PAPA);
    render(<Family />);
    await opened("Papa");
    expect([gets(calls), heldInvite()]).toEqual(["P", null]);
    await act(async () => { location.hash = "#k=" + NANI; await new Promise((ok) => setTimeout(ok, 20)); });
    await asked("This device already has Papa’s page");
    expect(location.hash).toBe("");
  });
});

describe("a link on a device with a page of its own", () => {
  it("asks, and that page stays on the device whichever is chosen", async () => {
    startOwn("Dada");
    answer("POST", "/me/import", { session: rounds[0] });
    const calls = serve(), was = Object.entries(localStorage).filter(([k]) => k.startsWith("purna.own"));
    go("#k=" + NANI);
    render(<Family />);
    await asked("This device already has Dada’s page");
    expect(document.getElementById("which")!.textContent).toContain("One round so far.");
    expect(document.getElementById("which")!.textContent).toContain("this one stays on the device");
    await press(button("Open Nani’s page"));
    await opened();
    expect(Object.entries(localStorage).filter(([k]) => k.startsWith("purna.own"))).toEqual(was);
    await press(tabLink("Family"));
    fireEvent.click(button("Sign out on this device"));
    expect(await screen.findByRole("heading", { name: "Dada’s page is on this device" })).toBeTruthy();
    expect(calls.every((c) => c.auth === `Bearer ${NANI}`)).toBe(true);
  });

  it("also when another page was open there last, and keeping it opens it", async () => {
    startOwn("Dada");
    localStorage.removeItem("purna.familyKey");
    serve();
    go("#k=" + DEAD);
    render(<Family />);
    await asked("That link doesn’t work any more");
    await press(button("Open Dada’s page"));
    await opened("Dada");
    expect(getKey()).toBe(HERE);
  });
});

/** Where a page sends the browser. jsdom can't go anywhere. */
const went = vi.fn();
function watchLocation() {
  const real = window.location;
  went.mockReset();
  vi.stubGlobal("location", { get hash() { return real.hash; }, get pathname() { return real.pathname; }, get search() { return real.search; }, get origin() { return real.origin; }, replace: went, reload: () => went("again") });
}

describe("the page an invite comes through (/join)", () => {
  const join = (hash: string) => { history.replaceState(null, "", "/join" + hash); watchLocation(); render(<Join />); };
  it("hands the key on without writing over the one that's here", () => {
    setKey(PAPA);
    join("#k=" + NANI);
    expect(went.mock.calls).toEqual([["/family"]]);
    expect([getKey(), heldInvite()]).toEqual([PAPA, NANI]);
  });
  it("sends it along in the address when this browser keeps nothing, and says when there is none", async () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("blocked", "SecurityError"); });
    join("#k=" + NANI);
    expect(went.mock.calls).toEqual([["/family#k=" + NANI]]);
    blocked.mockRestore();
    vi.unstubAllGlobals();
    join("");
    expect(went).not.toHaveBeenCalled();
    await waitFor(() => expect(document.querySelectorAll("#out h1")[1].textContent).toBe("This invite link is missing its key."));
  });
  it("is there at once on a device that reads Purna in another language, and not after two seconds of an empty page", () => {
    document.documentElement.setAttribute("data-wait", "");                                 // as public/theme.js leaves it
    join("");
    expect(document.documentElement.hasAttribute("data-wait")).toBe(false);
  });
});

describe("a key the server says it doesn't know", () => {
  beforeEach(() => { setKey(PAPA); localStorage.setItem("purna.here", JSON.stringify({ of: PAPA.slice(0, 8), links: { sh_1: "T".repeat(43) } })); });
  const all = () => [getKey(), localStorage.getItem("purna.here")?.includes("TTT") ?? false, readUnsent().length];

  it("stays, with the therapist's links and the rounds that waited, and trying again brings everything back", async () => {
    keepUnsent([rounds[0], rounds[1]], "Papa");
    pages = {};
    const calls = serve(), sent = () => calls.filter((c) => c.path === "/me/import").length;
    render(<Family />);
    await asked("Your page didn’t open");
    expect(document.getElementById("which")!.textContent).toMatch(/That can be our mistake, so nothing here has been deleted\./);
    expect(buttons()).toEqual(["Try again", "Forget this page"]);
    expect([all(), sent()]).toEqual([[PAPA, true, 2], 2]);
    await act(async () => { window.dispatchEvent(new Event("online")); await new Promise((ok) => setTimeout(ok, 20)); });
    expect(sent()).toBe(2);                                                      // each is asked about once, until somebody tries again
    pages = { [PAPA]: papa };
    await press(button("Try again"));
    await opened("Papa");
    expect([all(), sent()]).toEqual([[PAPA, true, 0], 4]);
  });

  it("goes when somebody forgets the page, with everything that belonged to it", async () => {
    keepUnsent([rounds[0]], "Papa");
    pages = {};
    serve();
    render(<Family />);
    await asked("Your page didn’t open");
    await press(button("Forget this page"));
    expect(await screen.findByText(/^This family link isn’t valid any more\. Ask your family for a new invite link/)).toBeTruthy();
    expect(localStorage.length).toBe(0);
  });

  it("closes the page that was open, and keeps the key all the same", async () => {
    serve();
    render(<Family />);
    await opened("Papa");
    pages = {};
    const later = Date.now() + 120_000;
    vi.spyOn(Date, "now").mockReturnValue(later);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    await asked("Your page didn’t open");
    expect(all()).toEqual([PAPA, true, 0]);
  });
});

describe("a page that was signed out of, or deleted, somewhere else", () => {
  const elsewhere = (key: string) => act(async () => { window.dispatchEvent(new StorageEvent("storage", { key })); }), back = () => act(async () => { window.dispatchEvent(new Event("pageshow")); });
  const played = () => sessionStorage.getItem("purna.played");

  it("starts again in another tab, and when Back brings it out of the browser's memory", async () => {
    setKey(PAPA);
    sessionStorage.setItem("purna.played", JSON.stringify([rounds[0]]));
    serve();
    render(<Family />);
    await opened("Papa");
    watchLocation();
    await elsewhere("purna.lang");
    await back();
    expect([went.mock.calls, played() === null]).toEqual([[], false]);
    localStorage.removeItem("purna.familyKey");
    await elsewhere("purna.familyKey");
    expect([went.mock.calls, played()]).toEqual([[["again"]], null]);
    await back();
    expect(went).toHaveBeenCalledTimes(2);
  });

  it("starts again when another page took its place, but not when this browser never kept its key", async () => {
    setKey(PAPA);
    serve();
    const first = render(<Family />);
    await opened("Papa");
    watchLocation();
    setKey(NANI);
    await elsewhere("purna.familyKey");
    expect(went.mock.calls).toEqual([["again"]]);
    first.unmount();
    vi.unstubAllGlobals();

    localStorage.clear();
    serve();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    go("#k=" + NANI);
    render(<Family />);
    await opened();
    watchLocation();
    await elsewhere("purna.lang");
    await back();
    expect(went).not.toHaveBeenCalled();
  });

  it("takes the rounds played in this tab with it, and the name in the tab's title", async () => {
    setKey(PAPA);
    document.title = "Your family’s page: Purna";
    sessionStorage.setItem("purna.played", JSON.stringify([rounds[0]]));
    serve();
    go("#family");
    render(<Family />);
    fireEvent.click(await screen.findByRole("button", { name: "Sign out on this device" }));
    // One of them isn't saved. That's said first, and staying changes nothing.
    const ask = await screen.findByRole("dialog", { name: "Sign out on this device" });
    expect(ask.textContent).toContain("One round here isn’t on the page yet. Signing out takes it off this device.");
    fireEvent.click(within(ask).getByRole("button", { name: "Cancel" }));
    expect([screen.queryByRole("dialog"), getKey(), played()?.includes(rounds[0].sessionId)]).toEqual([null, PAPA, true]);
    fireEvent.click(screen.getByRole("button", { name: "Sign out on this device" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Sign out on this device" }));
    expect(await screen.findByText(/^Signed out on this device/)).toBeTruthy();
    expect([played(), document.title]).toEqual([null, "Your family’s page: Purna"]);
  });

  it("asks nothing when every round is on the page, and counts one that waits for the internet once", async () => {
    setKey(PAPA);
    sessionStorage.setItem("purna.played", JSON.stringify([rounds[0]]));
    sessionStorage.setItem("purna.saved", JSON.stringify([rounds[0].sessionId]));
    serve();
    go("#family");
    const first = render(<Family />);
    fireEvent.click(await screen.findByRole("button", { name: "Sign out on this device" }));
    expect(await screen.findByText(/^Signed out on this device/)).toBeTruthy();
    first.unmount();
    setKey(PAPA);
    keepUnsent([rounds[0]], "Papa");
    sessionStorage.setItem("purna.played", JSON.stringify([rounds[0]]));
    vi.stubGlobal("fetch", async () => { throw new TypeError("Failed to fetch"); });
    render(<Family />);
    fireEvent.click(await screen.findByRole("button", { name: "Sign out on this device" }));
    expect((await screen.findByRole("dialog")).textContent).toContain("One round here isn’t on the page yet.");
  });

  it("isn't left on the therapist's page of this device either, nor are the rounds of this tab", async () => {
    startOwn("Dada");
    history.replaceState(null, "", "/doctor#here");
    const first = render(<Doctor />);
    await screen.findByRole("heading", { level: 1, name: "Dada: Purna practice" });
    watchLocation();
    await back();
    expect(went).not.toHaveBeenCalled();
    answer("DELETE", "/me", { confirm: "Dada" });
    await elsewhere("purna.own");
    startOwn("Nani");                                                            // the next person on a clinic's tablet
    await back();
    expect(went.mock.calls).toEqual([["again"], ["again"]]);
    first.unmount();
    vi.unstubAllGlobals();

    sessionStorage.setItem("purna.played", JSON.stringify([rounds[0]]));
    history.replaceState(null, "", "/doctor#played");
    render(<Doctor />);
    await screen.findByRole("heading", { level: 1, name: "You: Purna practice" });
    watchLocation();
    await back();
    sessionStorage.removeItem("purna.played");
    await back();
    expect(went.mock.calls).toEqual([["again"]]);
  });
});

describe("a page made on a browser that keeps nothing", () => {
  it("still opens in this tab, and says how to save the only key there is", async () => {
    const MADE = "M".repeat(43), set = Storage.prototype.setItem;
    pages[MADE] = meOf([rounds[0]], { patient: { name: "Dad" } });
    serve({ "POST /sessions": () => json({ pairCode: "PETAL-7K3P" }, 201), "POST /pair": () => json({ familyKey: MADE, patient: { name: "Dad" } }) });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k: string, v: string) { if (this === localStorage) throw new DOMException("full", "QuotaExceededError"); set.call(this, k, v); });
    const card = render(<SaveCard session={rounds[0]} t={PLAY.en} />);
    fireEvent.change(screen.getByLabelText(PLAY.en.saveName), { target: { value: "Dad" } });
    await press(button(PLAY.en.keep));
    expect(await screen.findByText(PLAY.en.saved("Dad"))).toBeTruthy();
    card.unmount();
    render(<Family />);
    await opened("Dad");
    expect(document.getElementById("unkept")!.textContent).toMatch(/^This browser won’t remember this page\./);
  });
});

describe("a page made for rounds that waited", () => {
  const MADE = "M".repeat(43), here = () => new Promise((ok) => setTimeout(ok, 20));
  it("never takes the place of one that's opened while it's being made, and isn't lost either", async () => {
    keepUnsent([rounds[0]], "Dad");
    keepUnsent([rounds[1]], "Dad");
    pages[MADE] = meOf([rounds[0]], { patient: { name: "Dad" } });
    const calls = serve({ "POST /sessions": () => json({ pairCode: "PETAL-7K3P" }, 201), "POST /pair": async () => { setKey(PAPA); await here(); return json({ familyKey: MADE, patient: { name: "Dad" } }); } });
    await sendUnsent();
    expect([getKey(), heldInvite(), readUnsent()]).toEqual([PAPA, MADE, []]);
    expect(calls.filter((c) => c.path === "/me/import").map((c) => c.auth)).toEqual([`Bearer ${MADE}`]);    // the second round follows the first
    render(<Family />);
    await asked("This device already has Papa’s page");
    await press(button("Open Dad’s page"));
    await opened("Dad");
  });

  it("opens by itself, so nobody types another code over its only key", async () => {
    up = false;
    keepUnsent([rounds[0]], "Dad");
    pages[MADE] = meOf([rounds[0]], { patient: { name: "Dad" } });
    serve({ "POST /sessions": () => { if (!up) throw new TypeError("offline"); return json({ pairCode: "PETAL-7K3P" }, 201); }, "POST /pair": () => json({ familyKey: MADE, patient: { name: "Dad" } }) });
    render(<Family />);
    await act(here);
    expect(screen.getByLabelText("Code")).toBeTruthy();
    up = true;
    await act(async () => { window.dispatchEvent(new Event("online")); });
    await opened("Dad");
    expect([getKey(), readUnsent()]).toEqual([MADE, []]);
  });
});
