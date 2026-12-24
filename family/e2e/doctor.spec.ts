// The therapist's side of a family's link: how long it lasts, the list it joins, the search, the printed report, bad links,
// and the example clinic.
import { expect, test, type APIRequestContext, type Page } from "./test";
import { familyTab, pairFamily, therapistLink, watchConsole } from "./helpers";

/** A family with nine rounds shares its page: the therapist's link. */
async function share(request: APIRequestContext, name: string): Promise<string> {
  const key = await pairFamily(request, name);
  const r = await request.post("/api/v1/me/shares", { headers: { authorization: `Bearer ${key}` }, data: { days: 7 } });
  expect(r.status()).toBe(201);
  return `/doctor#t=${(await r.json()).token}`;
}
const who = (page: Page, name: string) => expect(page.getByRole("heading", { level: 1, name: `${name}: Purna practice` })).toBeVisible();

test("a link gets another month, and stopping it ends it at once for the doctor", async ({ page, browser, request }) => {
  const key = await pairFamily(request, "Dada");
  await page.goto(`/join#k=${key}`);
  // What they noticed today goes along with the rounds.
  await page.getByRole("button", { name: "Missed pills" }).click();
  await expect(page.locator("#noticed-said")).toHaveText("Saved.");
  const link = await therapistLink(page);

  const ctx = await browser.newContext();
  const doctor = await ctx.newPage();
  const problems = watchConsole(doctor, [/status of 410/]);
  await doctor.goto(link.pathname + link.hash);
  await who(doctor, "Dada");
  // The link works for a week, and the page says until when.
  const until = doctor.getByText(/^This link works until/), week = await until.textContent();
  await expect(doctor.locator("#home-notes tr[data-kind=pills]")).toContainText("1 day");

  // A note goes back to them.
  await doctor.getByLabel("Add a note for the family").fill("Good effort. A round a day is plenty.");
  await doctor.getByRole("button", { name: "Save note" }).click();
  await expect(doctor.locator("#note-form").getByRole("status")).toContainText("Saved");
  await expect(doctor.locator("#notes-sent .note")).toContainText("A round a day is plenty.");
  await page.reload();
  await expect(page.locator("#notes .note")).toContainText("A round a day is plenty.");

  // A month more, and the therapist goes on with the link they have.
  await page.getByRole("button", { name: "One more month" }).click();
  await expect(page.getByText(/^It works until .* now\. The therapist can use the link they have\.$/)).toBeVisible();
  await doctor.reload();
  await who(doctor, "Dada");
  expect(await until.textContent()).not.toBe(week);

  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Stopped. That link no longer works.")).toBeVisible();

  await doctor.reload();
  await expect(doctor.getByRole("alert")).toHaveText("This link has stopped working.");
  await expect(doctor.locator("#table")).toHaveCount(0);
  // The name stays on the list, so next week's link has somewhere to go.
  await expect(doctor.getByRole("heading", { level: 1 })).toHaveText("Dada");
  expect(problems).toEqual([]);
  await ctx.close();
});

