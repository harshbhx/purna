// Makes demo sessions from the real Purna engine driven by the simulated players in tools/test/bench.ts.
// Output: samples/*.json (one purna.session.v1 each), web/public/demo/sessions.json (the same, for the example family page),
// web/public/demo/checks.json (that family's checks) and web/public/demo/clinic.json (the example clinic, scripts/example-clinic.ts). Every round is by a simulated player.
// Usage: npm run sample            (writes files)
//        npm run sample -- --post https://purna.byharsh.cv <deviceId>   (also sends them)

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runPerson, runPlayer, type Player } from "../../tools/test/bench";
import { makeSessionId } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Comfort } from "../../Assets/Scripts/Core/PurnaTypes";
import { summarySentence } from "../../Assets/Scripts/Core/Report";
import { scoreSoundCheck, soundCheckPlan } from "../../Assets/Scripts/Core/SoundCheck";
import { exampleClinic } from "./example-clinic";

// A two-week demo story (picked seeds, labelled as simulated): left finds climb 2 → 5, then a
// steadier week. Every number below still comes from the real engine and the bench players.
// Some days start with line halving, and each session ends with the one-tap "how did that feel?".
// The newest day starts with the sound check (this simulated player places every bell correctly).
const plan: { day: number; player: Player; seed: number; hintDelayS: number; bisect?: boolean; comfort: Comfort }[] = [
  { day: 13, player: "leftNeglect", seed: 6, hintDelayS: 6, bisect: true, comfort: "fine" },
  { day: 12, player: "leftNeglect", seed: 1, hintDelayS: 6, comfort: "tired" },
  { day: 10, player: "leftNeglect", seed: 5, hintDelayS: 6, comfort: "fine" },
  { day: 9, player: "leftNeglect", seed: 2, hintDelayS: 6, bisect: true, comfort: "fine" },
  { day: 7, player: "leftNeglect", seed: 4, hintDelayS: 6, comfort: "tired" },
  { day: 6, player: "leftNeglect", seed: 3, hintDelayS: 6, comfort: "fine" },
  { day: 4, player: "objectNeglect", seed: 17, hintDelayS: 6, bisect: true, comfort: "fine" },
  { day: 2, player: "leftNeglect", seed: 7, hintDelayS: 6, comfort: "fine" },
  { day: 1, player: "healthy", seed: 19, hintDelayS: 6, bisect: true, comfort: "fine" },
];

const dir = join(process.cwd(), "samples");
mkdirSync(dir, { recursive: true });
const base = Date.UTC(2026, 11, 3, 4, 0, 0); // 3 Dec 2026, 09:30 IST
const out = plan.map((p, i) => {
  const s = runPlayer(p.player, p.seed, { hintDelayS: p.hintDelayS, bisect: !!p.bisect });
  s.comfort = p.comfort; // as if tapped on the report card (the engine's setComfort)
  if (i === plan.length - 1) {
    const order = soundCheckPlan(p.seed);
    s.soundCheck = scoreSoundCheck(order, order.slice(), "L"); // as the engine's setSoundCheck saves it
  }
  s.summary = summarySentence(s);
  const t = base - p.day * 86400000;
  s.startedAt = new Date(t).toISOString();
  s.sessionId = makeSessionId(t, (i + 1) / 10);
  const file = join(dir, `${String(i + 1).padStart(2, "0")}-${p.player}.json`);
  writeFileSync(file, JSON.stringify(s, null, 2) + "\n");
  return s;
});
// Two checks, before and after most of that practice (Core/Check.ts).
const checks = ([[13, "A", 6, 9], [3, "B", 18, 31]] as const).map(([day, form, edge, seed], i) => {
  const s = runPerson("leftNeglect", seed, { edge, cued: edge, pace: [1.4, 3.1], patience: 18, repeats: 0.1 }, { check: form }), t = base - day * 86400000 + 7 * 3600000;
  s.comfort = "fine";
  s.startedAt = new Date(t).toISOString();
  s.sessionId = makeSessionId(t, (i + 91) / 100);
  return s;
});
// The example family page and the previews on the public pages read this copy.
mkdirSync(join(process.cwd(), "web", "public", "demo"), { recursive: true });
writeFileSync(join(process.cwd(), "web", "public", "demo", "sessions.json"), JSON.stringify(out) + "\n");
writeFileSync(join(process.cwd(), "web", "public", "demo", "checks.json"), JSON.stringify(checks) + "\n");
writeFileSync(join(process.cwd(), "web", "public", "demo", "clinic.json"), JSON.stringify(exampleClinic) + "\n");
console.log(`wrote ${out.length} sessions to samples/ and web/public/demo/sessions.json, and ${exampleClinic.people.length} people to web/public/demo/clinic.json`);

const i = process.argv.indexOf("--post");
if (i > 0) {
  const origin = process.argv[i + 1];
  const deviceId = process.argv[i + 2];
  if (!origin || !/^[0-9a-f]{32}$/.test(deviceId ?? "")) throw new Error("usage: --post <origin> <32-hex deviceId>");
  for (const s of out) {
    const r = await fetch(origin + "/api/v1/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deviceId, session: s }),
    });
    console.log(r.status, await r.text());
  }
}
