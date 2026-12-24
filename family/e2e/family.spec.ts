import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./test";
import { readFileSync } from "node:fs";
import checks from "../web/public/demo/checks.json" with { type: "json" };
import { familyTab, pairFamily, sendDemoSessions, therapistLink, watchConsole } from "./helpers";

const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } });
const spill = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("the whole family loop: pair, see, notice, share with the therapist, get a note back, delete everything", async ({ page, browser, request }) => {
  test.setTimeout(90_000);
  const problems = watchConsole(page);
  const code = await sendDemoSessions(request);

  // Pair, typing the code loosely as a parent would.
  await page.goto("/family");
  await page.getByLabel("Code", { exact: true }).fill(code.toLowerCase().replace("-", " "));
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "Open the page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Papa’s practice" })).toBeVisible();
  await expect(page.locator("#week [data-day]")).toHaveCount(7);
  await expect(page.locator("#latest .latest-round")).toHaveCount(1);
  await expect(page.locator("#demo-badge")).toHaveCount(0);

  // What they noticed is saved as it's tapped, and still there after a reload.
  await page.getByRole("button", { name: "Left food on one side" }).click();
  await page.getByRole("button", { name: "Missed pills" }).click();
  await expect(page.locator("#noticed-said")).toHaveText("Saved.");
  await page.reload();
  await expect(page.getByRole("button", { name: "Missed pills" })).toHaveAttribute("aria-pressed", "true");

  // The garden, and a round out of it.
  await familyTab(page, "Rounds");
  await expect(page.locator("#garden .session-card")).toHaveCount(9);
  await expect(page.locator("#change")).toContainText("Finding more on the left than at the start.");
  await page.locator("#garden .session-card").first().click();
  await expect(page.getByRole("dialog").locator(".measure").nth(4)).toBeVisible(); // four lines, plus how it felt
  await expect(page.getByRole("dialog").locator("#detail-replay [role=img]")).toBeVisible();
  await page.locator("#round-scroll").evaluate((e) => e.scrollTo(0, e.scrollHeight));      // down here the page is light, and the white cross needs something of its own to stand on
  expect(await page.getByRole("dialog").getByRole("button", { name: "Close" }).evaluate((b) => getComputedStyle(b).backgroundColor)).toMatch(/^rgb\(/);
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/#rounds$/);

  // The therapist opens the link in a separate browser, and sees what the family noticed.
  const link = await therapistLink(page), token = link.hash.slice(3);
  await expect(page.getByRole("img", { name: "A square code that opens the therapist’s link" })).toBeVisible();
  const theirs = await browser.newContext(), doctor = await theirs.newPage();
  await doctor.goto(link.pathname + link.hash);
  await expect(doctor.locator("body")).toContainText("Papa");
  expect(doctor.url()).not.toContain("#t=");
  const seen = await (await request.get("/api/v1/doctor", bearer(token))).json();
  expect(seen.sessions).toHaveLength(9);
  expect(seen.noticed.map((d: { kinds: string[] }) => d.kinds)).toEqual([["plate", "pills"]]);
  expect((await request.post("/api/v1/doctor/notes", { ...bearer(token), data: { text: "Good effort. Two rounds on Friday." } })).status()).toBe(201);
  await theirs.close();

  await page.reload();
  await expect(page.locator("#notes .note")).toContainText("Two rounds on Friday.");
  await expect(page.locator("#share-new .linkbox")).toHaveText(link.href);        // still here to show at the appointment
  await familyTab(page, "Today");
  await expect(page.locator("#new-note")).toContainText("Two rounds on Friday.");

  // Delete everything; the therapist's link dies with it.
  await familyTab(page, "Family");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByLabel("Type “Papa” to confirm").fill("papa");
  await page.getByRole("dialog").getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("Everything is deleted.")).toBeVisible();
  await expect(page.getByLabel("Code", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  expect((await request.get("/api/v1/doctor", bearer(token))).status()).toBe(410);
  expect(problems).toEqual([]);
});

