// We asked the people who study neglect: a reach map. The world is a field of small lights that wakes from the
// west; an email arcs out from India to each country we wrote to, and a lamp lights where it lands; the counters
// climb with the arrivals. Then the replies light, one lamp each.
// Motion adapted from getdesign.md's "Website Kit Scale and Reach" template (counters, a dot field that lights
// from the left, pins that land one by one), redrawn here in the film's own light, with no cards.
// Every number is counted from src/research.json; the map is Natural Earth land (src/data/worlddots.json).
import React from "react";
import { useCurrentFrame } from "remotion";
import { back, clamp01, cue, lineTimes, prog } from "../lib";
import { Backdrop } from "../kit";
import { Ink, LampMark, Leave } from "../motion";
import { RESEARCH } from "../research";
import type { SceneScript } from "../script";
import WORLD from "../data/worlddots.json";
import { C, F, FPS } from "../theme";
import { Count, HALO, Line, SHADOW, soft } from "../ui";

const rnd = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

type Region = "Europe" | "Asia" | "Middle East" | "North America" | "South America" | "Africa" | "Oceania";
/** Where each country sits (lat, lon) and which region label counts it. A country missing here still counts. */
const PLACES: Record<string, [number, number, Region]> = {
  India: [21, 78, "Asia"], Italy: [42.8, 12.5, "Europe"], Switzerland: [46.8, 8.2, "Europe"], USA: [39, -98, "North America"],
  Germany: [51, 10.4, "Europe"], Belgium: [50.6, 4.6, "Europe"], France: [46.6, 2.4, "Europe"], UK: [53, -1.5, "Europe"],
  Netherlands: [52.2, 5.5, "Europe"], Canada: [54, -102, "North America"], Japan: [36.5, 138.5, "Asia"], Australia: [-25, 134, "Oceania"],
  Spain: [40, -3.7, "Europe"], Finland: [62, 26, "Europe"], "Hong Kong": [22.3, 114.2, "Asia"], "South Korea": [36.5, 127.8, "Asia"],
  Israel: [31.4, 35, "Middle East"], Hungary: [47.2, 19.5, "Europe"], Iceland: [64.9, -18.6, "Europe"], Norway: [61, 9, "Europe"],
  Uganda: [1.4, 32.3, "Africa"], Denmark: [56, 10, "Europe"], Lithuania: [55.2, 23.9, "Europe"], Brazil: [-10, -52, "South America"],
  China: [35, 103, "Asia"], Turkey: [39, 35, "Middle East"],
};
/** Where each region's label sits (over open water) and the point its leader line touches. */
const LABELS: Record<Region, { at: [number, number]; to: [number, number]; align: "left" | "right" }> = {
  Europe: { at: [58, -36], to: [52, 2], align: "right" },
  "North America": { at: [22, -150], to: [42, -110], align: "left" },
  "South America": { at: [-26, -104], to: [-12, -60], align: "left" },
  Africa: { at: [-24, -4], to: [0, 28], align: "right" },
  "Middle East": { at: [4, 56], to: [32, 38], align: "left" },
  Asia: { at: [12, 150], to: [30, 120], align: "left" },
  Oceania: { at: [-46, 160], to: [-28, 136], align: "left" },
};

// The map: equirectangular, placed right of the counters.
const MX = 620, MY = 318, MW = 1240;
const [LON0, LON1] = WORLD.lon, [LAT0, LAT1] = WORLD.lat;
const MH = MW * (LAT1 - LAT0) / (LON1 - LON0);
const px = (lat: number, lon: number): [number, number] => [MX + ((lon - LON0) / (LON1 - LON0)) * MW, MY + ((LAT1 - lat) / (LAT1 - LAT0)) * MH];

const Stat: React.FC<{ at: number; y: number; label: string; gold?: boolean; children: React.ReactNode }> = ({ at, y, label, gold, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.5);
  return (
    <div style={{ position: "absolute", left: 120, top: y, width: 470, opacity: p, transform: `translateY(${(1 - p) * 18}px)`, textShadow: SHADOW }}>
      <div style={{ ...soft, fontSize: 112, lineHeight: 1, color: gold ? C.gold : C.cream, fontVariantNumeric: "tabular-nums" }}>{children}</div>
      <div style={{ fontFamily: F.sans, fontSize: 28, color: gold ? C.cream : C.muted, marginTop: 6 }}>{label}</div>
    </div>
  );
};

