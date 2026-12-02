// The pieces every scene shares, drawn for this film in Purna's own look.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender, Easing, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { leaving, useExit } from "./clock";
import { clamp01, exit, prog } from "./lib";
import { Feather } from "./motion";
import { C, F, FPS, M } from "./theme";

// --- fonts: the site's own, loaded before the first frame ---
const FONTS: [string, string, string][] = [
  ["Fraunces", "fonts/fraunces.woff2", "100 900"],
  ["Atkinson Hyperlegible Next", "fonts/atkinson.woff2", "200 800"],
  ["Tiro Devanagari Hindi", "fonts/tiro.woff2", "400"],
];
export const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(
      FONTS.map(([family, file, weight]) =>
        new FontFace(family, `url(${staticFile(file)}) format("woff2")`, { weight }).load().then((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)),
      ),
    ).then(() => continueRender(handle));
  }, [handle]);
};
/** Type sits on a lit table, so it carries a soft dark halo. */
export const SHADOW = "0 2px 24px rgba(8,5,3,.75), 0 0 2px rgba(8,5,3,.5)";
/** Fraunces at its softest, the way the site sets headings. */
export const soft: React.CSSProperties = { fontFamily: F.display, fontVariationSettings: '"SOFT" 100, "WONK" 0', fontWeight: 560, letterSpacing: "-0.015em" };

