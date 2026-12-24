import { expect, type APIRequestContext, type Page } from "@playwright/test";
import demo from "../web/public/demo/sessions.json" with { type: "json" };

export function deviceId(): string {
  return Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
}

/** Sends the demo sessions from one new pair of glasses; returns the pairing code. */
export async function sendDemoSessions(request: APIRequestContext): Promise<string> {
  const dev = deviceId();
  let code = "";
  for (const s of [...demo].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    const session = { ...s, sessionId: s.sessionId + "_" + dev.slice(0, 6) };
    const r = await request.post("/api/v1/sessions", { data: { deviceId: dev, session } });
    expect(r.status()).toBe(201);
    code = (await r.json()).pairCode ?? code;
  }
  expect(code).toMatch(/^\w{3} \w{3}$/);
  return code;
}

/** What Firefox writes down when a page is left while it was still fetching a font for it, or something for the 3D table (three.js
 *  passes that on as a stream). The next page fetches it again. */
const LEFT_BEHIND = /downloadable font: download failed .*status=2152398850|Failed to read data from the ReadableStream: “TypeError: Error in input stream”/;
/** What Safari's engine writes down, or throws, when a page is left while it was still fetching one of its own files. "Access
 *  control" can't be the reason: sounds, pictures and what was made in the page all come from the same address. */
export const CUT_OFF = /^(Fetch API cannot load https?: ?\/{1,2}localhost:\d+\/(assets|media|voice)\/\S+|Cannot load blob: ?\S+) due to access control checks\.$/;
/** What Safari's engine writes down about its own player's buttons, which nobody sees, when a page plays a recording. */
const OWN_PLAYER = /^Button failed to load, iconName = /;

/** Fails the test on any console error or uncaught exception (CSP violations show up as console errors), and when the graphics
 *  card refuses something: Chrome only warns about that, and what should have been drawn is simply missing. */
export function watchConsole(page: Page, given: RegExp[] = []): string[] {
  const problems: string[] = [], allow = [LEFT_BEHIND, CUT_OFF, OWN_PLAYER, ...given];
  page.on("console", (m) => {
    if ((m.type() === "error" || /WebGL: INVALID_/.test(m.text())) && !allow.some((re) => re.test(m.text()))) problems.push(m.text());
  });
  page.on("pageerror", (e) => { if (!CUT_OFF.test(String(e))) problems.push(String(e)); });
  return problems;
}

/** Sends the demo sessions and pairs them, as the family would; returns the family key. */
export async function pairFamily(request: APIRequestContext, name: string): Promise<string> {
  const code = await sendDemoSessions(request);
  const r = await request.post("/api/v1/pair", { data: { code, name } });
  expect(r.status()).toBe(200);
  return (await r.json()).familyKey as string;
}

/** Goes to a tab of the family's page: along the bottom on a phone, in the top bar on a wide screen. */
export async function familyTab(page: Page, name: "Today" | "Rounds" | "Therapist" | "Family"): Promise<void> {
  await page.locator("nav:visible").getByRole("link", { name: new RegExp(`^${name}`) }).click();
  await expect(page.locator("#tab-h")).toBeFocused();
}

/** Makes the therapist's link on the family's page, as the family would, for a week; returns it. */
export async function therapistLink(page: Page): Promise<URL> {
  await familyTab(page, "Therapist");
  await page.getByRole("button", { name: "Make a link" }).click();
  await expect(page.locator("#share-new .linkbox")).toHaveText(/\/doctor#t=[A-Za-z0-9_-]{43}$/);
  return new URL((await page.locator("#share-new .linkbox").textContent())!);
}

/** Opens Settings on /play, or sets it before the page loads: the same thing a therapist's choices leave on the device. */
export async function openSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
}
export async function keepSettings(page: Page, settings: Record<string, unknown>): Promise<void> {
  await page.addInitScript((s) => { if (!localStorage.getItem("purna.settings")) localStorage.setItem("purna.settings", s); }, JSON.stringify({ practice: false, ...settings }));
}

/** Whole ones on the flat drawing that are in view and still dark. */
export const dark = (page: Page) => page.locator('#play-table [role=button][tabindex="0"][aria-label="Whole"]');
/** One of them. Every round has a new table, and on one in a hundred there's hardly a whole one in the middle: then the view goes to
 *  the left until there is, as somebody would who's looking. */
