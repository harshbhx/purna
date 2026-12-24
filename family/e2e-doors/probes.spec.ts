// One suspicion each, on the real thing: what ought to be true, so that whatever isn't fails.
import { expect, test, type Browser } from "@playwright/test";
import { addRound, bearer, called, Device, eye, family, glasses, link, me, pagesOf } from "./people";

const all: Device[] = [];
const dev = async (b: Browser, who: string, kit = {}) => { const d = await Device.make(b, who, kit); all.push(d); return d; };
test.afterEach(async ({}, info) => {
  for (const d of all.splice(0)) {
    if (info.status !== info.expectedStatus) { let i = 0; for (const p of d.ctx.pages()) await d.snap(`${info.title.replace(/[^a-z0-9]+/gi, "-").slice(0, 50)}-${d.who}${i++}`, p); console.log(`   [${d.who}] calls: ${d.calls.slice(-14).join(" · ")}`); }
    if (d.problems.length) console.log(`   [${d.who}] ${info.title}: ${[...new Set(d.problems)].slice(0, 6).join(" | ")}`);
    await d.ctx.close();
  }
});
const see = (what: string, x: unknown) => console.log(`   SEES ${what}: ${typeof x === "string" ? x.replace(/\s+/g, " ").slice(0, 420) : JSON.stringify(x)}`);

test("P01 the page is deleted while a sitting goes on somewhere else", async ({ browser, request }) => {
  const name = called("Asha"), key = await family(request, name), d = await dev(browser, "tablet");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await d.play();
  see("first save", await d.save());
  await d.page.locator("#play-again").click();
  await expect(d.page.locator("[data-stage=task]")).toBeVisible();
  await d.light(2);
  expect((await request.delete("/api/v1/me", { headers: bearer(key), data: { confirm: name } })).status()).toBe(204);
  await d.stop();
  await d.page.locator("#feel-enough, #comfort-tired").first().click();
  await expect(d.page.locator("#result-h")).toBeVisible();
  await d.page.waitForTimeout(1500);
  const says = await d.page.locator("#save").innerText().catch(() => "(no card)");
  see("after the second round", says);
  await d.snap("P01-after");
  expect.soft(says).not.toMatch(/It’s on|when you’re back online/);
  see("waits here", (await d.unsent()).map((u) => [u.name, !!u.auth]));
  const h = await d.home();
  see("family's page", `${h.h} // ${(await d.body()).slice(0, 500)}`);
});

test("P02 a round waits for the internet, and the page is deleted meanwhile", async ({ browser, request }) => {
  const name = called("Bela"), key = await family(request, name), d = await dev(browser, "tablet");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await expect.poll(() => d.calls.filter((c) => c === "GET /me").length).toBeGreaterThan(1);
  await d.play();
  d.line("down");
  see("saved offline", await d.save());
  await request.delete("/api/v1/me", { headers: bearer(key), data: { confirm: name } });
  d.line("ok");
  await d.page.evaluate(() => dispatchEvent(new Event("online")));
  await d.page.waitForTimeout(2500);
  const says = await d.page.locator("#save").innerText();
  see("back online", says);
  await d.snap("P02-after");
  expect(says).not.toMatch(/when you’re back online/);
});

test("P03 two windows of one browser, no page yet, and the internet comes back", async ({ browser }) => {
  const name = called("Chandra"), d = await dev(browser, "laptop"), other = await d.tab();
  await other.goto("/play");
  await d.page.goto("/play");
  await d.play();
  d.line("down");
  see("saved offline", await d.save(name));
  d.line("ok");
  await Promise.all([d.page, other].map((p) => p.evaluate(() => dispatchEvent(new Event("online")))));
  await expect.poll(async () => (await d.unsent()).length, { timeout: 20_000 }).toBe(0);
  await d.page.waitForTimeout(1500);
  const there = pagesOf(name), key = await d.key();
  see("pages made", there);
  const h = await d.home();
  see("this device's page", h);
  expect.soft(there.map((p) => p.n)).toEqual([1]);
  expect(key).not.toBeNull();
  expect(h.ids).toHaveLength(1);
});

