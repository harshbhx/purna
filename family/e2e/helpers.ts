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
  expect(code).toMatch(/^PETAL-/);
  return code;
}

/** What Firefox writes down when a page is left while it was still fetching a font for it. The next page fetches it again. */
const LEFT_BEHIND = /downloadable font: download failed .*status=2152398850/;

/** Fails the test on any console error or uncaught exception (CSP violations show up as console errors), and when the graphics
 *  card refuses something: Chrome only warns about that, and what should have been drawn is simply missing. */
export function watchConsole(page: Page, given: RegExp[] = []): string[] {
  const problems: string[] = [], allow = [LEFT_BEHIND, ...given];
  page.on("console", (m) => {
    if ((m.type() === "error" || /WebGL: INVALID_/.test(m.text())) && !allow.some((re) => re.test(m.text()))) problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(String(e)));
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

/** Makes the therapist's 7-day link on the family's page, as the family would; returns it. */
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

/** Finds one, if nothing has been found yet (an empty round has nothing to keep), then pauses the round, finishes it there,
 *  and answers how it felt. */
export async function finishRound(page: Page, felt: "fine" | "tired" | "dizzy" = "fine"): Promise<void> {
  const table = page.locator("#play-table");
  for (let i = 0; i < 16 && (await table.getAttribute("data-lit")) === "0"; i++) { await table.focus(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); }
  await page.locator("#play-pause").click();
  await page.locator("#play-finish").click();
  await expect(page.locator("#feel-h")).toBeFocused();
  await page.locator(`#comfort-${felt}`).click();
}
