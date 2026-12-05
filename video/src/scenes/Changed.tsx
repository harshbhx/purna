// Every reply became a merged change. Each change is a tag on the table; a line of light grows from it and
// bends into one release line that runs to a single point: merged into Purna. The camera starts close and
// tilted, then pulls back to show the whole bundle as the count is spoken.
// Motion adapted from getdesign.md's "Converging Release Line" template (branch lines from tags converging into
// one release line, travelling pulses, a tilted close-up that pulls back, a pill landing on the end dot),
// redrawn in the film's own light, on the table, with no board.
// Everything comes from src/research.json, so a new change is a new tag and a new line.
import React from "react";
import { useCurrentFrame } from "remotion";
import { leaving, useExit } from "../clock";
import { at, clamp01, cue, inOut, lerp, out, prog } from "../lib";
import { Backdrop } from "../kit";
import { Lamp } from "../motion";
import { RESEARCH, TOKENS } from "../research";
import type { SceneScript } from "../script";
import { C, F, FPS } from "../theme";
import { Count, HALO, Line, soft } from "../ui";

/** A list as a sentence: "A, B and C". */
export const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
/** When each change lights (seconds into the scene). The sound for it uses the same numbers (scripts/score.py). */
export const changeTimes = (s: SceneScript) => {
  const said = s.vo[1] ?? "", l2 = cue(s, 2), n = RESEARCH.changes.length;
  let late = 0;
  return RESEARCH.changes.map((c) => {
    const key = c.text.slice(0, 13);
    return said.includes(key) ? at(s, 1, key) + 0.1 : l2 + 0.05 + (late++ / Math.max(1, n)) * 0.9;
  });
};

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// The plane the lines are drawn on, and the release line across it.
const PW = 1800, PH = 860, MAIN = 430, END = 1650;
const ROWS = [-345, -232, -119, 34, 147, 260];   // tag tops, relative to the release line: three above, three below

type Cam = [number, number, number, number, number, number];   // x, y, z, rotateX, rotateY, rotateZ
const camAt = (keys: [number, ...Cam][], t: number): Cam => {
  if (t <= keys[0][0]) return keys[0].slice(1) as Cam;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) { const k = inOut((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v as number, b[j + 1] as number, k)) as Cam; }
  }
  return keys[keys.length - 1].slice(1) as Cam;
};