export async function darkInView(page: Page) {
  for (let i = 0; i < 6 && (await dark(page).count()) === 0; i++) await page.locator("#look-left").click();
  return dark(page).first();
}
/** Lights them with the keyboard until so many are lit, and looks further to the left when there's nothing left where it looks. */
export async function lightSome(page: Page, many: number): Promise<void> {
  const table = page.locator("#play-table"), lit = async () => Number(await table.getAttribute("data-lit"));
  for (let i = 1; i <= 72 && (await lit()) < many; i++) {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    if (i % 12 === 0) for (let k = 0; k < 4; k++) await page.keyboard.press("ArrowLeft");
  }
  expect(await lit()).toBeGreaterThanOrEqual(many);
}

/** Finds one, if nothing has been found yet (an empty round has nothing to keep), then pauses the round, finishes it there,
 *  and answers how it felt. After Another round "fine" sets the next table, and "enough" ends the sitting. */
export async function finishRound(page: Page, felt: "fine" | "tired" | "dizzy" | "enough" = "fine"): Promise<void> {
  const table = page.locator("#play-table");
  for (let i = 0; i < 16 && (await table.getAttribute("data-lit")) === "0"; i++) { await table.focus(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); }
  await page.locator("#play-pause").click();
  await page.locator("#play-finish").click();
  await expect(page.locator("#feel-h")).toBeFocused();
  await page.locator(felt === "enough" ? "#feel-enough" : `#comfort-${felt}`).click();
}

/** Presses the one button after a round. What Save does, and the name it asks for, come with it. */
export async function keepIt(page: Page): Promise<void> {
  await page.getByRole("button", { name: /^Keep this (flower|round)$/ }).click();
  await expect(page.locator("#save-h")).toBeFocused();
}

/** Run in the page: the words in view that something else covers, or that begin or end outside the screen. */
export function covered(): string[] {
  const found = new Set<string>(), words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const up = (el: Element | null, is: (e: Element, s: CSSStyleDeclaration) => boolean): Element | null => { for (; el && el !== document.documentElement; el = el.parentElement) if (is(el, getComputedStyle(el))) return el; return null; };
  for (let n = words.nextNode() as Text | null; n; n = words.nextNode() as Text | null) {
    const said = n.data.trim(), el = n.parentElement!;
    if (said.length < 2 || el.closest("[aria-hidden=true], [inert], option, script, style, noscript") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (getComputedStyle(el).pointerEvents === "none") continue;                                                                       // the browser can't say what lies over words that let a press through
    if (up(el, (e, s) => s.clipPath !== "none" || (s.position === "absolute" && e.getBoundingClientRect().width <= 1))) continue;      // for screen readers only
    const whole = document.createRange();
    whole.selectNodeContents(n);
    const strip = up(el, (_, s) => /auto|scroll/.test(s.overflowX))?.getBoundingClientRect();
    for (const b of whole.getClientRects()) {
      if (b.width < 6 || b.height < 6) continue;
      if ((b.right > innerWidth + 1 || b.left < -1) && !up(el, (_, s) => /auto|scroll|hidden|clip/.test(s.overflowX))) found.add(`off the screen: "${said.slice(0, 60)}"`);
      const y = b.top + b.height / 2;
      if (y < 0 || y > innerHeight) continue;
      for (const at of [0.15, 0.5, 0.85]) {
        const x = b.left + b.width * at, top = x > 0 && x < innerWidth ? document.elementFromPoint(x, y) : null;
        if (strip && (x < strip.left || x > strip.right)) continue;                                                                    // further along a strip that slides, not under what's beside it
        if (!top || top.contains(el) || el.contains(top) || el.closest("a, button, label, summary")?.contains(top)) continue;
        // In a drawing what comes first lies underneath: a number's own disc doesn't cover it, though Safari's engine finds the disc there.
        if (el instanceof SVGElement && top instanceof SVGElement && el.ownerSVGElement === top.ownerSVGElement && top.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) continue;
        const bar = up(top, (_, s) => /fixed|sticky/.test(s.position));
        if (!bar || bar.contains(el)) found.add(`"${said.slice(0, 60)}" is under <${top.tagName.toLowerCase()}${top.id ? ` id=${top.id}` : ""}>`);
      }
    }
  }
  return [...found];
}

/** Shares the sitting on this page, and gives back the letters it shows. */
export async function shareAlong(page: Page): Promise<string> {
  await page.locator("#along-open").click();
  const letters = (await page.locator("#along-letters").innerText()).replace(/\s/g, "");
  expect(letters).toMatch(/^[A-HJKMNP-Z]{6}$/);
  await expect(page.locator("#along-card")).toContainText("Nobody is watching yet.");
  return letters;
}
