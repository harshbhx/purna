// The pieces every scene shares, drawn for this film in Purna's own look.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Easing, OffthreadVideo, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp01, exit, fade, lerp, out, prog } from "./lib";
import { C, F, FPS, M, W } from "./theme";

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
  const o = to === undefined ? 0 : prog(frame, to, 0.4, exit);
  if (frame < from * FPS - 1 || o >= 1) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, color, fontSize: size, lineHeight: 1.06, ...(serif ? soft : { fontFamily: F.sans, fontWeight: 600 }), opacity: 1 - o, filter: o > 0 ? `blur(${o * 10}px)` : undefined, transform: `translateY(${-o * 20}px)` }}>
      <Words text={text} at={from} />
    </div>
  );
};

/** Plain text that fades up. */
export const Text: React.FC<{ at: number; x: number; y: number; w?: number; size?: number; color?: string; weight?: number; align?: "left" | "center" | "right"; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, x, y, w, size = 34, color = C.muted, weight = 400, align = "left", children, style }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  return <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: F.sans, fontSize: size, lineHeight: 1.35, fontWeight: weight, color, opacity: p, transform: `translateY(${(1 - p) * 16}px)`, ...style }}>{children}</div>;
};

/** A small honest label: what a picture is. */
export const Label: React.FC<{ at?: number; x: number; y: number; children: React.ReactNode; tone?: "gold" | "quiet" }> = ({ at = 0, x, y, children, tone = "quiet" }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 10, padding: "9px 18px", borderRadius: 999, background: tone === "gold" ? "rgba(232,163,61,.16)" : "rgba(26,18,13,.72)", border: `1.5px solid ${tone === "gold" ? "rgba(232,163,61,.55)" : C.line2}`, fontFamily: F.sans, fontSize: 24, fontWeight: 500, color: tone === "gold" ? C.gold : C.muted, whiteSpace: "nowrap", ...fade(frame, at, 0.5) }}>
      <i style={{ width: 9, height: 9, borderRadius: 9, background: tone === "gold" ? C.gold : C.terra }} />
      {children}
    </div>
  );
};

/** An achievement chip: a word that matters, set on a soft plate. */
export const Chip: React.FC<{ at: number; children: React.ReactNode; strong?: string }> = ({ at, children, strong }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.5);
  return (
    <div style={{ display: "inline-flex", alignItems: "baseline", gap: 12, padding: "14px 24px", borderRadius: 16, background: "rgba(243,233,220,.06)", border: `1.5px solid ${C.line2}`, fontFamily: F.sans, fontSize: 30, color: C.muted, opacity: p, transform: `translateY(${(1 - p) * 18}px)` }}>
      {strong ? <b style={{ color: C.gold, fontWeight: 700 }}>{strong}</b> : null}
      <span>{children}</span>
    </div>
  );
};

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

/** The Purna mark: a diya whose flame lights at `at`. */
export const Mark: React.FC<{ size: number; at?: number }> = ({ size, at = 0 }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.9);
  const sway = Math.sin(frame / 9) * 2.5 * p;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ overflow: "visible" }}>
      <defs><radialGradient id="mk-glow"><stop offset="0" stopColor="#F59E0B" stopOpacity=".6" /><stop offset="1" stopColor="#F59E0B" stopOpacity="0" /></radialGradient></defs>
      <circle cx="32" cy="22" r={24 * p} fill="url(#mk-glow)" />
      <g transform={`translate(32 34) rotate(${sway}) scale(${p}) translate(-32 -34)`}>
        <path d="M32 6c5 9 9 14 9 20a9 9 0 0 1-18 0c0-6 4-11 9-20z" fill="#F59E0B" />
        <path d="M32 16c2.4 4.6 4 7.4 4 10.4a4 4 0 0 1-8 0c0-3 1.6-5.8 4-10.4z" fill="#FFE7A8" />
      </g>
      <path d="M6 38h52c-3 11-13 18-26 18S9 49 6 38z" fill="#C2410C" />
      <path d="M50 38h9l-3 3h-7z" fill="#C2410C" />
    </svg>
  );
};

