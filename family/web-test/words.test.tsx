// Purna opens in English for everyone, and another language is one tap away. When someone asks for it, it says everything
// English says: the public pages, the family's page, a round, and a round in a headset.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { ALONG } from "@/lib/along-text";
import { foundWords, measuresIn, presetName, roundLines, STRINGS } from "@/lib/i18n";
import { browserLang, chosenLang, getLang, keepLinkLang, LANGS, saveLang } from "@/lib/lang";
import { PLAY } from "@/lib/play-text";
import { en, loadText } from "@/lib/site-text";
import type { SessionJson } from "@/lib/types";
import { XR } from "@/lib/xr-text";
import { Doctor } from "@/pages/Doctor";
import { Family } from "@/pages/Family";
import { Home } from "@/pages/Home";
import clinicJson from "../web/public/demo/clinic.json";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = demoJson as unknown as SessionJson[];
const show = () => render(<SiteProvider><Home /></SiteProvider>);
const footer = () => within(screen.getByRole("contentinfo"));

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
afterEach(() => { localStorage.clear(); sessionStorage.clear(); setReducedMotion(false); history.replaceState(null, "", "/"); document.documentElement.lang = "en"; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("one word for one thing", () => {
  it.each(LANGS.map((l) => l.code))("a round is finished in the same word on a screen and in a headset (%s)", (lang) => { expect(PLAY[lang].end).toBe(XR[lang].end); });
});

describe("where a saved round goes", () => {
  it.each(LANGS.map((l) => l.code))("is on the card that saves it, in a few short rows on a small phone, and on the home page (%s)", async (lang) => {
    const { goes, goesMore } = PLAY[lang];
    expect(goes).toContain("Purna");
    expect(`${goes} ${goesMore}`.length).toBeLessThan(145);
    expect((await loadText(lang)).text.faq.list.map((x) => x.a).filter((a) => /Purna/.test(a) && /server|servidor|serveur|सर्वर|સર્વર/.test(a))).toHaveLength(1);
  });
});

describe("choosing a language", () => {
  it("opens in English whatever the browser prefers, and puts that language next to it in the menu", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["pt-BR", "en"]);
    expect(getLang()).toBe("en");
    show();
    expect(screen.getByRole("heading", { level: 1, name: en.hero.lines[0] })).toBeTruthy();
    fireEvent.click(footer().getByRole("button", { name: "Language: English" }));
    const names = footer().getAllByRole("button").map((b) => b.getAttribute("data-lang")).filter(Boolean);
    expect(names).toEqual(["en", "pt", "es", "fr", "hi", "gu"]);
    expect(chosenLang()).toBeNull(); // looking at the menu isn't a choice
  });

  it("changes the page when someone picks one, and remembers it on this device", async () => {
    const { text } = await loadText("hi");
    show();
    fireEvent.click(footer().getByRole("button", { name: "Language: English" }));
    fireEvent.click(footer().getByRole("button", { name: /हिन्दी/ }));
    expect(await screen.findByRole("heading", { level: 1, name: text.hero.lines[0] })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("hi");
    await waitFor(() => expect(document.documentElement.lang).toBe("hi"));
    expect(footer().getByRole("button", { name: `${text.lang.button}: हिन्दी` })).toBeTruthy();
  });

  it("follows a link that asks for a language, and knows which ones it speaks", () => {
    history.replaceState(null, "", "/?lang=fr");
    expect(getLang()).toBe("fr");
    history.replaceState(null, "", "/?lang=xx");
    expect(getLang()).toBe("en");
    expect(browserLang(["en-GB", "hi"])).toBeNull();
    expect(browserLang(["hi-IN", "en"])).toBe("hi");
    expect(browserLang(["de-DE", "fr"])).toBe("fr");
    expect(browserLang(["de-DE"])).toBeNull();
  });

  it("keeps a link's language for the whole visit, and for good only where nobody has chosen one", () => {
    const go = (to: string) => { history.replaceState(null, "", to); keepLinkLang(); };
    go("/?lang=es");
    go("/play");
    expect(getLang()).toBe("es");
    expect(localStorage.getItem("purna.lang")).toBe("es");
    saveLang("en");
    go("/family");
    expect(getLang()).toBe("en");
    // Someone sends this English reader a French link: French for this visit, and their own choice is still there tomorrow.
    go("/science?lang=fr");
    go("/play");
    expect(getLang()).toBe("fr");
    expect(localStorage.getItem("purna.lang")).toBe("en");
    // Choosing from the menu counts for more than the link, so that leaves the address.
    go("/science?lang=fr&x=1#sources");
    saveLang("hi");
    expect(location.search + location.hash).toBe("?x=1#sources");
    expect(getLang()).toBe("hi");
  });
});

/** What each sentence needs to be said; the others take numbers. */
const NAME = [["Ana"]], SIDES = [["L"], ["R"]], NUMBERS = [[1, 1, 1, 1, 1], [3, 6, 5, 6, 2]];
const NEEDS: Record<string, unknown[][]> = {
  // the family's page
  "invite.h": NAME, "invite.b": NAME, "invite.bSame": NAME, "invite.stay": NAME, "invite.open": NAME, unkept: [["X", "Y"]],
  felt: [["fine"], ["tired"], ["dizzy"]], practiceOf: NAME, typeToConfirm: NAME, planSet: [["X", 4]], planStands: [["X", 4]], amount: [[10, 1], [15, 5], [20, 7]], trendAria: [[1, "50%", "50%", "100%", "100%"], [4, "17%", "83%", "100%", "100%"]],
  "week.days": [[1], [3], [7]], "week.before": [[1], [3]], "week.aria": [["", "X"], ["X", "Y"]],
  "rounds.since": [[1, "X"], [4, "X"]], "rounds.missed": SIDES, "rounds.band": NAME, "rounds.counts": [[5, 18, 14, 18, 3]],
  "rounds.change.all": SIDES, "rounds.change.same": SIDES, "rounds.change.more": SIDES, "rounds.change.less": SIDES, "rounds.why.all": NAME, "rounds.why.same": NAME, "rounds.why.more": NAME, "rounds.why.less": NAME, "rounds.mixedAt": [["Easy"]],
  "round.line": NAME, "therapist.readyB": [["X"]], "therapist.line": [["Ana", "X"]], "therapist.subject": NAME, "therapist.until": [["X"]], "therapist.askCopy": [[0], [1], [3], [5]], "family.line": NAME, "family.since": [["Ana", "X"]],
  // a round
  broken: SIDES, sound: SIDES, bell: SIDES, light: SIDES, chosen: [["X", 4]], minutesSet: [[1, 10, 1], [6, 15, 5], [12, 20, 7]], result: [[3, 4, 2, 4]], oneSide: [["L", 3], ["R", 1]], sideOther: SIDES, simple: [[0, false], [3, false], [8, true]], saveTo: NAME, saved: NAME, shareLine: [[null], ["Ana"]],
  // watching along
  lede: NAME, letters: NAME,
  // the public pages
  "people.body": [[{ emails: 200, countries: 26, repliers: 29, changes: 19 }]], "table.alt": [["X"]], "notify.done": [["X"]], "code.inviteB": [["X", "Y"]],
};
/** Every string, by its place, with the sentences said out loud. */
const said = (o: unknown, at = ""): [string, string][] => {
  if (typeof o === "string") return [[at, o]];
  if (typeof o === "function") return (NEEDS[at] ?? NUMBERS).map((a, i) => [`${at}(${i})`, String((o as (...x: unknown[]) => unknown)(...a))]);
  return o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => said(v, at ? `${at}.${k}` : k)) : [];
};
/** Words that are the same in more than one language, and names. */
const SAME = /^(Purna|Menu|Meta .*|Snap SPECS|Samsung Galaxy.XR|Tablet|Code|Pause|Papa|WhatsApp|E-?mail|Notes|Source|Contact|Message|Exemple|Total|Normal|100%|\d+)$/;