test("P04 the code from the glasses is typed, and the answer gets lost", async ({ browser, request }) => {
  const name = called("Dadi"), { code } = await glasses(request), d = await dev(browser, "phone", { phone: true });
  await d.page.goto("/family");
  await d.page.locator("#pair-code").fill(code);
  await d.page.locator("#pair-name").fill(name);
  d.line("lost", /POST \/pair/, 1);
  await d.page.locator("#pair button[type=submit]").click();
  await expect(d.page.locator("#pair-msg")).not.toBeEmpty();
  see("first press", await d.page.locator("#pair-msg").innerText());
  await d.page.locator("#pair button[type=submit]").click();
  await d.page.waitForTimeout(2500);
  see("second press", (await d.body()).slice(0, 300) + " // " + await d.page.locator("#pair-msg").innerText().catch(() => "(form gone)"));
  await d.snap("P04-after");
  see("pages", pagesOf(name));
  await expect(d.page.getByRole("heading", { level: 1 })).toContainText(name);
});

test("P05 a first save whose answer to the code gets lost leaves no page behind that nobody can open", async ({ browser }) => {
  const name = called("Esha"), d = await dev(browser, "phone", { phone: true });
  await d.page.goto("/play");
  await d.play();
  d.line("lost", /POST \/pair/, 1);
  see("save", await d.save(name));
  d.line("ok");
  await d.page.evaluate(() => dispatchEvent(new Event("online")));
  await expect.poll(async () => (await d.unsent()).length, { timeout: 20_000 }).toBe(0);
  await d.page.waitForTimeout(800);
  const h = await d.home();
  see("home", h);
  see("pages", pagesOf(name));
  expect(h.ids).toHaveLength(1);
  expect(pagesOf(name).map((p) => p.n)).toEqual([1]);
});

test("P06 Delete everything, and the answer gets lost", async ({ browser, request }) => {
  const name = called("Falu"), key = await family(request, name), d = await dev(browser, "phone", { phone: true });
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/family#family");
  await d.page.getByRole("button", { name: "Delete everything" }).click();
  await d.page.locator("#delete-confirm").fill(name);
  d.line("lost", /DELETE \/me$/, 1);
  await d.page.locator("#delete-panel button[type=submit]").click();
  await expect(d.page.locator("#delete-panel [role=alert]")).toBeVisible();
  see("first press", await d.page.locator("#delete-panel [role=alert]").innerText());
  await d.page.locator("#delete-panel button[type=submit]").click();
  await d.page.waitForTimeout(1500);
  see("second press", (await d.page.locator("#delete-panel [role=alert]").innerText().catch(() => "")) + " // " + (await d.page.locator("#flash").innerText().catch(() => "no flash")));
  await d.snap("P06-after");
  await expect(d.page.locator("#flash")).toContainText("deleted");
});

test("P07 a therapist's note whose answer gets lost isn't written twice", async ({ browser, request }) => {
  const name = called("Gauri"), key = await family(request, name, 2), { token } = await link(request, key), d = await dev(browser, "clinic");
  await d.page.goto(`/doctor#t=${token}`);
  await expect(d.page.locator("#who")).toHaveText(name);
  await d.page.locator("#note").fill("Two rounds on Friday, please.");
  d.line("lost", /POST \/doctor\/notes/, 1);
  await d.page.locator("#note-form button[type=submit]").click();
  await d.page.waitForTimeout(1200);
  see("after the first press", await d.page.locator("#note-form").innerText());
  await d.page.locator("#note-form button[type=submit]").click();
  await d.page.waitForTimeout(1500);
  const { notes } = await me(request, key);
  see("notes on the family's page", notes);
  expect(notes).toHaveLength(1);
});

test("P07b a therapist's note is saved, and what the page asks after it gets lost", async ({ browser, request }) => {
  const name = called("Gita"), key = await family(request, name, 2), { token } = await link(request, key), d = await dev(browser, "clinic");
  await d.page.goto(`/doctor#t=${token}`);
  await expect(d.page.locator("#who")).toHaveText(name);
  await d.page.locator("#note").fill("One round on Sunday, please.");
  d.line("down", /GET \/doctor$/, 1);
  await d.page.locator("#note-form button[type=submit]").click();
  await d.page.waitForTimeout(1200);
  see("after the first press", await d.page.locator("#note-form [role=alert], #note-form [role=status]").first().innerText().catch(() => "nothing"));
  if ((await d.page.locator("#note").inputValue()) !== "") await d.page.locator("#note-form button[type=submit]").click();
  await d.page.waitForTimeout(1200);
  const { notes } = await me(request, key);
  see("notes on the family's page", notes);
  expect(notes).toHaveLength(1);
});

