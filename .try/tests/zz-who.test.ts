// Who may what: every address asked with every kind of key, and what came of it.
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import type { Env } from "../src/api";
import { handleApi } from "../src/api";
import { base, world, type J } from "./zz-world";
import { session } from "./helpers";

let ip = 0;
async function raw(method: string, path: string, auth: string | undefined, body?: unknown) {
  ip++;
  const headers: Record<string, string> = { "cf-connecting-ip": `10.9.${(ip >> 8) & 255}.${ip & 255}` };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (auth) headers.authorization = "Bearer " + auth;
  const r = await handleApi(new Request("https://purna.byharsh.cv/api/v1" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), base as Env);
  const text = r.status === 204 ? "" : await r.text();
  return { status: r.status, text, code: r.status >= 400 ? ((JSON.parse(text) as J).error.code as string) : "" };
}
it("asks everything as everybody", { timeout: 600_000 }, async () => {
  const rows: string[] = [], day = new Date().toISOString().slice(0, 10);
  const asks: [string, string, (w: Awaited<ReturnType<typeof world>>) => [string, string, unknown?]][] = [
    ["GET /me", "", () => ["GET", "/me"]], ["GET /me/all", "", () => ["GET", "/me/all"]], ["GET /me/sessions/:theirs", "", (w) => ["GET", `/me/sessions/${w.s1.sessionId}`]], ["DELETE /me/sessions/:theirs", "", (w) => ["DELETE", `/me/sessions/${w.s1.sessionId}`]],
    ["GET /me/sessions/:nobody's", "", (w) => ["GET", `/me/sessions/${w.s3.sessionId}`]], ["DELETE /me/sessions/:nobody's", "", (w) => ["DELETE", `/me/sessions/${w.s3.sessionId}`]],
    ["POST /me/import", "", () => ["POST", "/me/import", { session: session() }]], ["POST /me/import :theirs", "", (w) => ["POST", "/me/import", { session: w.s1 }]], ["POST /me/import :nobody's", "", (w) => ["POST", "/me/import", { session: w.s3 }]],
    ["PUT /me/noticed", "", () => ["PUT", "/me/noticed", { day, kinds: ["pills"] }]], ["POST /me/shares", "", () => ["POST", "/me/shares", {}]], ["PATCH /me/shares/:theirs", "", (w) => ["PATCH", `/me/shares/${w.a.id}`, {}]], ["DELETE /me/shares/:theirs", "", (w) => ["DELETE", `/me/shares/${w.b.id}`]],
    ["DELETE /me", "", () => ["DELETE", "/me", { confirm: "Papa" }]],
    ["GET /doctor", "", () => ["GET", "/doctor"]], ["POST /doctor/notes", "", () => ["POST", "/doctor/notes", { text: "x" }]], ["DELETE /doctor/notes/:A's", "", (w) => ["DELETE", `/doctor/notes/${w.note}`]],
    ["POST /doctor/plan", "", () => ["POST", "/doctor/plan", { preset: "easy", hintDelayS: 4 }]], ["POST /doctor/plan stands", "", () => ["POST", "/doctor/plan", { preset: "easy", hintDelayS: 4, stands: true }]], ["DELETE /doctor/plan", "", () => ["DELETE", "/doctor/plan"]],
    ["PUT /doctor/amount", "", () => ["PUT", "/doctor/amount", { minutes: 10, days: 3 }]], ["DELETE /doctor/amount", "", () => ["DELETE", "/doctor/amount"]],
    ["GET /devices/:theirs/next", "", (w) => ["GET", `/devices/${w.dev}/next`]], ["POST /sessions :theirs", "", (w) => ["POST", "/sessions", { deviceId: w.dev, session: session() }]], ["POST /along", "", () => ["POST", "/along"]], ["GET /health", "", () => ["GET", "/health"]],
  ];
  const who = ["nobody", "the family", "another family", "link A", "link B", "another family's link", "a stopped link", "a link that ran out", "a deleted family", "a deleted family's link", "the glasses' own id", "a pairing code"];
  rows.push(["", ...who].join(" | "));
  for (const [name, , how] of asks) {
    const cells: string[] = [];
    for (const k of who) {
      const w = await world(), o = await world(), key: Record<string, string | undefined> = {
        nobody: undefined, "the family": w.key, "another family": o.key, "link A": w.a.token, "link B": w.b.token, "another family's link": o.a.token, "the glasses' own id": w.dev, "a pairing code": "PETAL-222222222222222222", "a stopped link": w.b.token, "a link that ran out": w.b.token, "a deleted family": o.key, "a deleted family's link": o.a.token,
      };
      if (k === "a stopped link") await raw("DELETE", `/me/shares/${w.b.id}`, w.key);
      if (k === "a link that ran out") await env.DB.prepare("UPDATE shares SET expires_at = ? WHERE id = ?").bind(Date.now() - 1000, w.b.id).run();
      if (k.startsWith("a deleted")) await raw("DELETE", "/me", o.key, { confirm: "Papa" });
      const [m, p, b] = how(w), r = await raw(m, p, key[k], b);
      cells.push(`${r.status}${r.code ? " " + r.code : ""}`);
      // Whoever was let in on somebody else's page has read or changed what isn't theirs.
      if (r.status === 200 && m === "GET" && /another|deleted/.test(k) && r.text.includes(w.s1.sessionId as string)) cells[cells.length - 1] += " !! READ";
    }
    rows.push([name, ...cells].join(" | "));
  }
  console.log(rows.join("\n"));
  expect(rows.length).toBeGreaterThan(10);
});