// --- the room: a warm dark ground, a lamp-light pool, and a slow push so nothing ever freezes ---
export const Room: React.FC<{ glowX?: number; glowY?: number; children: React.ReactNode; push?: number }> = ({ glowX = 0.62, glowY = 0.45, children, push = 0.03 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = 1 + push * inOutLinear(frame / durationInFrames);
  return (
    <AbsoluteFill style={{ background: C.night, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 70% at ${glowX * 100}% ${glowY * 100}%, rgba(232,163,61,.13), transparent 70%)` }} />
      <Embers />
      <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
const inOutLinear = (x: number) => clamp01(x);

/** Texture: a few warm embers rising slowly behind everything, each from its own seed, so any frame is the same every time. */
export const Embers: React.FC<{ n?: number }> = ({ n = 18 }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: n }, (_, i) => {
        const sp = 18 + random(`e-sp-${i}`) * 26, x0 = random(`e-x-${i}`) * W, ph = random(`e-p-${i}`) * 60;
        const y = 1120 - (((t + ph) * sp) % 1240), x = x0 + Math.sin((t + ph) * 0.6) * 22, r = 1.5 + random(`e-r-${i}`) * 2.5;
        const o = 0.18 + 0.22 * Math.sin((t + ph) * 1.3) ** 2;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: C.gold, opacity: o, boxShadow: `0 0 ${r * 4}px ${C.gold}` }} />;
      })}
    </AbsoluteFill>
  );
};

/** The quiet half: everything left of `edge` (px) goes dark and grey; a thin lamp-light seam marks the line. */
export const Quiet: React.FC<{ edge: number; amount: number; top?: number; height?: number; left?: number }> = ({ edge, amount, top = 0, height = 1080, left = 0 }) => {
  if (amount <= 0.001) return null;
  return (
    <>
      <div style={{ position: "absolute", left, top, width: Math.max(0, edge - left), height, background: `linear-gradient(90deg, rgba(14,9,6,${0.92 * amount}) 0%, rgba(14,9,6,${0.86 * amount}) 75%, rgba(14,9,6,${0.55 * amount}) 100%)`, backdropFilter: `grayscale(${amount})` }} />
      <div style={{ position: "absolute", left: edge - 1.5, top, width: 3, height, background: `linear-gradient(180deg, transparent, ${C.gold}, transparent)`, opacity: 0.85 * amount, boxShadow: `0 0 26px ${C.gold}` }} />
    </>
  );
};

/** The scene arrives the way Purna's table does: the right side first, then the left, behind a lamp-light edge. */
export const LightIn: React.FC<{ dur?: number; children: React.ReactNode }> = ({ dur = 0.9, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, 0, dur, out);
  const x = (1 - p) * W;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: p < 1 ? `inset(0 0 0 ${x}px)` : undefined }}>{children}</AbsoluteFill>
      {p < 1 ? <div style={{ position: "absolute", left: x - 2, top: 0, width: 4, height: 1080, background: C.gold, boxShadow: `0 0 40px 10px rgba(232,163,61,.55)`, opacity: 1 - p * 0.6 }} /> : null}
    </AbsoluteFill>
  );
};

/** The Lens Studio Preview footage (public/lens.mp4, 30 fps, 960 x 960), in a soft-cornered frame. */
export const Footage: React.FC<{ from: number; speed?: number; x: number; y: number; size: number; label?: string; labelAt?: number; children?: React.ReactNode; radius?: number }> = ({ from, speed = 1, x, y, size, label = "Lens Studio Preview · Snap Spectacles", labelAt = 0.2, children, radius = 28 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: size, height: size }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", boxShadow: "0 30px 90px rgba(0,0,0,.55), 0 0 0 1.5px rgba(232,163,61,.28)" }}>
      <OffthreadVideo src={staticFile("lens.mp4")} trimBefore={Math.round(from * FPS)} playbackRate={speed} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      {children}
    </div>
    {label ? <Label at={labelAt} x={24} y={24}>{label}</Label> : null}
  </div>
);

/** A captioned frame for a still: the picture, a gentle push, an honest label. */
export const Still: React.FC<{ src: string; x: number; y: number; w: number; h: number; at?: number; label?: string; fit?: "cover" | "contain"; zoom?: [number, number]; origin?: string; radius?: number; bg?: string }> = ({ src, x, y, w, h, at = 0, label, fit = "cover", zoom = [1.02, 1.08], origin = "50% 50%", radius = 24, bg = C.clay }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = prog(frame, at, 0.7);
  const z = lerp(zoom[0], zoom[1], frame / durationInFrames);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: bg, boxShadow: "0 30px 90px rgba(0,0,0,.5), 0 0 0 1.5px rgba(232,163,61,.22)" }}>
        <img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: fit, transform: `scale(${z})`, transformOrigin: origin }} />
      </div>
      {label ? <Label at={at + 0.4} x={22} y={22}>{label}</Label> : null}
    </div>
  );
};

/** Burnt-in captions of the narration, so the film works muted. */
export const Caption: React.FC<{ lines: { text: string; from: number; to: number }[] }> = ({ lines }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cur = lines.find((l, i) => t >= l.from - 0.05 && t < (lines[i + 1]?.from ?? l.to + 0.4));
  if (!cur) return null;
  const p = clamp01((t - cur.from + 0.05) / 0.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", opacity: p }}>
      <div style={{ maxWidth: 1380, padding: "12px 26px", borderRadius: 14, background: "rgba(14,9,6,.78)", fontFamily: F.sans, fontSize: 32, lineHeight: 1.32, color: C.cream, textAlign: "center" }}>{cur.text}</div>
    </div>
  );
};
export { Easing };