test("P08 the therapist's page is looked at again an hour later", async ({ browser, request }) => {
  const name = called("Hansa"), key = await family(request, name, 2), { id, token } = await link(request, key), d = await dev(browser, "clinic");
  await d.page.clock.install();
  await d.page.goto(`/doctor#t=${token}`);
  await expect(d.page.locator("#who")).toHaveText(name);
  const span = () => d.page.locator("#span").innerText();
  see("at first", await span());
  await addRound(request, key, 3);
  const away = async (ms: number) => {
    await d.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
    await d.page.clock.fastForward(ms);
    await d.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" }); Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });
    await d.page.waitForTimeout(1500);
  };
  await away(3600_000);
  see("an hour later", await span());
  expect.soft(await span()).toMatch(/^3 rounds/);
  await request.delete(`/api/v1/me/shares/${id}`, { headers: bearer(key) });
  await away(3600_000);
  const body = await d.body();
  see("the family has stopped the link", body.slice(0, 400));
  expect(body).toMatch(/stopped/i);
});

test("P09 a check that was asked for is done on a tablet whose clock is six hours behind", async ({ browser, request }) => {
  const name = called("Ila"), key = await family(request, name, 2), { token } = await link(request, key), d = await dev(browser, "tablet", { clock: -6 * 3600_000 });
  expect((await request.post("/api/v1/doctor/plan", { headers: bearer(token), data: { preset: "easy", hintDelayS: 4, side: "L" } })).status()).toBe(201);
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await expect(d.page.locator("#play-chosen")).toBeVisible();
  see("chosen", await d.page.locator("#play-chosen").innerText());
  await d.play();
  see("save", await d.save());
  const { plan } = await me(request, key);
  see("the therapist's choice now", plan);
  expect(plan).toBeNull();
});

test("P11 the browser's memory is cleared while the only page with the key is open", async ({ browser, request }) => {
  const name = called("Jaya"), key = await family(request, name, 2), d = await dev(browser, "laptop");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  const other = await d.tab();
  await other.goto("/about");
  await other.evaluate(() => { localStorage.clear(); });
  await d.page.waitForTimeout(2500);
  const h = (await d.page.locator("h1").first().innerText()), text = (await d.body()).slice(0, 300);
  see("the open page", `${h} // ${text}`);
  await d.snap("P11-after");
  expect(h).toContain(name);
});

test("P11b the browser itself clears what it keeps for Purna, as its settings do", async ({ browser, request }) => {
  const name = called("Jivi"), key = await family(request, name, 2), d = await dev(browser, "laptop");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.evaluate(() => { (window as unknown as { heard: string[] }).heard = []; addEventListener("storage", (e) => (window as unknown as { heard: string[] }).heard.push(String(e.key))); });
  const cdp = await d.ctx.newCDPSession(d.page);
  await cdp.send("Storage.clearDataForOrigin", { origin: new URL(d.page.url()).origin, storageTypes: "all" });
  await d.page.waitForTimeout(1500);
  see("events, and what's kept", await d.page.evaluate(() => [(window as unknown as { heard?: string[] }).heard, Object.keys(localStorage)]).catch(String));
  const text = await d.body();
  see("the open page", `${await d.page.locator("h1").first().innerText()} // ${text.slice(0, 260)}`);
  expect(await d.page.locator("h1").first().innerText()).toContain(name);
  expect(text).toContain("This browser won’t remember this page.");
  await d.page.goto("/family#family");
  await d.page.getByRole("button", { name: "Show the invite" }).click();
  await expect(d.page.locator("#invite-link .linkbox")).toContainText(key);
});