// --- words that arrive: each word rises out of a mask, 70 ms apart ---
export const Words: React.FC<{ text: string; at: number; stagger?: number; style?: React.CSSProperties }> = ({ text, at, stagger = 0.07, style }) => {
  const frame = useCurrentFrame();
  return (
    <span style={style}>
      {text.split(" ").map((w, i) => {
        const p = prog(frame, at + i * stagger, 0.55);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.12em", marginBottom: "-0.12em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 105}%)`, opacity: p > 0 ? 1 : 0 }}>{w}&nbsp;</span>
          </span>
        );
      })}
    </span>
  );
};

/** A headline that comes in word by word and, if `to` is set, lifts away blurred. */
export const Line: React.FC<{ text: string; from: number; to?: number; x?: number; y: number; w?: number; size?: number; color?: string; align?: "left" | "center" | "right"; serif?: boolean }> = ({ text, from, to, x = M, y, w = 1300, size = 96, color = C.cream, align = "left", serif = true }) => {
  const frame = useCurrentFrame();
  const auto = useExit(0);
  const o = Math.max(auto, to === undefined ? 0 : prog(frame, to, 0.4, exit));
  if (frame < from * FPS - 1 || o >= 1) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, color, fontSize: size, lineHeight: 1.06, ...(serif ? soft : { fontFamily: F.sans, fontWeight: 600 }), opacity: 1 - o, filter: o > 0 ? `blur(${o * 10}px)` : undefined, transform: `translateY(${-o * 20}px)`, textShadow: SHADOW }}>
      <Words text={text} at={from} />
    </div>
  );
};

/** Plain text that fades up. */
export const Text: React.FC<{ at: number; x: number; y: number; w?: number; size?: number; color?: string; weight?: number; align?: "left" | "center" | "right"; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, x, y, w, size = 34, color = C.muted, weight = 400, align = "left", children, style }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6), o = useExit(2);
  return <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: F.sans, fontSize: size, lineHeight: 1.35, fontWeight: weight, color, opacity: p * (1 - o), transform: `translateY(${(1 - p) * 16 - o * 22}px)`, filter: o > 0 ? `blur(${o * 8}px)` : undefined, textShadow: SHADOW, ...style }}>{children}</div>;
};

/** A small honest label: what a picture is. No pill: a short line of light draws, and the words follow it. */
export const TagView: React.FC<{ at?: number; x?: number; right?: number; y: number; tone?: "gold" | "quiet"; size?: number; children: React.ReactNode }> = ({ at = 0, x, right, y, tone = "quiet", size = 22, children }) => {
  const frame = useCurrentFrame();
  const line = prog(frame, at, 0.45), words = prog(frame, at + 0.15, 0.6), o = useExit(3);
  if (line <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, right, top: y, display: "flex", alignItems: "center", gap: 12, fontFamily: F.sans, fontSize: size, fontWeight: 500, letterSpacing: "0.01em", color: tone === "gold" ? C.gold : "rgba(243,233,220,.88)", textShadow: HALO, whiteSpace: "nowrap", ...leaving(o) }}>
      <svg width={30} height={4} style={{ flex: "none", overflow: "visible" }}><line x1={0} y1={2} x2={30 * line} y2={2} stroke={tone === "gold" ? C.gold : C.terra} strokeWidth={2.5} strokeLinecap="round" /></svg>
      <span style={{ clipPath: `inset(-20% ${(1 - words) * 100}% -20% 0)` }}>{children}</span>
    </div>
  );
};
/** A dark halo for type that sits straight on footage or a bright part of the table. */
export const HALO = "0 0 16px rgba(6,4,2,.95), 0 0 5px rgba(6,4,2,.9), 0 1px 2px rgba(6,4,2,.95)";
export const Label: React.FC<{ at?: number; x: number; y: number; children: React.ReactNode; tone?: "gold" | "quiet" }> = (p) => <TagView {...p} />;

// --- the diya, drawn with the site's own paths (night-table.tsx) ---
const BOWL = "M-3.1,-0.2 Q-2.6,2.3 0,2.4 Q2.6,2.3 3.1,-0.2 L4.2,-0.9 L2.6,-0.9 Q0,-1.6 -2.6,-0.9 Z";
const CHIP_L = "M-0.9,-1.15 Q0.6,-1.45 2.6,-0.9 L3.1,-0.2 Q2.6,2.3 0,2.4 Q-1.95,2.33 -2.72,0.9";
const CHIP_R = "M0.9,-1.15 Q-0.6,-1.45 -2.6,-0.9 L-3.1,-0.2 Q-2.6,2.3 0,2.4 Q1.95,2.33 2.72,0.9";
const FLAME = "M0,-5.6 C1.3,-3.6 1.4,-2 0,-1.1 C-1.4,-2 -1.3,-3.6 0,-5.6 Z";
/** One clay lamp centred on (x, y) in its parent svg, `s` units per lamp unit (about 7 units wide). */
export const Diya: React.FC<{ x: number; y: number; s: number; chip?: "L" | "R" | null; lit?: number; dim?: number; sway?: number }> = ({ x, y, s, chip = null, lit = 0, dim = 1, sway = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={dim}>
    {lit > 0 ? <circle cx={0} cy={-2.6} r={6.5} fill="url(#diya-glow)" opacity={lit} /> : null}
    {chip ? (
      <path d={chip === "L" ? CHIP_L : CHIP_R} fill="none" stroke={C.terra} strokeWidth={0.55} strokeLinejoin="round" strokeLinecap="round" />
    ) : (
      <path d={BOWL} fill={lit > 0 ? "#C26A3A" : "#8B5A3C"} stroke={lit > 0 ? C.terra : "#B07A55"} strokeWidth={0.25} />
    )}
    {lit > 0 && !chip ? (
      <g transform={`translate(0 -1.1) rotate(${sway}) scale(${0.35 + 0.65 * lit}) translate(0 1.1)`}>
        <path d={FLAME} fill={C.gold} />
        <path d="M0,-4 C0.7,-2.9 0.75,-2 0,-1.5 C-0.75,-2 -0.7,-2.9 0,-4 Z" fill={C.flame} />
      </g>
    ) : null}
  </g>
);
/** The glow every lamp shares; put once in any svg that draws a lit Diya. */
export const DiyaDefs: React.FC = () => (
  <defs>
    <radialGradient id="diya-glow"><stop offset="0" stopColor="#FFB23F" stopOpacity=".55" /><stop offset="1" stopColor="#FFB23F" stopOpacity="0" /></radialGradient>
  </defs>
);


/** The Lens Studio Preview footage (public/lens.mp4, 30 fps, 960 x 960), with no frame: it opens from
 *  `origin` like light spreading and rests as a soft-edged pool on the table. */
export const Footage: React.FC<{ from: number; speed?: number; x: number; y: number; size: number; label?: string; labelAt?: number; children?: React.ReactNode; at?: number; origin?: [number, number] }> = ({ from, speed = 1, x, y, size, label = "Lens Studio Preview · Snap Spectacles", labelAt = 0.2, children, at = 0, origin = [0.5, 0.5] }) => (
  <>
    <Feather x={x} y={y} w={size} h={size} at={at} origin={origin} edge={0.1}>
      <OffthreadVideo src={staticFile("lens.mp4")} trimBefore={Math.round(from * FPS)} playbackRate={speed} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      {children}
    </Feather>
    {label ? <TagView at={labelAt} x={x + size * 0.07} y={y + size - 58}>{label}</TagView> : null}
  </>
);

/** Burnt-in captions of the narration, so the film works muted. */
export const Caption: React.FC<{ lines: { text: string; from: number; to: number }[] }> = ({ lines }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cur = lines.find((l, i) => t >= l.from - 0.05 && t < (lines[i + 1]?.from ?? l.to + 0.4));
  if (!cur) return null;
  const p = clamp01((t - cur.from + 0.05) / 0.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", opacity: p }}>
      <div style={{ maxWidth: 1380, fontFamily: F.sans, fontSize: 32, fontWeight: 500, lineHeight: 1.32, color: C.cream, textAlign: "center", textShadow: HALO }}>{cur.text}</div>
    </div>
  );
};

/** A number that counts up to its value as it arrives. */
export const Count: React.FC<{ at: number; to: number; dur?: number; suffix?: string; prefix?: string; decimals?: number }> = ({ at, to, dur = 1.3, suffix = "", prefix = "", decimals = 0 }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur);
  const v = to * (0.35 + 0.65 * p);
  return <span style={{ fontVariantNumeric: "tabular-nums" }}>{prefix}{decimals ? v.toFixed(decimals) : Math.round(v)}{suffix}</span>;
};

/** The grain that sits over every frame, so pictures, type and footage read as one photograph. */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return <img src={staticFile(`grain/g${frame % 6}.png`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "overlay", opacity: 0.17, pointerEvents: "none" }} />;
};
export { Easing };