/** The emergency number, as each language says it. */
const NUMBER = { es: /número de emergencias/, fr: /numéro d’urgence/, pt: /número de emergência/, hi: /इमरजेंसी नंबर/, gu: /ઇમરજન્સી નંબર/ };
const PROMISE = { es: /no un dispositivo médico/, fr: /pas un dispositif médical/, pt: /não um dispositivo médico/, hi: /मेडिकल डिवाइस नहीं/, gu: /મેડિકલ ડિવાઇસ નથી/ };

describe.each(LANGS.filter((l) => l.code !== "en").map((l) => [l.english, l.code as "es"]))("%s", (_name, l) => {
  it.each([
    ["the public pages", async () => [en, (await loadText(l)).text] as const],
    ["the family's page", async () => [STRINGS.en, STRINGS[l]] as const],
    ["a round", async () => [PLAY.en, PLAY[l]] as const],
    ["a round in a headset", async () => [XR.en, XR[l]] as const],
    ["watching along", async () => [ALONG.en, ALONG[l]] as const],
  ])("says everything English says on %s", async (_where, get) => {
    const [a, b] = await get(), english = new Map(said(a)), theirs = said(b);
    expect(theirs.map(([k]) => k)).toEqual([...english.keys()]);
    expect(theirs.filter(([k, v]) => v === english.get(k) && !SAME.test(v)).map(([k, v]) => `${k}: ${v}`), "left in English").toEqual([]);
    for (const [k, v] of theirs) {
      expect(v.trim(), k).not.toBe("");
      expect(v, k).not.toMatch(/undefined|NaN|\[object|—|'/);
      if (/\(1\)$/.test(k) && NEEDS[k.slice(0, -3)] === SIDES) expect(v, `${k}: left and right`).not.toBe(theirs.find(([x]) => x === k.replace("(1)", "(0)"))![1]);
    }
  });

  it("keeps the promises that matter: not a medical device, and when to call for help", async () => {
    const { lang, text } = await loadText(l);
    expect(lang).toBe(l);
    expect(text.hero.honest).toMatch(PROMISE[l]);
    expect(text.footer.line).toMatch(PROMISE[l]);
    expect(text.footer.emergency.length).toBeGreaterThan(30);
    // Finding less, and no clear change on the side they miss: either can hide a new stroke.
    for (const why of ["less", "same"] as const) expect(STRINGS[l].rounds.why[why]("Ana"), why).toMatch(NUMBER[l]);
    expect(ALONG[l].well).toMatch(NUMBER[l]);
    expect(text.people.body({ emails: 200, countries: 26, repliers: 29, changes: 19 })).toMatch(/200[\s\S]*29[\s\S]*19/);
  });

  it("builds its sentences from a round's own numbers", () => {
    const s = demo[0], n = s.near, right = { ...s, settings: { ...s.settings, side: "R" as const }, head: { ...s.head, maxRightDeg: 31 } };
    for (const k of [n.leftHits, n.leftTotal, n.rightHits, n.rightTotal]) expect(foundWords(n, l)).toContain(String(k));
    expect(foundWords({ leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6 }, l)).toBe(STRINGS[l].allFound);
    for (const lines of [roundLines, measuresIn]) {
      const four = lines({ ...s, bisection: undefined, comfort: undefined, rest: undefined, near: { ...n, possibleSlips: 0 } }, l);
      expect(four).toHaveLength(4);
      expect(lines(right, l)[3].value).toMatch(/31/);
      expect(lines({ ...s, comfort: "dizzy" }, l).pop()!.value).toBe(STRINGS[l].felt("dizzy"));
    }
    expect(measuresIn({ ...s, bisection: { lines: [], meanDevPct: 18.2 }, rest: { pauses: 2, pausedS: 41.6 }, hand: { asked: 3, waitedS: 14.4 } }, l).map((x) => x.value).join(" ")).toMatch(/18[\s\S]*42[\s\S]*3[\s\S]*14/);
    expect(new Set(["easy", "standard", "hard"].map((p) => presetName(p, l))).size).toBe(3);
  });

  it("shows the family's page in it, and leaves the therapist's in English", async () => {
    localStorage.setItem("purna.lang", l);
    history.replaceState(null, "", "/family#example");
    const { unmount } = render(<SiteProvider><Family /></SiteProvider>);
    expect(await screen.findByRole("heading", { level: 1, name: STRINGS[l].practiceOf(STRINGS[l].exampleName) }, { timeout: 6000 })).toBeTruthy();
    expect(document.documentElement.lang).toBe(l);
    fireEvent.click(screen.getAllByRole("link", { name: STRINGS[l].tabs.rounds })[0]);
    expect(await screen.findByRole("heading", { name: STRINGS[l].rounds.gardenH })).toBeTruthy();
    unmount();
    history.replaceState(null, "", "/doctor#demo/papa");
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(clinicJson), { status: 200 }));
    render(<Doctor />);
    expect(await screen.findByRole("heading", { name: "What the rounds show" })).toBeTruthy();
  });
});
