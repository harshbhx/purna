// A family's page on the site of this machine, with some rounds on it, the newest from yesterday. Gives back its key.
import { readFileSync } from "node:fs";
const demo = JSON.parse(readFileSync(new URL("../family/web/public/demo/sessions.json", import.meta.url), "utf8")).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
export async function seed(site, name = "Papa", { rounds = 6, ago = 1 } = {}) {
  const dev = Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join(""), some = demo.slice(0, rounds), last = Date.parse(some[some.length - 1].startedAt), shift = Date.now() - ago * 86_400_000 - last;
  const post = async (path, body) => { const r = await fetch(site + "/api/v1" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(`${path} ${r.status} ${JSON.stringify(j)}`); return j; };
  let code = "";
  for (const s of some) code = (await post("/sessions", { deviceId: dev, session: { ...s, sessionId: `${s.sessionId}_${dev.slice(0, 6)}`, startedAt: new Date(Date.parse(s.startedAt) + shift).toISOString() } })).pairCode ?? code;
  return (await post("/pair", { code, name })).familyKey;
}
