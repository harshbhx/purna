// Puts them on a page of a local server: send.mjs <rounds.json> <name> [port]
import { readFileSync, writeFileSync } from "node:fs";
const [file, name, port = "8984"] = process.argv.slice(2), base = `http://localhost:${port}/api/v1`, all = JSON.parse(readFileSync(file, "utf8"));
const ask = async (method, path, body, auth) => { const r = await fetch(base + path, { method, headers: { "content-type": "application/json", ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = r.status === 204 ? null : await r.json(); if (!r.ok) throw Object.assign(new Error(`${method} ${path} ${r.status} ${JSON.stringify(j)}`), { status: r.status }); return j; };
const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const { pairCode } = await ask("POST", "/sessions", { deviceId: hex(), session: all[0] }), { familyKey } = await ask("POST", "/pair", { code: pairCode, name });
let sent = 1, slowed = 0; const t0 = Date.now();
for (const s of all.slice(1)) for (;;) { try { await ask("POST", "/me/import", { session: s }, familyKey); sent++; break; } catch (e) { if (e.status !== 429) throw e; slowed++; await new Promise((ok) => setTimeout(ok, 5000)); } }
const share = await ask("POST", "/me/shares", { days: 30 }, familyKey);
console.log(JSON.stringify({ name, sent, slowed, seconds: Math.round((Date.now() - t0) / 1000), familyKey, token: share.token }));
writeFileSync(file.replace(/\.json$/, ".keys.json"), JSON.stringify({ familyKey, token: share.token }));
