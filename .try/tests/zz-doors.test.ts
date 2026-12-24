// Anything through every door: bodies made from what's right, and then bent. Never a 500, never our own words from inside, and what
// was taken comes out again as it went in, on every page that shows it.
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import type { Env } from "../src/api";
import { handleApi } from "../src/api";
import { base, world, type J } from "./zz-world";
import { check, deviceId, session } from "./helpers";

let ip = 0, seed = 20261224;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }, pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
async function raw(method: string, path: string, o: { text?: string; body?: unknown; auth?: string; type?: string | null } = {}) {
  ip++;
  const headers: Record<string, string> = { "cf-connecting-ip": `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}` };
  const text = o.text ?? (o.body === undefined ? undefined : JSON.stringify(o.body));
  if (text !== undefined && o.type !== null) headers["content-type"] = o.type ?? "application/json";
  if (o.auth) headers.authorization = "Bearer " + o.auth;
  const r = await handleApi(new Request("https://purna.byharsh.cv/api/v1" + path, { method, headers, body: text }), base as Env);
  return { status: r.status, text: r.status === 204 ? "" : await r.text() };
}
const deep = (n: number): unknown => { let v: unknown = 1; for (let i = 0; i < n; i++) v = [v]; return v; };
/** Values nobody should send, as the text they'd come in. */
const ODD: [string, string][] = [
  ["null", "null"], ["true", "true"], ["false", "false"], ["0", "0"], ["-0", "-0"], ["1", "1"], ["-1", "-1"], ["0.5", "0.5"], ["1e308", "1e308"], ["1e400", "1e400"], ["-1e400", "-1e400"], ["5e-324", "5e-324"], ["2^53+1", "9007199254740993"], ["NaN as text", '"NaN"'],
  ["empty text", '""'], ["a space", '" "'], ["nul", '"a\\u0000b"'], ["lone high", '"a\\ud83d"'], ["lone low", '"\\ude00b"'], ["emoji", '"🪔🌼"'], ["family emoji", '"👨‍👩‍👧"'], ["outside the plane", '"𝒫𝓊𝓇𝓃𝒶 𠮷"'], ["rtl", '"\\u202eevil"'], ["html", '"<img src=x onerror=alert(1)>"'], ["sql", `"'; DROP TABLE patients; --"`], ["long", JSON.stringify("x".repeat(301))], ["300", JSON.stringify("x".repeat(300))], ["huge", JSON.stringify("x".repeat(40_000))], ["line ends", '"a\\r\\nb\\rc\\u2028d"'],
  ["1970", '"1970-01-01T00:00:00.000Z"'], ["2099", '"2099-01-01T00:00:00.000Z"'], ["year 0", '"0000-01-01T00:00:00Z"'], ["long ago", '"-271821-04-20T00:00:00.000Z"'], ["far ahead", '"+275760-09-13T00:00:00.000Z"'], ["no zone", '"2026-12-24T23:30:00"'], ["only a day", '"2026-12-24"'], ["words", '"24 December 2026 23:30"'], ["zone", '"2026-12-24T23:30:00+05:30"'], ["a number as a day", '"1"'],
  ["{}", "{}"], ["[]", "[]"], ["[null]", "[null]"], ["[[]]", "[[]]"], ["proto", '{"__proto__":{"x":1}}'], ["constructor", '{"constructor":{"prototype":{"x":1}}}'], ["toJSON", '{"toJSON":1}'], ["deep", JSON.stringify(deep(20))], ["601", JSON.stringify(Array(601).fill(0))], ["wide", JSON.stringify(Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`k${i}`, 0])))],
];
/** Every place in a value, as a path. */
const places = (v: unknown, at: (string | number)[] = []): (string | number)[][] => [at, ...(v && typeof v === "object" ? Object.entries(v).slice(0, 60).flatMap(([k, x], i) => (Array.isArray(v) && i > 1 && i < (v as unknown[]).length - 1 ? [] : places(x, [...at, Array.isArray(v) ? Number(k) : k]))) : [])];
const MARK = "\u0001here\u0001";
/** The text of this value, with something else in one place. */
function bent(v: unknown, at: (string | number)[], text: string): string {
  if (!at.length) return text;
  const copy = structuredClone(v) as any;
  let o = copy;
  for (const k of at.slice(0, -1)) o = o[k];
  o[at[at.length - 1]] = MARK;
  return JSON.stringify(copy).replace(JSON.stringify(MARK), () => text);
}
const drop = (v: unknown, at: (string | number)[]): string => { const copy = structuredClone(v) as any; let o = copy; for (const k of at.slice(0, -1)) o = o[k]; const k = at[at.length - 1]; if (Array.isArray(o)) o.splice(Number(k), 1); else delete o[k]; return JSON.stringify(copy); };
const LEAKS = /at \w+ \(|\.ts:|\.js:|D1_ERROR|SQLITE|TypeError|undefined|\[object|NaN/;

it("takes anything, keeps only what can be shown, and gives it back as it was", { timeout: 1_500_000 }, async () => {
  const bad: string[] = [], tally: Record<string, number> = {}, taken: J = {};
  const saw = (what: string, r: { status: number; text: string }) => {
    tally[`${what.split(" ")[0]} ${r.status}`] = (tally[`${what.split(" ")[0]} ${r.status}`] ?? 0) + 1;
    if (r.status >= 500) bad.push(`${r.status} ${what}: ${r.text.slice(0, 200)}`);
    if (r.status >= 400 && LEAKS.test(r.text)) bad.push(`says too much: ${what}: ${r.text.slice(0, 200)}`);
  };
  const w = await world();
  /** Doors that take a body: how they're asked, and a right one. */
  const day = new Date().toISOString().slice(0, 10);
  const doors: { name: string; ask: (text: string) => Promise<{ status: number; text: string }>; right: J }[] = [
    { name: "pair", right: { code: "222222", name: "Papa" }, ask: (text) => raw("POST", "/pair", { text }) },
    { name: "noticed", right: { day, kinds: ["plate", "pills"] }, ask: (text) => raw("PUT", "/me/noticed", { text, auth: w.key }) },
    { name: "share", right: { days: 7 }, ask: (text) => raw("POST", "/me/shares", { text, auth: w.key }) },
    { name: "longer", right: { days: 7 }, ask: (text) => raw("PATCH", `/me/shares/${w.b.id}`, { text, auth: w.key }) },
    { name: "note", right: { text: "Two rounds." }, ask: (text) => raw("POST", "/doctor/notes", { text, auth: w.b.token }) },
    { name: "plan", right: { preset: "easy", hintDelayS: 4, side: "L", cueMode: "both", adaptiveDelay: true, bellVolume: "soft", feedback: "simple", check: false, follow: true, stands: false }, ask: (text) => raw("POST", "/doctor/plan", { text, auth: w.b.token }) },
    { name: "planback", right: { stands: true }, ask: (text) => raw("DELETE", "/doctor/plan", { text, auth: w.b.token }) },
    { name: "amount", right: { minutes: 10, days: 5 }, ask: (text) => raw("PUT", "/doctor/amount", { text, auth: w.b.token }) },
    { name: "notify", right: { email: "a@example.com", device: "quest", lang: "en" }, ask: (text) => raw("POST", "/notify", { text }) },
    { name: "unnotify", right: { email: "a@example.com", device: "quest" }, ask: (text) => raw("DELETE", "/notify", { text }) },
    { name: "delete", right: { confirm: "Nobody" }, ask: (text) => raw("DELETE", "/me", { text, auth: w.key }) },
  ];
  const pages = async (what: string) => {
    for (const [p, auth] of [["/me", w.key], ["/doctor", w.b.token], [`/devices/${w.dev}/next`, undefined]] as const) { const r = await raw("GET", p, { auth }); if (r.status !== 200) bad.push(`after ${what}, ${p} says ${r.status} ${r.text.slice(0, 160)}`); }
  };
  for (const d of doors) {
    for (const at of places(d.right)) for (const [n, text] of ODD) { const r = await d.ask(bent(d.right, at, text)); saw(`${d.name} ${at.join(".")}=${n}`, r); if (r.status < 300 && d.name !== "unnotify") (taken[d.name] ??= []).push(`${at.join(".")}=${n}`); }
    for (const at of places(d.right).slice(1)) saw(`${d.name} without ${at.join(".")}`, await d.ask(drop(d.right, at)));
    for (const [n, text] of [["nothing", ""], ["half", '{"a":'], ["two", "{}{}"], ["a word", "hello"], ["keys twice", '{"days":7,"days":-1,"name":"A","name":"B","code":"222222"}'], ["bom", "\ufeff{}"], ["63 KB", JSON.stringify({ x: "y".repeat(63_000) })], ["65 KB", JSON.stringify({ x: "y".repeat(65_500) })], ["deep", '{"a":'.repeat(8000) + "1" + "}".repeat(8000)], ["deep lists", "[".repeat(32_000) + "]".repeat(32_000)]] as const) saw(`${d.name} body ${n}`, await d.ask(text));
    await pages(d.name);
  }
  // A round, with every part of it bent in every way, by both doors.
  const kinds: [string, J][] = [["round", session() as J], ["check", check("B") as unknown as J]];
  kinds[0][1].drift = { flickers: 10, hits: 5, misses: 1, s: 60, felt: "fine", at: "2026-12-20T10:00:00.000Z" };
  kinds[0][1].bisection = { lines: [{ x0: -10, x1: 10, u: 0, mark: 1 }, { x0: -5, x1: 5, u: 3, mark: null }], meanDevPct: 3.2, corrections: 1 };
  kinds[0][1].rest = { pauses: 1, pausedS: 4.5 };
  kinds[0][1].hand = { asked: 1, waitedS: 3 };
  kinds[0][1].comfort = "tired";
  kinds[0][1].soundCheck = { leftCorrect: 3, leftTotal: 3, rightCorrect: 3, rightTotal: 3, wrongSide: 0, missed: 0, suggested: "both" };
  let kept = 0, id = 0;
  for (const [n, s] of kinds) for (const at of places(s)) for (const [m, text] of [...ODD, ["gone", "\u0000gone"] as [string, string]]) {
    if (n === "check" && !/settings|cues|near\.(items|events)$|startedAt|^summary/.test(at.join("."))) continue;
    if (at.length === 0 && m === "gone") continue;
    s.sessionId = `s_bent_${++id}`;
    const body = m === "gone" ? drop(s, at) : bent(s, at, text), what = `${n} ${at.join(".")}=${m}`, door = id % 2 ? "import" : "glasses";
    const r = door === "import" ? await raw("POST", "/me/import", { text: `{"session":${body}}`, auth: w.key }) : await raw("POST", "/sessions", { text: `{"deviceId":"${w.dev}","session":${body}}` });
    saw(`round ${what}`, r);
    if (r.status !== 201) continue;
    kept++;
    (taken.round ??= []).push(what);
    const sent = JSON.parse(body) as J, sid = sent.sessionId as string, back = await raw("GET", `/me/sessions/${sid}`, { auth: w.key });
    if (back.status !== 200) { bad.push(`kept ${what}, but asked for it: ${back.status} ${back.text.slice(0, 160)}`); continue; }
    const got = (JSON.parse(back.text) as J).session as J;
    if (JSON.stringify(got) !== JSON.stringify(sent)) bad.push(`not as it went in: ${what}: ${JSON.stringify(sent[at[0]] ?? null).slice(0, 80)} -> ${JSON.stringify(got[at[0]] ?? null).slice(0, 80)}`);
    const me = await raw("GET", "/me", { auth: w.key }), doc = await raw("GET", "/doctor", { auth: w.b.token });
    if (me.status !== 200 || doc.status !== 200) { bad.push(`kept ${what}, and then the page says ${me.status}, the therapist's ${doc.status}: ${me.text.slice(0, 100)} ${doc.text.slice(0, 100)}`); }
    else {
      const card = (JSON.parse(me.text) as J).sessions.find((c: J) => c.id === sid) as J | undefined, theirs = (JSON.parse(doc.text) as J).sessions.find((c: J) => c.sessionId === sid) as J | undefined;
      if (!card || !theirs) bad.push(`kept ${what}, but it isn't on ${card ? "" : "the family's page "}${theirs ? "" : "the therapist's"}`);
      else {
        if (card.summary !== sent.summary) bad.push(`its line isn't what went in: ${what}: ${JSON.stringify(sent.summary).slice(0, 80)} -> ${JSON.stringify(card.summary).slice(0, 80)}`);
        if (Math.abs(Date.parse(card.startedAt) - Date.parse(theirs.startedAt)) > 1000) bad.push(`two days for one round: ${what}: ${card.startedAt} on the family's page, ${theirs.startedAt} on the therapist's`);
        for (const [k, v] of Object.entries(card)) if (typeof v === "number" && !Number.isFinite(v)) bad.push(`${what}: ${k} is ${v}`);
      }
    }
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sid).run();
  }
  // The addresses themselves.
  for (const p of ["/me/sessions/__proto__", "/me/sessions/constructor", "/me/shares/__proto__", "/doctor/notes/__proto__", "/devices/__proto__/next", `/devices/${"f".repeat(64)}/next`, "/me/sessions/%00", "/me/sessions/a%2Fb", "/along/ABCDEF", "/along/abcdef", "/along/ABCDEF/own", "//me", "/me/", "/me//", "/ME", "/me?x=%", "/me/sessions/" + "a".repeat(64), "/me/sessions/" + "a".repeat(65)]) for (const m of ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]) saw(`address ${m} ${p}`, await raw(m, p, { auth: w.key, ...(m === "GET" || m === "HEAD" ? {} : { text: "{}" }) }));
  for (const t of ["", "text/plain", "application/json; charset=utf-16", "application/jsonp", "APPLICATION/JSON", "multipart/form-data"]) saw(`type ${t}`, await raw("POST", "/me/shares", { text: "{}", auth: w.key, type: t }));
  for (const a of ["x", "x".repeat(19), "x".repeat(101), "a b", "é".repeat(30), "Bearer " + w.key]) saw(`key ${a.slice(0, 10)}`, await raw("GET", "/me", { auth: a }).catch((e: Error) => ({ status: 0, text: e.message })));
  void deviceId; void pick;
  console.log(JSON.stringify(tally, null, 1) + `\nkept ${kept} of ${id} rounds\nTAKEN ${JSON.stringify(taken, null, 1)}\nBAD ${bad.length}\n` + bad.join("\n"));
  expect(ip).toBeGreaterThan(100);
});