test("two families' links make a list, kept in this browser alone, and next week's link finds the same person", async ({ page, request, isMobile }) => {
  const problems = watchConsole(page);
  const nana = await pairFamily(request, "Nana"), auth = { authorization: `Bearer ${nana}` };
  const link = async () => `/doctor#t=${(await (await request.post("/api/v1/me/shares", { headers: auth, data: { days: 7 } })).json()).token}`;
  await page.goto(await share(request, "Mummy"));
  await who(page, "Mummy");
  await page.goto("about:blank");
  await page.goto(await link());
  await who(page, "Nana");
  expect(page.url()).toMatch(/\/doctor#p\/[a-z0-9]{6}$/);
  // On a phone the list is a screen of its own; on a computer it stands beside the page.
  const list = page.locator(".people");
  if (isMobile) await page.getByRole("button", { name: "Everyone on your list" }).click();
  await expect(list.getByRole("button", { name: /^(Mummy|Nana)/ })).toHaveCount(2);
  await expect(list.getByRole("button", { name: /^Mummy/ })).toContainText("Practised on");

  await list.getByRole("button", { name: "Rename or remove Nana" }).click();
  await page.getByLabel("What you call them").fill("Mrs C, bed 4");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(list.getByRole("button", { name: /^Mrs C, bed 4/ })).toBeVisible();
  // By the names of what's kept. (In the keys themselves any three letters can come up.)
  const names = new Set<string>();
  JSON.parse(await page.evaluate(() => localStorage.getItem("purna.clinic")!), (name: string, v: unknown) => { names.add(name); return v; });
  for (const gone of ["sessionId", "startedAt", "Hits", "coc"]) expect([...names].filter((n) => n.includes(gone))).toEqual([]);

  // A reload keeps the list; another link for Nana opens the same place on it, still under the therapist's name for her.
  await page.reload();
  await expect(list.getByRole("button", { name: /^(Mummy|Mrs C)/ })).toHaveCount(2);
  await page.goto("about:blank");
  await page.goto(await link());
  await who(page, "Mrs C, bed 4");
  if (isMobile) await page.getByRole("button", { name: "Everyone on your list" }).click();
  await expect(list.locator("li")).toHaveCount(2);
  await page.getByRole("button", { name: "Forget everyone on this device" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("See how they search at home");
  expect(await page.evaluate(() => localStorage.getItem("purna.clinic"))).toBeNull();
  expect(problems).toEqual([]);
});

test("plays the search, from the keyboard too, and shows any round from its date", async ({ page, request }) => {
  await page.goto(await share(request, "Papa"));
  await who(page, "Papa");
  const time = page.locator("#search-time"), at = async () => Number(await time.inputValue()), end = await at();
  await page.locator("#search").getByRole("radio", { name: "4×" }).check();
  await page.locator("#search-play").click();
  await expect(page.locator("#search-play")).toHaveText("Pause");
  await expect.poll(at).toBeGreaterThan(2);
  await time.press("Space");
  const held = await at(), said = await time.getAttribute("aria-valuetext");
  expect(held).toBeLessThan(end);
  await time.press("ArrowRight");                                // on to what came next, which can be a bell in the same tenth of a second
  await expect(time).not.toHaveAttribute("aria-valuetext", said!);
  expect(await at()).toBeGreaterThanOrEqual(held);
  await time.press("End");
  expect(await at()).toBe(end);
  await time.press("Home");
  expect(await at()).toBe(0);
  await expect(page.locator("#search figure .ct-badge")).toHaveCount(0);

  const third = page.locator("#table .open-session").nth(2), date = await third.innerText();
  await third.click();
  await expect(page.locator("#show-round option:checked")).toContainText(date.replace(/[^\d]/g, ""));
  await expect(page.locator("#search-h")).toBeInViewport();
});

for (const { id, name, checks } of [{ id: "papa", name: "Papa", checks: 3 }, { id: "rosa", name: "Aunt Rosa", checks: 1 }]) test(`prints one page for ${name}: only the report shows, with the answer, the numbers, the checks and the latest search`, async ({ page, isMobile }) => {
  test.skip(isMobile, "printing is a desktop task");
  await page.goto(`/doctor#demo/${id}`);
  await who(page, name);
  // Read the page as it is at the moment it prints, at the width of US Letter between its margins (the smaller of the two papers).
  await page.setViewportSize({ width: 726, height: 979 });
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => {
    window.print = () => {
      const sheet = document.getElementById("summary-sheet")!;
      (window as unknown as { snap: unknown }).snap = {
        shown: getComputedStyle(sheet).display !== "none", rest: getComputedStyle(document.getElementById("root")!).display,
        height: sheet.getBoundingClientRect().height, wide: sheet.scrollWidth - sheet.clientWidth, text: sheet.textContent,
        rounds: sheet.querySelectorAll(".ss-table tbody tr").length, checks: sheet.querySelectorAll(".ss-checks p").length, searches: sheet.querySelectorAll("[role=img][aria-label^='Table seen from above']").length,
      };
    };
    (document.getElementById("print-summary") as HTMLButtonElement).click();
  });
  type Snap = { shown: boolean; rest: string; height: number; wide: number; text: string; rounds: number; checks: number; searches: number };
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { snap?: Snap }).snap)).toBe(true);
  const snap = await page.evaluate(() => (window as unknown as { snap: Snap }).snap);
  expect(snap).toMatchObject({ shown: true, rest: "none", rounds: 6, checks, searches: 1 });
  expect(snap.height).toBeLessThanOrEqual(979);                   // 259 mm: Letter without its margins
  expect(snap.wide).toBeLessThanOrEqual(0);
  for (const words of ["Home practice report for spatial neglect", name, "How rounds felt", "Practice record, not a diagnosis."]) expect(snap.text).toContain(words);
  // Afterwards the report is gone and the page is back.
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator("#summary-sheet")).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveClass(/printing-summary/);
  await expect(page.locator("#main")).toBeVisible();
});