test("P12 a slip of the finger on Dizzy, taken back after a minute", async ({ browser, request }) => {
  const name = called("Kamla"), key = await family(request, name), d = await dev(browser, "tablet");
  await d.page.clock.install();
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await d.play();
  see("first save", await d.save());
  await d.page.locator("#play-again").click();
  await expect(d.page.locator("[data-stage=task]")).toBeVisible();
  await d.light(2);
  await d.stop();
  await d.page.locator("#comfort-dizzy").click();
  await expect(d.page.locator("#dizzy-advice")).toBeVisible();
  await d.page.clock.runFor(65_000);
  await d.page.waitForTimeout(1200);
  await d.page.locator("#feel-slip").click();
  await d.page.locator("#comfort-tired").click();
  await d.page.waitForTimeout(2000);
  const { comforts } = await me(request, key);
  see("how they felt, on the page", Object.values(comforts));
  see("this browser still holds", (await d.unsent()).length);
  expect(Object.values(comforts)).not.toContain("dizzy");
});

test("P12b the same slip, and another window of that browser opens the family's page meanwhile", async ({ browser, request }) => {
  const name = called("Kusum"), key = await family(request, name), d = await dev(browser, "tablet");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await d.play();
  await d.save();
  await d.page.locator("#play-again").click();
  await expect(d.page.locator("[data-stage=task]")).toBeVisible();
  await d.light(2);
  await d.stop();
  await d.page.locator("#comfort-dizzy").click();
  const other = await d.tab();
  await other.goto("/family");
  await expect(other.locator("h1")).toContainText(name);
  await other.waitForTimeout(800);
  expect.soft((await me(request, key)).ids).toHaveLength(2);
  await d.page.locator("#feel-slip").click();
  await d.page.locator("#comfort-tired").click();
  await expect.poll(async () => (await me(request, key)).ids.length).toBe(3);
  expect(Object.values((await me(request, key)).comforts)).not.toContain("dizzy");
  // And when it was no slip, it goes where the others went.
  await d.page.goto("/play");
  await d.play({ felt: "dizzy" });
  await d.page.waitForTimeout(500);
  see("after See", await d.page.locator("#save").innerText().catch(() => "(no card)"));
});

test("P22 one person's warm-up doesn't go into another's record", async ({ browser, request }) => {
  const a = called("Asmita"), b = called("Bhanu"), [ka, kb] = [await family(request, a), await family(request, b)], d = await dev(browser, "tablet");
  await d.page.goto(`/join#k=${ka}`);
  await expect(d.page.locator("h1")).toContainText(a);
  await d.page.evaluate(() => localStorage.setItem("purna.follow", JSON.stringify({ done: new Date().toISOString(), dizzy: new Date().toISOString(), waiting: { flickers: 12, hits: 9, misses: 1, s: 150, felt: "dizzy", at: new Date().toISOString() } })));
  await d.page.goto("/family#family");
  await d.page.getByRole("button", { name: "Sign out on this device" }).click();
  await expect(d.page.locator("#flash")).toBeVisible();
  await d.page.goto(`/join#k=${kb}`);
  await expect(d.page.locator("h1")).toContainText(b);
  await d.page.goto("/play");
  await d.play();
  see("save", await d.save());
  const kept = eye<{ felt: string | null }>("SELECT json_extract(s.json, '$.drift') AS felt FROM sessions s JOIN patients p ON p.id = s.patient_id WHERE p.name = ? ORDER BY s.received_at DESC LIMIT 1", b)[0];
  see("on the other's page", kept);
  expect(kept.felt).toBeNull();
});

for (const storage of ["blocked", "full"] as const) test(`P13 a browser that keeps nothing (${storage}): a page is made there, and can be opened`, async ({ browser }) => {
  const name = called("Lata"), d = await dev(browser, "webview", { storage, phone: true });
  await d.page.goto("/play");
  if (await d.page.locator("#play-table").getAttribute("data-view") !== "drawing") see("view", "table");
  await d.page.locator("#play-start").click();
  await expect(d.page.locator("[data-stage=practice], [data-stage=task]")).toBeVisible();
  if (await d.page.locator("#play-skip").isVisible()) await d.page.locator("#play-skip").click();
  await d.light(2);
  await d.stop();
  await d.page.locator("#comfort-fine").click();
  see("save", await d.save(name, { wait: 20_000 }));
  see("under it", await d.page.locator("#play-result").innerText().then((t) => t.slice(0, 500)));
  await d.page.locator("#save a[href*='/family']").click();
  await d.page.waitForTimeout(2500);
  see("opened", (await d.page.locator("h1").first().innerText()) + " // " + (await d.body()).slice(0, 300));
  await d.snap(`P13-${storage}`);
  await expect(d.page.locator("h1").first()).toContainText(name);
});