export const Changed: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cards = RESEARCH.changes, n = cards.length;
  const lit = changeTimes(s), l1 = cue(s, 1), l2 = cue(s, 2);
  const draw0 = 0.35, drawSpan = Math.max(1.6, l1 + 0.8 - draw0);

  // where each tag sits: rows above and below the release line, staggered columns
  const cols = Math.ceil(n / ROWS.length), colW = (END - 600 - 50) / Math.max(1, cols);
  const tags = cards.map((c, i) => {
    const r = i % ROWS.length, col = Math.floor(i / ROWS.length);
    const x = 50 + col * colW + (r % 2) * colW * 0.5 + rnd(i) * colW * 0.12;
    const y = MAIN + ROWS[r];
    const up = r < 3;
    const sx = x + 10, sy = up ? y + 64 : y - 6;                     // where its line leaves the tag
    const mx = Math.min(sx + 260 + rnd(i * 3.1) * 260, END - 300);   // where it meets the bundle
    const my = MAIN + (up ? -1 : 1) * (4 + rnd(i * 5.7) * 12);
    const d = `M${sx},${sy} C${sx},${lerp(sy, my, 0.85)} ${mx - 220},${my} ${mx},${my} C${mx + 260},${my} ${END - 380},${MAIN} ${END},${MAIN}`;
    const reach = draw0 + rnd(i * 1.7) * 0.55 * drawSpan;
    return { c, i, x, y, up, d, reach };
  });
  // a few strands from beyond the edge, so the bundle reads as more than the tags on screen
  const edge = Array.from({ length: 5 }, (_, j) => {
    const up = j % 2 === 0, y = MAIN + (up ? -1 : 1) * (60 + rnd(90 + j) * 300), mx = 320 + rnd(70 + j) * 700, my = MAIN + (up ? -1 : 1) * (3 + j * 2);
    return { d: `M-60,${y} C200,${y} ${mx - 260},${my} ${mx},${my} C${mx + 260},${my} ${END - 380},${MAIN} ${END},${MAIN}`, reach: draw0 + 0.2 + rnd(80 + j) * 0.5 * drawSpan };
  });

  // the camera: close and tilted while the first lines draw, then it pulls back as the changes are named
  const cam = camAt([
    [0, 330, -40, 620, 52, -4, -11],
    [l1, 220, -70, 680, 52, -4, -12],
    [l1 + 1.9, 0, -26, 40, 33, 0, 0],
    [l2 + 3.5, -30, -34, 90, 32, 0, 1],
  ], t);
  const release = l2 - 0.15;
  const dot = prog(frame, release - 0.3, 0.4) * (1 + 0.25 * Math.max(0, Math.sin((t - release) * 4)) * clamp01((t - release) / 0.2));
  const pill = prog(frame, release, 0.45);
  const o1 = useExit(1), o3 = useExit(2), p3 = prog(frame, l2 - 0.1, 0.6);

  const line = (d: string, start: number, k: number, key: string, glowAt?: number) => {
    const shown = prog(frame, start, Math.max(0.5, drawSpan * 0.45), out);
    if (shown <= 0) return null;
    const pulseOn = glowAt !== undefined && t > glowAt && shown > 0.98;
    const per = 2.2 + rnd(k * 4.1) * 1.1, u = (((t - (glowAt ?? 0) + rnd(k * 9.3) * per) % per) + per) % per / per;
    const warm = glowAt === undefined ? 0 : prog(frame, glowAt, 0.5);
    return (
      <g key={key}>
        <path d={d} fill="none" stroke={warm > 0.5 ? C.gold : C.cream} strokeWidth={1.6} strokeOpacity={0.32 + 0.38 * warm} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - shown} strokeLinecap="round" />
        {pulseOn && <path d={d} fill="none" stroke={C.flame} strokeWidth={3} strokeOpacity={0.95} pathLength={1} strokeDasharray="0.06 2" strokeDashoffset={0.06 - u * 1.1} strokeLinecap="round" />}
      </g>
    );
  };

  return (
    <Backdrop level={0.5} exposure={0.7} blur={8} dim={0.6} view={{ cx: 500, cy: 300, from: 1.12, to: 1.18, drift: -14 }}>
      <div style={{ position: "absolute", inset: 0, perspective: 1800, perspectiveOrigin: "960px 520px", ...leaving(o1) }}>
        <div style={{ position: "absolute", left: 960 - PW / 2, top: 520 - PH / 2, width: PW, height: PH, transformStyle: "preserve-3d",
          transform: `translate3d(${cam[0]}px, ${cam[1]}px, ${cam[2]}px) rotateX(${cam[3]}deg) rotateY(${cam[4]}deg) rotateZ(${cam[5]}deg)` }}>
          <svg width={PW} height={PH} viewBox={`0 0 ${PW} ${PH}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {line(`M-60,${MAIN} L${END},${MAIN}`, draw0 - 0.2, 0, "main", release)}
            {edge.map((e, j) => line(e.d, e.reach, 50 + j, `e${j}`))}
            {tags.map((g) => line(g.d, g.reach, g.i + 1, `t${g.i}`, lit[g.i]))}
            <circle cx={END} cy={MAIN} r={9 * dot} fill={C.flame} style={{ filter: "drop-shadow(0 0 10px rgba(255,200,110,.9))" }} />
          </svg>
          {tags.map((g) => {
            const a = prog(frame, g.reach, 0.35), on = prog(frame, lit[g.i], 0.45);
            if (a <= 0) return null;
            return (
              <div key={g.c.pr} style={{ position: "absolute", left: g.x, top: g.y, width: 300, display: "flex", alignItems: "flex-start", gap: 10, opacity: a * (0.5 + 0.5 * on), transform: `translateY(${(1 - a) * 10}px)`, textShadow: HALO }}>
                <Lamp at={lit[g.i]} s={3.4} i={g.i} style={{ marginTop: -6 }} />
                <div>
                  <div style={{ fontFamily: F.sans, fontSize: 24, lineHeight: 1.22, color: C.cream }}>{g.c.text}</div>
                  <div style={{ ...soft, fontSize: 20, color: C.gold, opacity: on, fontVariantNumeric: "tabular-nums", marginTop: 2 }}>#{g.c.pr}</div>
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: END, top: MAIN - 78, transform: `translate(-50%, ${(1 - pill) * 14}px)`, opacity: pill, whiteSpace: "nowrap", ...soft, fontSize: 34, color: C.flame, textShadow: HALO }}>
            Merged into Purna
          </div>
        </div>
      </div>
      <Line text="Their feedback became changes." from={0.2} y={78} w={1700} size={84} />
      <div style={{ position: "absolute", left: 0, width: 1920, top: 846, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 24, ...soft, fontSize: 62, lineHeight: 1, color: C.cream, opacity: p3, transform: `translateY(${(1 - p3) * 20}px)`, textShadow: HALO, ...leaving(o3) }}>
        <span style={{ color: C.gold, fontVariantNumeric: "tabular-nums" }}><Count at={l2 - 0.1} to={TOKENS.repliers} dur={0.7} /></span>
        <span>replies</span>
        <svg width={90} height={40} viewBox="0 0 96 44" style={{ alignSelf: "center", margin: "0 4px", overflow: "visible" }}>
          <path d="M4 22 H84 M66 6 L86 22 L66 38" fill="none" stroke={C.gold} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - prog(frame, l2 + 0.4, 0.5)} />
        </svg>
        <span style={{ color: C.gold, fontVariantNumeric: "tabular-nums" }}><Count at={l2 + 0.75} to={TOKENS.changes} dur={0.7} /></span>
        <span>merged pull requests</span>
      </div>
    </Backdrop>
  );
};