test("an invite link signs a sibling in on another device", async ({ page, browser, request }) => {
  const key = await pairFamily(request, "Nani");
  await page.goto("/join#k=" + key);
  await familyTab(page, "Family");
  await page.getByRole("button", { name: "Show the invite" }).click();
  await expect(page.locator("#invite-link .linkbox")).toHaveText(new RegExp(`/join#k=${key}$`));
  const invite = new URL((await page.locator("#invite-link .linkbox").textContent())!);
  const sibling = await (await browser.newContext()).newPage();
  await sibling.goto(invite.pathname + invite.hash);
  await expect(sibling.getByRole("heading", { level: 1, name: "Nani’s practice" })).toBeVisible();
  expect(sibling.url()).not.toContain("#k=");
  await sibling.context().close();
});

test("a tap made offline isn't lost: it stays on the device and goes out when the connection is back", async ({ page, context, request, browserName }) => {
  const key = await pairFamily(request, "Ba");
  await page.goto("/join#k=" + key);
  await expect(page.getByRole("heading", { level: 1, name: "Ba’s practice" })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Missed words when reading" }).click();
  await expect(page.locator("#noticed-said")).toContainText("Kept on this device for now.");
  await expect(page.getByRole("button", { name: "Missed words when reading" })).toHaveAttribute("aria-pressed", "true");
  await context.setOffline(false);
  if (browserName === "firefox") await page.evaluate(() => { dispatchEvent(new Event("online")); });      // it says so itself, only not when a test does this
  await expect(page.locator("#noticed-said")).toHaveText("Saved.");
  const me = await (await request.get("/api/v1/me", bearer(key))).json();
  expect(me.noticed.map((d: { kinds: string[] }) => d.kinds)).toEqual([["reading"]]);
});

test("the reminder and the downloads are files made on the device", async ({ page, request }) => {
  const key = await pairFamily(request, "Papa"), problems = watchConsole(page);
  await page.goto("/join#k=" + key);
  await familyTab(page, "Family");
  const file = async (button: string) => { const got = page.waitForEvent("download"); await page.getByRole("button", { name: button }).click(); const d = await got; return { name: d.suggestedFilename(), text: readFileSync(await d.path(), "utf8") }; };
  const ics = await file("Add to my calendar");
  expect(ics.name).toBe("purna.ics");
  expect(ics.text).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR");
  const csv = await file("Spreadsheet (CSV)");
  expect(csv.name).toMatch(/^purna-papa-\d{4}-\d\d-\d\d\.csv$/);
  expect(csv.text.trimEnd().split("\r\n")).toHaveLength(10);
  const all = await file("Every detail (JSON)");
  expect(JSON.parse(all.text).rounds).toHaveLength(9);
  expect(problems).toEqual([]);
});

test("importing a Logger line adds the round to the garden", async ({ page, request }) => {
  const key = await pairFamily(request, "Papa");
  await page.goto("/join#k=" + key);
  const one = JSON.parse(readFileSync(new URL("../samples/09-healthy.json", import.meta.url), "utf8"));
  one.sessionId = "s_logger_" + Date.now().toString(36);
  one.startedAt = new Date(Date.now() + 400 * 86400000).toISOString(); // newer than every demo session
  await familyTab(page, "Family");
  await page.getByRole("button", { name: "Add a round by hand" }).click();
  await page.getByLabel("Session line").fill("12:01:03 PURNA_SESSION " + JSON.stringify(one));
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.locator("#import-msg")).toHaveText("Imported");
  await page.keyboard.press("Escape");
  await familyTab(page, "Rounds");
  await expect(page.locator("#garden .session-card")).toHaveCount(10);
  await page.locator("#garden .session-card").last().click();
  await page.getByRole("dialog").getByRole("button", { name: "Details for the therapist" }).click();
  await expect(page.getByRole("dialog")).toContainText(one.sessionId);
});