test("P14 somebody new at a therapist's feels dizzy: the family's page on that device isn't told", async ({ browser, request }) => {
  const name = called("Mina"), key = await family(request, name), d = await dev(browser, "clinic");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/doctor");
  await d.page.getByRole("button", { name: "Start with someone new" }).first().click();
  await d.page.locator("#new-name").fill(called("Nita"));
  await d.page.locator("#new-agreed").check();
  await d.page.getByRole("button", { name: "Play the first round" }).click();
  await expect(d.page).toHaveURL(/\/play/);
  await d.page.locator("#play-start").click();
  if (await d.page.locator("#play-skip").isVisible({ timeout: 3000 }).catch(() => false)) await d.page.locator("#play-skip").click();
  await expect(d.page.locator("[data-stage=task]")).toBeVisible();
  await d.light(2);
  await d.stop();
  await d.page.locator("#comfort-dizzy").click();
  await d.page.locator("#play-see").click();
  const here = await d.store("purna.here");
  see("what this device remembers for the family's page", here);
  expect(here ?? "").not.toContain("dizzy");
});

test("P15 a link is being made, and no answer ever comes", async ({ browser, request }) => {
  const name = called("Oma"), key = await family(request, name), d = await dev(browser, "phone", { phone: true });
  await d.page.clock.install();
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/family#therapist");
  d.line("mute", /POST \/me\/shares/, 1);
  await d.page.getByRole("button", { name: "Make a link" }).click();
  await d.page.waitForTimeout(300);
  await d.page.clock.runFor(90_000);
  await d.page.waitForTimeout(800);
  const text = await d.page.locator("#link").first().innerText();
  see("after a minute and a half", text);
  await d.snap("P15-after");
  expect(text).not.toContain("Making");
});

test("P16 an invite is opened on a very weak line, with a round waiting", async ({ browser, request }) => {
  const name = called("Pari"), key = await family(request, name), d = await dev(browser, "phone", { phone: true });
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await d.play();
  d.line("down");
  see("saved offline", await d.save());
  d.line("void", /POST \/me\/import/);
  await d.page.goto("about:blank");
  const t = Date.now();
  await d.page.goto("/family");
  await expect(d.page.locator("h1").first()).toBeVisible({ timeout: 100_000 });
  const s = Math.round((Date.now() - t) / 1000);
  see("seconds until something could be read", s);
  see("which was", await d.page.locator("h1").first().innerText());
  expect(s).toBeLessThan(12);
});

test("P17 everything about a page that was signed out of is gone, also with Back", async ({ browser, request }) => {
  const name = called("Qamar"), key = await family(request, name, 3), d = await dev(browser, "phone", { phone: true });
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/family#rounds");
  await d.page.locator("#garden a[href*='rounds/']").first().click();
  await expect(d.page.getByRole("dialog")).toBeVisible();
  await d.page.goBack();
  await d.page.goto("/family#family");
  await d.page.getByRole("button", { name: "Sign out on this device" }).click();
  await expect(d.page.locator("#flash")).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await d.page.goBack().catch(() => {});
    await d.page.waitForTimeout(700);
    expect.soft((await d.body()).includes(name), `after Back ${i + 1}: ${d.page.url()}`).toBe(false);
  }
  await d.page.goto("/about");
  see("left in this browser", await d.page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]));
});

