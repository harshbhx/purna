// /trust says what Purna is, what could go wrong, where data goes and what isn't solved. People will decide on it, so these
// tests hold its words to the code, to the repository's own papers, and to the printed copy.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { ANSWERS, CHECKED, checkedWords, EDITION, editionOf } from "@/components/trust/answers";
import { CHECKS, UNSOLVED } from "@/components/trust/checks";
import { ALL, RISKS, type Who } from "@/components/trust/risks";
import { ALONG } from "@/lib/along-text";
import { KEPT, KEPT_SHORT, ROOMS, THINGS } from "@/components/trust/rooms";
import { bits } from "@/components/trust/say";
import { CONTACT, SITE } from "@/lib/facts";
import { en } from "@/lib/site-text";
import { EN, PLAY_EN } from "@/lib/words/en";
import { Trust } from "@/pages/Trust";

const root = resolve(process.cwd(), ".."), read = (path: string) => readFileSync(resolve(root, path), "utf8");
const show = () => render(<SiteProvider><Trust /></SiteProvider>);
const plain = (text: string) => bits(text).map((x) => (typeof x === "string" ? x : "b" in x ? x.b : x.a)).join("");
const answer = (q: RegExp) => plain(ANSWERS.flatMap((g) => g.list).find((x) => q.test(x.q))!.a);

describe("the page", () => {
  it("answers first, and every question leads to a place that's there", () => {
    show();
    const short = screen.getByRole("region", { name: "The short answers" }), links = within(short).getAllByRole("link");
    expect(within(short).getAllByRole("definition").filter((_, i) => i % 2 === 0).map((d) => d.textContent)).toEqual(["We say no.", "Not yet.", "Yes.", "No.", "Yes.", "Not yet."]);
    for (const a of links) { const to = a.getAttribute("href")!; if (to.startsWith("#")) expect(document.getElementById(to.slice(1)), to).toBeTruthy(); }
  });
  it("says where the pilot stands and no more, and claims nothing Purna can't keep", () => {
    show();
    const text = document.querySelector("main")!.textContent!;
    expect(text).toContain("Tested so far with simulated players. The first pilot with people who have neglect is in preparation.");
    expect(text).not.toMatch(/pilot (is |has )?(underway|running|started|starting|approved)|clinically|proven|HIPAA[- ]compliant|bank-grade|military|100%|fully secure/i);
    expect(text).toMatch(/isn’t a medical device, and it makes no medical claim/);
    expect(text).toMatch(/No regulator anywhere has assessed or cleared it/);
    expect(text).toContain("isn’t legal advice");
  });
  it("offers three ways to report, each with a subject that reaches the right pile", () => {
    show();
    const report = within(document.getElementById("report")!);
    for (const s of ["Safety", "Security", "Accessibility"]) expect(report.getByRole("link", { name: new RegExp(`write about ${s}`, "i") }).getAttribute("href")).toBe(`mailto:${CONTACT}?subject=${s}`);
    expect(report.getByText(/call your local emergency number/)).toBeTruthy();
  });
  it("sends people only to files and pages Purna has", () => {
    show();
    for (const a of document.querySelectorAll<HTMLAnchorElement>("main a[href^='/']")) {
      const path = a.getAttribute("href")!.split("#")[0], page = path.slice(1);
      expect([`family/web/public${path}`, `family/web/${page}.html`, `family/web/src/content${path}.md`].some((f) => existsSync(resolve(root, f))), path).toBe(true);
    }
  });
});

