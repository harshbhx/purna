// Lamplight on Clay: the same colours and type as purna.dualmindlab.tech (family/web/src/styles.css).
// One hero colour (lamp gold). Terracotta marks what was missed or chipped; cream is for words.
export const C = {
  night: "#1A120D",
  night2: "#20160F",
  clay: "#2B1F16",
  line: "#3B2C20",
  line2: "#4A382A",
  cream: "#F3E9DC",
  muted: "#BFAE9A",
  dim: "#8C7A68",
  gold: "#E8A33D",
  flame: "#FFE7A8",
  terra: "#E58A62",
  brick: "#A8431F",
  paper: "#FBF6EE",
  paper2: "#F0E7D9",
  ink: "#2B1D14",
  blue: "#8FB8DE",
} as const;

export const F = {
  display: "Fraunces, Georgia, serif",
  sans: "'Atkinson Hyperlegible Next', system-ui, sans-serif",
  deva: "'Tiro Devanagari Hindi', serif",
} as const;

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const M = 120; // page margin
/** The motion language: every move is a multiple of this. */
export const U = 0.4;