test("a link with a made-up token says so in plain words", async ({ page }) => {
  const problems = watchConsole(page, [/status of 4\d\d/]);
  await page.goto("/doctor#t=" + "x".repeat(43));
  await expect(page.getByRole("alert")).toContainText(/link/i);
  expect(page.url()).not.toContain("#t=");
  expect(problems).toEqual([]);
});

test("an old invite link leads to the code form with a reason, not an error", async ({ page }) => {
  const problems = watchConsole(page, [/status of 401/]);
  await page.goto("/join#k=" + "y".repeat(43));
  await expect(page.getByText(/isn’t valid any more/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Open your family’s page");
  expect(problems).toEqual([]);
});

test("the therapists page links to an example clinic that works without any link from a family", async ({ page, isMobile }) => {
  const problems = watchConsole(page);
  await page.goto("/for-therapists");
  await page.locator("a[href='/doctor#demo']").first().click();
  await expect(page).toHaveURL(/\/doctor#demo$/);
  await expect(page.locator(".people li")).toHaveCount(4);
  // On a phone the list comes first; on a computer everyone at a glance, beside it.
  if (!isMobile) await expect(page.locator("#everyone tbody tr").first()).toContainText("Grandad Tom");
  await page.locator(".people").getByRole("button", { name: /^Papa/ }).click();
  await who(page, "Papa");
  await expect(page.locator("#demo-banner")).toContainText("not a real person");
  await expect(page.locator("#answer")).toHaveText("Finding more on the left: 28% in the first 3 rounds, 78% in the last 3.");
  await expect(page.locator("#findings-list > li").first()).toContainText("Misses more on the left");
  await page.locator("#findings-list > li").first().getByText("The rule").click();
  await expect(page.locator("#findings-list > li").first().locator("details p")).toBeVisible();
  await expect(page.locator("#attention-over-time tbody tr")).toHaveCount(11);
  await expect(page.locator("#home-notes tr[data-kind]")).toHaveCount(4);
  await expect(page.locator("#progress-note")).toHaveValue(/^Purna home practice, Papa\. 11 rounds and 3 checks, /);
  await expect(page.locator("#check-said")).toContainText(/^Found on the left: 2.of.10 on /);
  await expect(page.locator("#checks tbody tr")).toHaveCount(3);
  await expect(page.locator("#reference")).toContainText("0.081");
  // The numbers come a few columns at a time and stay inside the page.
  for (const name of ["How they searched", "Hints", "The round", "What was found"]) {
    await page.locator("#numbers").getByRole("radio", { name }).check();
    await expect(page.locator("#table tbody tr")).toHaveCount(11 + 3);                    // his rounds and his checks
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  // Someone else, whose rounds say something different.
  if (isMobile) await page.getByRole("button", { name: "Everyone on your list" }).click();
  await page.locator(".people").getByRole("button", { name: /^Grandad Tom/ }).click();
  await who(page, "Grandad Tom");
  await expect(page.locator("#findings-list")).toContainText("Takes things broken on their left for whole");
  expect(problems).toEqual([]);
});

test("nobody's page runs off its sides, from a small phone to a wide screen", async ({ page, isMobile }) => {
  test.skip(isMobile, "one run is enough: the sizes are set here");
  test.setTimeout(90_000);                                        // twenty pages
  for (const width of [360, 834, 1100, 1440, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ["papa", "rosa", "tom", "jean"]) {
      await page.goto(`/doctor#demo/${id}`);
      await expect(page.locator("#table tbody tr").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} at ${width}`).toBeLessThanOrEqual(0);
      await page.goto("about:blank");
    }
  }
});