describe("the numbers it gives", () => {
  const cleanup = read("family/src/cleanup.ts"), api = read("family/src/api.ts"), toml = read("family/wrangler.toml"), unsent = read("family/web/src/lib/unsent.ts");
  const kept = (what: RegExp) => KEPT.find((k) => what.test(k.what))!.until;
  it("are the same in the page's four lines as in the whole list, on paper and on the privacy page", () => {
    const line = (what: RegExp) => KEPT_SHORT.find((k) => what.test(k.what))!.until, privacy = read("family/web/src/content/docs/privacy.md"), days = (until: string) => /\d+ days|two years/i.exec(until)![0].toLowerCase();
    for (const [short, long, there] of [[/email address/, /email address/, /email address[^|]*\|[^|]*two years/i], [/headset/, /test of a headset/, /report about a headset \| Two years/i], [/nobody linked/, /nobody linked/, /never linked to a page \| 30 days/], [/went wrong/, /went wrong/, /went wrong on our side \| 7 days/]] as const) {
      expect(days(line(short)), String(short)).toBe(days(kept(long)));
      expect(privacy, String(there)).toMatch(there);
    }
    expect([line(/noticed/), kept(/noticed/)].every((u) => /family (deletes it|presses \*\*Delete everything)/.test(u))).toBe(true);
    expect(privacy).toContain("## How long we keep it");                    // where the page sends whoever wants every line
  });
  it("are the server's: how long things are kept", () => {
    expect(cleanup).toContain("UNPAIRED_KEEP_DAYS = 30");
    expect(kept(/nobody linked/)).toMatch(/^30 days/);
    expect(cleanup).toContain("ENDED_LINK_KEEP_DAYS = 30");
    expect(cleanup).toContain("expires_at < ?) AND expires_at < ?");       // counted from the day it was due to end, also when it was stopped early
    expect(kept(/therapist’s link/)).toMatch(/a week, a month or three.*30 days after the day it was due to end/);
    expect(read("family/web/src/components/family/therapist-tab.tsx")).toContain("SPANS = [7, 30, 90]");
    expect(api).toContain("LINK_DAYS = 7, LINK_DAYS_MAX = 90");
    expect(cleanup).toContain("NOTIFY_KEEP_DAYS = 730");
    expect(kept(/email address/)).toMatch(/two years/);
    expect(cleanup).toContain("HEADSET_KEEP_DAYS = 730");
    expect(kept(/test of a headset/)).toMatch(/^Two years/);
    expect(unsent).toContain("OLD = 60 * 86_400_000");
    expect(kept(/without the internet/)).toMatch(/60 days/);
    expect(read("family/src/lib/round.ts")).toContain("LISTED = { rounds: 200, notes: 100, days: 90 }");
    expect(THINGS.find((t) => t.id === "noticed")!.rooms.therapist.says).toContain("90 days");
    expect(read("family/src/lib/validate.ts")).toContain("s.length > 1000");
    expect(THINGS.find((t) => t.id === "note")!.line).toContain("1,000 characters");
  });
  it("the family's download is whole, and the therapist's file says how much it holds", () => {
    expect(api).toMatch(/path === "\/api\/v1\/me\/all"/);
    expect(answer(/get it out/)).toMatch(/family can download everything.*newest 200 rounds/);
    expect(read("family/web/src/content/docs/privacy.md")).toMatch(/the newest 200 rounds, 100 notes and 90 days/);
  });
  it("are the server's: keys, codes and tries", () => {
    expect(read("family/src/lib/crypto.ts")).toMatch(/newSecret\(\)[^}]*randomBytes\(32\)/);
    expect(answer(/sign in/)).toMatch(/32 bytes.*SHA-256/);
    expect(api).toContain("PAIR_TTL_MS = 72 * 3600 * 1000");
    // The code on the glasses, in SECURITY.md and on the security page: how long it is and lives, and how many tries there are.
    const [each, all, old] = [/name = "PAIR_LIMIT"[\s\S]*?limit = (\d+)/.exec(toml)![1], ...(/WRONG_MOST = (\d+), WRONG_MOST_OLD = (\d+), WRONG_MS = 10 \* 60_000, SHUT_MS = 3600_000/.exec(api) ?? []).slice(1)], codes = 31 ** Number(/PAIR_LENGTH = (\d)/.exec(read("family/src/lib/crypto.ts"))![1]);
    expect([each, all, old, codes]).toEqual(["20", "300", "10", 887_503_681]);
    const security = read("SECURITY.md"), page = read("family/web/src/content/docs/security.md"), docs = read("docs/03-ARCHITECTURE.md");
    expect(security).toContain(`Six characters from 31, for 72 hours, and it works once. One address gets ${each} tries a minute. After ${all} wrong ones in ten minutes`);
    expect(page).toContain(`The code on the glasses has six letters and numbers. It lasts 72 hours and works once. After ${all} wrong ones in ten minutes`);
    // One round of tries, then an hour shut: 72 of those while a code lives.
    const chance = Math.floor(codes / (72 * Number(all)) / 1000);
    for (const text of [page, docs]) expect(text).toContain(`1 chance in ${chance},000`);
    expect(docs).toContain("1 chance in 1,280");
    expect(Math.round(31 ** 4 / (72 * Number(old)) / 10) * 10).toBe(1280);
  });
  it("nobody's address on the internet is written down: Cloudflare's log of requests is off, and so are its traces", () => {
    expect(toml).toMatch(/\[observability\.logs\]\nenabled = true\ninvocation_logs = false\n/);
    expect(toml).toMatch(/\[observability\.traces\]\nenabled = false/);
    expect(answer(/in the logs/)).toMatch(/no IP address in it, no name, no key and no round.*log of every request is switched off/);
    expect(answer(/record who opened/)).toMatch(/log of requests is switched off/);
    expect(THINGS.find((t) => t.id === "ip")!.rooms.cloud.says).toMatch(/never writes it down/);
    expect(read("family/web/src/content/docs/privacy.md")).toMatch(/log of every request\. We've switched that off/);
    // What Cloudflare keeps all the same, wherever somebody asks: samples of the requests, for 31 days.
    for (const text of [answer(/record who opened/), read("family/web/src/content/docs/privacy.md"), read("SECURITY.md"), THINGS.find((t) => t.id === "ip")!.rooms.cloud.says]) expect(text).toMatch(/samples[\s\S]*31 days|31 days[\s\S]*samples/);
    // Every line the server writes, and nothing in one that says who asked or what they sent.
    const lines = ["api.ts", "room.ts", "worker.ts", "cleanup.ts"].flatMap((f) => read(`family/src/${f}`).match(/console\.\w+\(.*/g) ?? []);
    expect(lines).toHaveLength(5);
    for (const l of lines) expect(l).not.toMatch(/\bip\b|callerIp|headers|req\b|body|url/i);
  });
  it("when the six letters stop: at once, two minutes after a line broke, and after two hours", () => {
    expect(read("family/web/src/lib/along.ts")).toContain("ROOM_MS = 2 * 3600_000, LOST_MS = 2 * 60_000");
    for (const page of ["privacy", "security"]) expect(read(`family/web/src/content/docs/${page}.md`)).toMatch(/close the page, two minutes after (it|the page) crashed or lost the internet, and after two hours at the latest/);
  });
  it("a round's limits are the engine's", () => {
    const types = read("Assets/Scripts/Core/PurnaTypes.ts"), much = ALL.find((r) => r.title === "Too much in one go")!.does.join(" ");
    expect(types).toContain("nearS: 90,");
    expect(types).toContain("BREAK_AFTER_S = 600");
    expect(much).toMatch(/90 seconds.*ten minutes/);
  });
  it("the site still loads nothing from anyone else, and nothing travels without HTTPS", () => {
    const headers = read("family/web/public/_headers"), csp = /Content-Security-Policy: (.+)/.exec(headers)![1];
    expect(csp).not.toMatch(/https?:|\*/);
    for (const part of ["default-src 'self'", "script-src 'self'", "connect-src 'self'"]) expect(csp).toContain(part);
    expect(headers).toContain("Strict-Transport-Security: max-age=31536000");
    expect(api).toMatch(/url\.protocol === "http:"[^\n]*throw new HttpError\(403, "https_only"/);
    expect(read("family/web/public/theme.js")).toMatch(/at\.protocol === "http:"[^\n]*at\.replace\("https:"/);
    expect(answer(/encrypted/)).toMatch(/HTTPS only: without it the API doesn’t answer, and a page moves itself to it/);
  });
});

describe("the four rooms", () => {
  const room = (id: string) => document.querySelector<HTMLElement>(`[data-room="${id}"]`)!, lit = () => ROOMS.map((r) => r.id).filter((id) => room(id).hasAttribute("data-lit")), open = () => [...document.querySelectorAll("#plan .tr-door[data-open]")].map((d) => d.textContent);
  it("a round goes as far as the therapist, through three doors", () => {
    show();
    expect(lit()).toEqual(["device", "cloud", "family", "therapist"]);
    expect(open()).toEqual(["Save", "Family’s key", "Therapist’s link"]);
  });
  it("the camera's picture never leaves the device: every other room is dark, says so, and has its door shut", () => {
    show();
    fireEvent.click(screen.getByRole("radio", { name: "The camera’s picture" }));
    expect(lit()).toEqual(["device"]);
    expect(open()).toEqual([]);
    for (const r of ["cloud", "family", "therapist"]) expect(room(r).textContent).toContain("Never gets here.");
  });
  it("Cloudflare never has a key, only its fingerprint; and nobody at home or in the clinic sees an IP address", () => {
    show();
    fireEvent.click(screen.getByRole("radio", { name: "The keys" }));
    expect(lit()).toEqual(["device", "family", "therapist"]);
    expect(room("cloud").textContent).toContain("only a fingerprint");
    fireEvent.click(screen.getByRole("radio", { name: "An IP address" }));
    expect(lit()).toEqual(["device", "cloud"]);
    expect(open()).toEqual(["Every request"]);
  });
  it("the table under it says the same of every thing as the rooms do, one at a time", () => {
    show();
    const rows = [...document.querySelectorAll("#data table tbody tr")].map((r) => [...r.children].map((c) => c.textContent!));
    expect(rows).toHaveLength(THINGS.length);
    for (const [i, t] of THINGS.entries()) {
      fireEvent.click(screen.getByRole("radio", { name: t.name }));
      expect(rows[i][0]).toBe(t.name + t.line);
      expect(rows[i].slice(1), t.name).toEqual(ROOMS.map((r) => room(r.id).querySelector("p")!.textContent));
    }
  });
  it("shows Harsh's own door, whatever is followed", () => {
    show();
    for (const t of THINGS) { fireEvent.click(screen.getByRole("radio", { name: t.name })); expect(room("cloud").textContent, t.name).toContain("Harsh"); }
  });
});

describe("the risks", () => {
  it("can be cut down to the ones a reader has to watch for, and the count agrees", () => {
    show();
    const titles = () => within(document.getElementById("register")!).getAllByRole("heading", { level: 4 }).map((h) => h.textContent);
    expect(titles()).toEqual(ALL.map((r) => r.title));
    for (const [label, who] of [["The family", "family"], ["The therapist", "therapist"], ["Harsh", "harsh"]] as [string, Who][]) {
      fireEvent.click(screen.getByRole("radio", { name: label }));
      const mine = ALL.filter((r) => r.who.includes(who)).map((r) => r.title);
      expect(titles()).toEqual(mine);
      expect(screen.getByRole("status").textContent).toContain(`${mine.length} of ${ALL.length}`);
    }
  });
  it("open one by one or all at once; on paper all of them do, and the map's table too, and go back after", () => {
    show();
    const open = (where: string) => [...document.querySelectorAll<HTMLDetailsElement>(`${where} details`)].filter((d) => d.open).length;
    document.querySelector<HTMLDetailsElement>("#register details")!.open = true;
    fireEvent(window, new Event("beforeprint"));
    expect([open("#register"), open("#data")]).toEqual([ALL.length, 1]);
    fireEvent(window, new Event("afterprint"));
    expect([open("#register"), open("#data")]).toEqual([1, 0]);
    fireEvent.click(screen.getByRole("button", { name: "Open them all" }));
    expect(open("#register")).toBe(ALL.length);
  });
  it("docs/16-RISKS.md has the same rows, word for word", () => {
    const rows = read("docs/16-RISKS.md").split("\n").filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.slice(2, -2).split(" | ")).filter((r) => r.length > 2), names = { family: "The family", therapist: "The therapist", harsh: "Harsh" };
    const out = (s: string) => s.replace(/\]\(\//g, `](${SITE}/`);
    expect(rows.map((r) => r.filter((_, i) => i !== 6))).toEqual(ALL.map((r, i) => [String(i + 1), `**${r.title}**`, out(r.how), r.worst, String(r.level), r.does.map(out).join("<br>"), out(r.left), r.who.map((w) => names[w]).join(", ")]));
    for (const r of rows) expect(r[6], `${r[1]}: where its controls live`).toMatch(/\]\(/);
    for (const g of RISKS) expect(read("docs/16-RISKS.md")).toContain(`### ${g.h}`);
  });
  it("what the pages promise is still on the pages", () => {
    expect(PLAY_EN.dizzyB).toMatch(/signs of a stroke/);
    expect(PLAY_EN.dizzyB).toMatch(/emergency number/);
    expect(en.footer.emergency).toMatch(/emergency number/);
    expect(PLAY_EN.care).toMatch(/Ask your therapist first, and your doctor if you’ve ever had a fit or a blackout\. Have someone sit with you/);
    for (const says of [EN.noticed.b, EN.noticed.bNobody]) expect(says).toMatch(/doesn’t send anybody a message.*only when they open (your page|it), so if it matters, call them/);
    expect(EN.notDiagnosis).toMatch(/not a diagnosis/);
    expect(EN.round.notTest).toBe("A round of practice, not a test.");
    expect(EN.rounds.why.all()).toMatch(/don’t mean it’s gone.*Driving and being alone are still for the doctor to decide/);
    expect(EN.rounds.why.more("Papa")).toMatch(/daily life/);
    expect(EN.rounds.why.less("Papa")).toMatch(/this week, even if it looks like tiredness\..*suddenly.*emergency number now/);
    expect(EN.rounds.why.same("Papa")).toMatch(/only at the side they miss\..*other side too, call your local emergency number now/);
    expect(EN.week.each).toMatch(/[Rr]esting days are fine/);
    expect(EN.family.remindB).toMatch(/never messages you/);
    expect(EN.steps.invite).toMatch(/[Ii]nvite/);
    expect(EN.therapist.ask.length).toBeGreaterThanOrEqual(3);
    expect(en.families.first[0].t).toMatch(/therapist/);
    expect(en.devicesPage.tryB).toMatch(/neglect/);
    expect(ALONG.en.beside).toMatch(/[Mm]ake sure someone is with them/);
    expect(ALONG.en.check).toMatch(/finish it on their own/);
    expect(ALONG.en.well).toMatch(/stays with them.*a few minutes.*chest pain or seem confused.*emergency number/);
  });
  it.each<[string, string, RegExp]>([
    ["the safety page begins with the signs of a stroke", "family/web/src/content/docs/safety.md", /## Emergencies[\s\S]+## Before you start[\s\S]+seizure[\s\S]+## A safe place to practise[\s\S]+steady chair with a back[\s\S]+open flames/i],
    ["and opens without the internet", "family/scripts/offline.ts", /OFFLINE_PAGES = \[[^\]]*"\/docs\/safety"/],
    ["a hint is one slow swell", "family/web-test/table-motion.test.ts", /never a flash/],
    ["in a headset, too, dizzy says when to call for help", "family/web/src/lib/xr-words.ts", /afterDizzy = [\s\S]{0,300}sentences\(w\.dizzyB\)/],
    ["dizzy offers no other round", "family/web/src/components/purna/play/result.tsx", /comfort !== "dizzy" && <Button id="play-again"/],
    ["and suggests an easy one next", "Assets/Scripts/Core/Next.ts", /comfort === "dizzy"\) \{\s*return \{ preset: "easy"/],
    ["and shows on the therapist's list", "family/web/src/lib/clinic.ts", /comfort === "dizzy"\) add\("dizzy"/],
    ["both sides are watched for a sudden drop, the side they notice first", "family/web/src/lib/clinic.ts", /missingOther\(sessions\)\) add\("other"[\s\S]{0,400}missingMore\(sessions\)\) add\("less"/],
    ["the side stands next to Start", "family/web/src/pages/Play.tsx", /id="play-start"[\s\S]{0,700}id="play-side"/],
    ["the therapist's page says the wrong side may be set", "family/web/src/lib/findings.ts", /id: "opposite"[\s\S]{0,400}wrong side/i],
    ["and suggests checking the visual field", "family/web/src/lib/findings.ts", /visual field/],
    ["and says when someone may be waiting for the hint", "family/web/src/lib/findings.ts", /id: "waiting"/],
    ["a simulated player has a missing field", "tools/test/bench.test.ts", /field cut without neglect .* is not read as neglect/],
    ["the sound check plays six bells, three from each side", "Assets/Scripts/Core/SoundCheck.ts", /SOUND_CHECK_PER_SIDE = 3/],
    ["the light fades as they manage alone", "Assets/Scripts/Core/CueEngine.ts", /this\.beam = Math\.max\(0, this\.beam - 1\)/],
    ["the four tables of a check ask the same", "tools/test/check.test.ts", /wherever a search stops, the count is the same on any table/],
    ["a therapist who asks for a check reads how little a small change says", "family/web/src/components/clinic/next-round.tsx", /Nobody knows yet how much a check moves by chance/],
    ["a check gives no hint and ends by itself after five minutes", "tools/test/check.test.ts", /never gives a hint, however long someone is stuck, and ends by itself after five minutes/],
    ["and still listens to tired and dizzy", "tools/test/check.test.ts", /still listens when it left someone dizzy or tired/],
    ["a link can be stopped", "family/src/api.ts", /UPDATE shares SET revoked = 1/],
    ["the sign of being watched stands on the side they notice", "family/web/src/pages/Play.tsx", /<WatchedSign[^\n]*mirrored \? "left-/],
    ["and in a headset on the button that ends the round", "family/web/src/components/purna/xr/index.ts", /o\.along\?\.watching \? w\.along\.sign\(o\.along\.watching\)/],
    ["the letters stop after two hours", "family/web/src/lib/along.ts", /ROOM_MS = 2 \* 3600_000/],
    ["everything goes", "family/src/lib/gone.ts", /page: \[[^\]]*DELETE FROM notes[^\]]+DELETE FROM shares[^\]]+DELETE FROM sessions[^\]]+DELETE FROM patients/],
    ["and at once", "family/src/api.ts", /DB\.batch\(\[leaves\(env\.DB, "page"[^\n]+GOES\.page\.map/],
  ])("in the code: %s", (_, file, what) => { expect(read(file)).toMatch(what); });
});

describe("what's checked, and what isn't solved", () => {
  it.each([...CHECKS.flatMap((c) => c.list), ...UNSOLVED].flatMap((x) => x.proof.map(([file, words]) => [x.t, file, words] as const)))("%s: %s has “%s”", (_, file, words) => { expect(read(file)).toContain(words); });
  it("SECURITY.md and the security page have nothing unsolved that this page leaves out", () => {
    for (const file of ["SECURITY.md", "family/web/src/content/docs/security.md"]) {
      const list = /## What (?:isn't|we haven't) solved yet\n([\s\S]+?)(?=\n## |\nPurna is|$)/.exec(read(file))![1].match(/^- /gm)!;
      expect(list, file).toHaveLength(UNSOLVED.length);
    }
  });
});

describe("security.txt (RFC 9116)", () => {
  const text = read("family/web/public/.well-known/security.txt"), field = (name: string) => [...text.matchAll(new RegExp(`^${name}: (.+)$`, "gm"))].map((m) => m[1]);
  it("has what it must have, once, and leads to pages Purna has", () => {
    expect(field("Contact")).toEqual([`mailto:${CONTACT}`]);
    expect(field("Canonical")).toEqual([`${SITE}/.well-known/security.txt`]);
    expect(field("Policy")).toEqual([`${SITE}/docs/security`]);
    expect(field("Preferred-Languages")).toEqual(["en"]);
    expect(field("Expires")).toHaveLength(1);
    for (const line of text.trimEnd().split("\n")) expect(line).toMatch(/^(#.*|[A-Z][A-Za-z-]+: \S.*)$/);
  });
  it("runs out less than a year after somebody last checked it, and hasn't yet", () => {
    const ends = Date.parse(field("Expires")[0]);
    expect(ends - Date.parse(CHECKED)).toBeLessThan(365 * 864e5);
    expect(ends, "security.txt has run out. Read it again, then move Expires on, and CHECKED in components/trust/answers.ts").toBeGreaterThan(Date.now());
  });
});

describe("the printed answers", () => {
  it("are three pages, with this edition's name on them", () => {
    const pdf = readFileSync(resolve(root, "family/web/public/print/it-answers.pdf")).toString("latin1"), title = `Edition ${CHECKED} ${EDITION}`;
    expect(pdf.slice(0, 5)).toBe("%PDF-");
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(3);
    const wide = [...title].map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("");      // Chrome writes a title as plain letters or as UTF-16
    expect(pdf.includes(title) || pdf.toLowerCase().includes(wide), "The answers changed after the paper was printed: run scripts/papers/it-answers.ts").toBe(true);
  });
  it("the edition changes with any answer and with anything that's kept, and the page says which one it is", () => {
    const other = structuredClone(ANSWERS), kept = structuredClone(KEPT);
    other[0].list[0].a += " ";
    kept[0].until += " ";
    expect(editionOf([ANSWERS, KEPT])).toBe(EDITION);
    expect(new Set([EDITION, editionOf([other, KEPT]), editionOf([ANSWERS, kept])]).size).toBe(3);
    show();
    expect(document.getElementById("it")!.textContent).toContain(`edition ${EDITION}, ${checkedWords}`);
  });
  it("say no where the answer is no", () => {
    expect(answer(/audited or certified/)).toMatch(/^No\./);
    expect(answer(/record who opened/)).toMatch(/^No\./);
    expect(answer(/uptime/)).toMatch(/^None\./);
    expect(answer(/agreement we can sign/)).toMatch(/^Not yet\./);
    expect(answer(/stay in our country/)).toMatch(/can’t promise/);
  });
});