export const Asked: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const l1 = cue(s, 1), l2 = cue(s, 2), said1 = lineTimes(s)[1];
  const n = RESEARCH.emails, r = RESEARCH.people.length, names = RESEARCH.countries;

  // The emails: one arc per country from India, launched across the second line, nearest first.
  const home = PLACES.India;
  const [hx, hy] = px(home[0], home[1]);
  const placed = names.filter((c) => PLACES[c] && c !== "India");
  const dist = (c: string) => Math.hypot(PLACES[c][0] - home[0], PLACES[c][1] - home[1]);
  const order = [...placed].sort((a, b) => dist(a) - dist(b));
  const launch0 = l1 + 0.15, span = Math.max(1.4, Math.min(2.6, said1.to - l1 - 0.4));
  const arcs = order.map((c, i) => {
    const [lat, lon, region] = PLACES[c];
    const [x, y] = px(lat, lon);
    const d = Math.hypot(x - hx, y - hy);
    const go = launch0 + (i / Math.max(1, order.length)) * span, fly = 0.35 + 0.35 * (d / 900);
    const mx = (hx + x) / 2, my = (hy + y) / 2 - Math.max(40, d * 0.32);   // the arc bows north
    return { c, region, x, y, go, land: go + fly, path: `M${hx} ${hy} Q${mx} ${my} ${x} ${y}` };
  });
  const homeAt = l1 - 0.1;   // India lights as the emails start going out
  const landed = (arcs.filter((a) => t >= a.land).length + (names.includes("India") && t >= homeAt ? 1 : 0)) + (names.length - placed.length - (names.includes("India") ? 1 : 0)) * (t >= launch0 + span ? 1 : 0);

  // The replies light one lamp each, at the times the score ticks (scripts/score.py, "asked").
  const replyAt = (k: number) => l2 + (k / r) * 1.3;

  return (
    <Backdrop level={0.42} exposure={0.66} blur={9} dim={0.62} view={{ cx: 960, cy: 300, from: 1.1, to: 1.15 }}>
      <Line text="Then we asked the people who study neglect." from={0.3} y={84} w={1680} size={78} />
      <Leave order={1}>
        <Stat at={l1 - 0.1} y={262} label="personal emails, one question each"><Count at={l1} to={n} dur={1.4} /></Stat>
        <Stat at={l1 + 0.25} y={470} label="countries and regions">{Math.min(names.length, landed)}</Stat>
        <Stat at={l2 - 0.15} y={678} label="wrote back" gold><Count at={l2} to={r} dur={1.3} /></Stat>
      </Leave>
      <Ink order={2}>
        {/* the world, waking from the west */}
        {WORLD.dots.map(([u, v], i) => {
          const wake = 0.55 + u * 1.5 + rnd(i) * 0.25;
          const a = clamp01((t - wake) / 0.3);
          if (a <= 0) return null;
          return <circle key={i} cx={MX + u * MW} cy={MY + v * MH} r={2.3} fill={C.cream} opacity={a * (0.24 + 0.2 * rnd(i * 7.7))} />;
        })}
        {/* the emails going out */}
        {arcs.map((a, i) => {
          const p = prog(frame, a.go, a.land - a.go, back);
          if (p <= 0) return null;
          const fade = 1 - 0.65 * prog(frame, a.land + 0.4, 0.8);
          return (
            <g key={a.c}>
              <path d={a.path} fill="none" stroke={C.gold} strokeWidth={1.6} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, p)} opacity={0.75 * fade} />
              <path d={a.path} fill="none" stroke={C.flame} strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray="0.06 2" strokeDashoffset={0.06 - Math.min(1, p) * 1.0} opacity={p < 1 ? 0.95 : 0} />
              <LampMark x={a.x} y={a.y + 4} at={a.land} s={2.1} i={i} />
            </g>
          );
        })}
        <LampMark x={hx} y={hy + 4} at={homeAt} s={2.6} i={99} />
        {/* the region labels, counting their own arrivals */}
        {(Object.keys(LABELS) as Region[]).map((g) => {
          const mine = arcs.filter((a) => a.region === g);
          const total = mine.length + (g === "Asia" && names.includes("India") ? 1 : 0);
          if (!total) return null;
          const first = Math.min(...mine.map((a) => a.land), g === "Asia" ? homeAt : Infinity);
          const p = prog(frame, first, 0.45);
          if (p <= 0) return null;
          const got = mine.filter((a) => t >= a.land).length + (g === "Asia" && t >= homeAt ? 1 : 0);
          const L = LABELS[g];
          const [ax, ay] = px(L.at[0], L.at[1]), [bx, by] = px(L.to[0], L.to[1]);
          const tx = L.align === "right" ? ax - 12 : ax + 12;
          return (
            <g key={g} opacity={p}>
              <path d={`M${ax} ${ay} L${bx} ${by}`} stroke={C.gold} strokeWidth={1.2} opacity={0.45} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
              <text x={tx} y={ay + 9} textAnchor={L.align === "right" ? "end" : "start"} style={{ fontFamily: F.sans, fontSize: 25, fill: C.cream, paintOrder: "stroke", stroke: "rgba(6,4,2,.85)", strokeWidth: 6 }}>
                {g} <tspan style={{ fill: C.gold, fontVariantNumeric: "tabular-nums" }}>{got}</tspan>
              </text>
            </g>
          );
        })}
        {/* one lamp per reply, under "wrote back" */}
        {Array.from({ length: r }, (_, k) => (
          <LampMark key={k} x={136 + (k % 11) * 40} y={874 + Math.floor(k / 11) * 36} at={replyAt(k)} s={1.9} i={k} />
        ))}
      </Ink>
      <Leave order={3}>
        <div style={{ position: "absolute", left: MX, top: MY + MH + 18, width: MW, textAlign: "right", fontFamily: F.sans, fontSize: 20, color: C.dim, textShadow: HALO, opacity: prog(frame, l1 + 0.6, 0.6) }}>
          Countries we wrote to, not where replies came from
        </div>
      </Leave>
    </Backdrop>
  );
};