test("P18 a round is deleted on one device while it's open on another", async ({ browser, request }) => {
  const name = called("Rekha"), key = await family(request, name, 3), a = await dev(browser, "daughter", { phone: true }), b = await dev(browser, "brother");
  for (const d of [a, b]) { await d.page.goto(`/join#k=${key}`); await expect(d.page.locator("h1")).toContainText(name); await d.page.goto("/family#rounds"); }
  await a.page.locator("#garden a[href*='rounds/']").first().click();
  await expect(a.page.locator("#drop-ask")).toBeVisible();
  const id = a.page.url().split("rounds/")[1];
  await b.page.locator(`#garden a[href$='rounds/${id}']`).click();
  await expect(b.page.locator("#drop-ask")).toBeVisible();
  await a.page.locator("#drop-ask").click();
  await a.page.locator("#drop-go").click();
  await expect(a.page.getByRole("dialog")).toHaveCount(0);
  await expect(a.page.locator(`#garden a[href$='rounds/${id}']`)).toHaveCount(0);
  await b.page.locator("#drop-ask").click();
  await b.page.locator("#drop-go").click();
  await expect(b.page.getByRole("dialog")).toHaveCount(0);
  await expect(b.page.locator(`#garden a[href$='rounds/${id}']`)).toHaveCount(0);
  see("left", (await me(request, key)).ids.length);
});

test("P19 two people are started on one phone, one after the other, before either family has their page", async ({ browser }) => {
  const d = await dev(browser, "clinic", { phone: true }), names = [called("Sita"), called("Tara")], keys: string[] = [];
  for (const [i, name] of names.entries()) {
    await d.page.goto("/doctor");
    await d.page.getByRole("button", { name: "Start with someone new" }).first().click();
    await d.page.locator("#new-name").fill(name);
    if (i) await d.page.getByRole("radio", { name: "Right" }).check({ force: true });
    await d.page.locator("#new-agreed").check();
    await d.page.getByRole("button", { name: "Play the first round" }).click();
    await expect(d.page).toHaveURL(/\/play/);
    await d.page.locator("#play-start").click();
    if (await d.page.locator("#play-skip").isVisible({ timeout: 3000 }).catch(() => false)) await d.page.locator("#play-skip").click();
    await expect(d.page.locator("[data-stage=task]")).toBeVisible();
    await d.light(2 + i);
    await d.stop();
    await d.page.locator("#comfort-fine").click();
    await d.page.getByRole("link", { name: "To your list" }).click();
    await d.page.locator("#keep-go").click();
    await expect(d.page.locator("#hand-over-h")).toContainText(name);
    const list = JSON.parse((await d.store("purna.clinic")) ?? "[]") as { name: string; theirs?: string }[];
    keys.push(list.find((p) => p.name === name)!.theirs!);
    see("on the list", list.map((p) => [p.name, !!p.theirs]));
  }
  see("pages", names.map((n) => pagesOf(n)));
  for (const [i, name] of names.entries()) {
    const fam = await dev(browser, `family${i}`, { phone: true });
    await fam.page.goto(`/join#k=${keys[i]}`);
    await expect(fam.page.locator("h1")).toContainText(name);
    expect((await fam.home()).ids).toHaveLength(1);
    expect((await fam.body()).includes(names[1 - i])).toBe(false);
  }
});

test("P20 the same round arrives twice at the same moment", async ({ browser, request }) => {
  const name = called("Uma"), key = await family(request, name), d = await dev(browser, "tablet");
  await d.page.goto(`/join#k=${key}`);
  await expect(d.page.locator("h1")).toContainText(name);
  await d.page.goto("/play");
  await d.play();
  d.line("twice");
  see("save", await d.save());
  see("rounds", (await me(request, key)).ids.length);
  expect((await me(request, key)).ids).toHaveLength(2);
});

test("P21 the link runs out while the therapist writes", async ({ browser, request }) => {
  const name = called("Veda"), key = await family(request, name, 2), { id, token } = await link(request, key), d = await dev(browser, "clinic");
  await d.page.goto(`/doctor#t=${token}`);
  await expect(d.page.locator("#who")).toHaveText(name);
  await request.delete(`/api/v1/me/shares/${id}`, { headers: bearer(key) });
  await d.page.locator("#note").fill("Two rounds on Friday, please.");
  await d.page.locator("#note-form button[type=submit]").click();
  await d.page.waitForTimeout(1500);
  see("said", await d.page.locator("#note-form").innerText());
  see("the page", (await d.page.locator("#span").innerText().catch(() => "gone")));
  see("status in the database", eye("SELECT revoked FROM shares WHERE id = ?", id));
  expect(await d.body()).toMatch(/stopped working/);
});