test("Back closes a round and goes back a tab; Enter opens a round and Escape gives the focus back", async ({ page, isMobile }) => {
  await page.goto("/family#example");
  await familyTab(page, "Rounds");
  const third = page.locator("#garden .session-card").nth(2);
  if (isMobile) await third.click();
  else { await third.focus(); await page.keyboard.press("Enter"); }
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL(/#example\/rounds\/s_/);
  if (isMobile) await page.goBack();
  else await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  if (!isMobile) await expect(third).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Papa’s practice" })).toBeVisible();
});

test("every tab fits a small phone: nothing spills, nothing is hard to read or to tap", async ({ page, request }) => {
  test.setTimeout(60_000);
  const key = await pairFamily(request, "Papa");
  for (const s of checks) expect((await request.post("/api/v1/me/import", { ...bearer(key), data: { session: { ...s, sessionId: `${s.sessionId}_${key.slice(0, 6)}` } } })).status()).toBe(201);
  await page.goto("/join#k=" + key);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const width of [320, 360, 768]) {
    await page.setViewportSize({ width, height: 780 });
    for (const tab of ["Rounds", "Therapist", "Family", "Today"] as const) {
      await familyTab(page, tab);
      expect(await spill(page), `${tab} at ${width}`).toBeLessThanOrEqual(0);
      const small = await page.evaluate(() => {
        const seen = (e: Element) => !e.closest(".sr-only") && e.getClientRects().length > 0, name = (e: Element) => (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30);
        const all = [...document.querySelectorAll("#dash *")].filter(seen);
        const text = all.filter((e) => !(e instanceof SVGElement) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 17);
        const taps = all.filter((e) => e.matches("a, button, label:has(input), input:not(.sr-only):not(.seg input)")).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 47.5; });
        return [...text.map((e) => `text: ${name(e)}`), ...taps.map((e) => `tap: ${name(e)}`)];
      });
      expect(small, `${tab} at ${width}`).toEqual([]);
    }
  }
});

test("whichever day it is, the picture of the day's small thing stands beside its words", async ({ page }) => {
  test.setTimeout(150_000);                                                 // thirty sizes to lay out, and Safari's engine takes its time
  await page.goto("/family#example");
  await expect(page.locator("#tip")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const seen = new Set<string>();
  for (let day = 0; day < 6; day++) {
    for (const width of [320, 360, 412, 700, 1280]) {
      await page.setViewportSize({ width, height: 780 });
      const { words, over } = await page.locator("#tip").evaluate((tip) => {
        const p = tip.querySelector("span[aria-hidden] > div, svg[viewBox='0 0 200 200']")!.getBoundingClientRect(), all = document.createTreeWalker(tip.querySelector("[aria-live]")!, NodeFilter.SHOW_TEXT), over: string[] = [];
        for (let n = all.nextNode() as Text | null; n; n = all.nextNode() as Text | null) {
          const r = document.createRange();
          r.selectNodeContents(n);
          if ([...r.getClientRects()].some((b) => b.right > p.left + 1 && b.left < p.right - 1 && b.bottom > p.top + 1 && b.top < p.bottom - 1)) over.push(n.data);
        }
        return { words: tip.querySelector("p")!.textContent!, over };
      });
      seen.add(words);
      expect(over, `${words} at ${width}`).toEqual([]);
    }
    await page.locator("#tip").getByRole("button", { name: "Another one" }).click();
  }
  expect(seen.size).toBe(6);
});

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility, ${scheme}`, () => {
    test.use({ colorScheme: scheme, contextOptions: { reducedMotion: "reduce" } });
    test("every tab and an open round pass axe", async ({ page }) => {
      test.setTimeout(60_000);
      const scan = async (what: string) => {
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect(r.violations.map((v) => `${what}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
      };
      await page.goto("/family#example");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await scan("Today");
      for (const tab of ["Rounds", "Therapist", "Family"] as const) { await familyTab(page, tab); await scan(tab); }
      await familyTab(page, "Rounds");
      await page.locator("#garden .session-card").nth(1).click();
      await page.getByRole("button", { name: "Details for the therapist" }).click();
      await scan("a round");
    });
  });
}
