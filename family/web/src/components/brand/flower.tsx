// The flower wherever it's drawn: the mark, the name beside it, and the flower of a round.
import type { CSSProperties } from "react";
import { MARK, MARK_ANGLES, MARK_SMALL, petalFor, type Petal } from "@/lib/flower";
import { cn } from "@/lib/utils";

export type Tone = "default" | "night" | "marigold" | "plain";
/** The right petals, then the left ones, for each ground the mark stands on. */
const INKS: Record<Tone, [string, string]> = {
  default: ["var(--mark-right, var(--foreground))", "var(--marigold)"], night: ["#ffffff", "var(--marigold)"], marigold: ["var(--night)", "#ffffff"], plain: ["currentColor", "currentColor"],
};

/** The mark. `small`: 24 pixels or less. */
export function Mark({ className, tone = "default", small = false, title }: { className?: string; tone?: Tone; small?: boolean; title?: string }) {
  const [right, left] = INKS[tone];
  return (
    <svg viewBox="0 0 100 100" className={cn("size-9", className)} {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}>
      {MARK_ANGLES.map((a, i) => <path key={a} d={small ? MARK_SMALL : MARK} fill={i < 4 ? right : left} className={i < 4 ? undefined : "mark-lit"} style={i < 4 ? undefined : { "--i": 7 - i } as CSSProperties} transform={`rotate(${a} 50 50)`} />)}
    </svg>
  );
}

/** "purna" in Gabarito ExtraBold, as outlines, so the name never waits for a font. */
const WORD = "M325.5 13.1Q261.8 13.1 214.8 -15.8Q167.7 -44.6 141.7 -102Q115.7 -159.3 115.7 -244.5Q115.7 -325.4 142.5 -382.7Q169.2 -440.1 216.7 -471.4Q264.1 -502.6 327.1 -502.6Q393.5 -502.6 444 -469.4Q494.5 -436.3 523.3 -378.1Q552.1 -320 552.1 -244.5Q552.1 -170.1 522.9 -111.5Q493.8 -53 442.5 -20Q391.2 13.1 325.5 13.1ZM47.9 190V-489.5H168.3L209.9 -355.6H200.7V-144.1H209.9V190ZM295.2 -142.6Q334.3 -142.6 360.8 -171.4Q387.3 -200.1 387.3 -244.5Q387.3 -289.1 360.8 -318.4Q334.3 -347.7 295.2 -347.7Q256.4 -347.7 229.1 -318.5Q201.9 -289.4 201.9 -244.8Q201.9 -200.1 229.1 -171.4Q256.4 -142.6 295.2 -142.6ZM761.2 13.1Q707 13.1 672.7 -2.9Q638.4 -18.9 619.2 -46.5Q600 -74 592.4 -110.7Q584.9 -147.3 584.9 -188.6V-489.5H746.9V-207.4Q746.9 -169.9 761.6 -157.7Q776.3 -145.4 799.1 -145.4Q816.8 -145.4 834.3 -151.1Q851.9 -156.9 869.6 -169Q887.3 -181.2 904.1 -200.3L937.8 -119.8H888.1V-489.5H1050.9V0H931.3L898 -100.5L956.7 -94.4Q933 -67.2 901.8 -42.4Q870.5 -17.6 835.1 -2.3Q799.8 13.1 761.2 13.1ZM1238.6 -489.5 1280.9 -352.9V0H1118.9V-489.5ZM1243 -258.4 1217.4 -269.4V-396.7L1227.2 -408.5Q1239.5 -425.7 1262.5 -447.7Q1285.6 -469.8 1316.1 -486.2Q1346.6 -502.6 1379.7 -502.6Q1396.2 -502.6 1408.9 -500.2Q1421.7 -497.8 1429.4 -492.8V-345.4H1396.1Q1333.5 -345.4 1295.2 -324.5Q1257 -303.7 1243 -258.4ZM1774 -502.6Q1823 -502.6 1854.1 -485.9Q1885.2 -469.1 1902.3 -440.8Q1919.4 -412.4 1925.7 -376.2Q1932 -340 1932 -301V0H1770V-282.1Q1770 -320.4 1757.9 -332.2Q1745.9 -344.1 1723.1 -344.1Q1705.7 -344.1 1686.8 -337.6Q1668 -331.1 1649.2 -318.7Q1630.5 -306.3 1612.7 -289.2L1578.2 -369.7H1627.9V0H1465.9V-489.5H1585.6L1618 -389L1559.4 -395.2Q1584.3 -423.3 1617.7 -447.6Q1651.1 -471.9 1690.7 -487.3Q1730.4 -502.6 1774 -502.6ZM2140.1 13.2Q2088.5 13.2 2048.2 -7.5Q2008 -28.3 1985.3 -65.4Q1962.7 -102.5 1962.7 -150.7Q1962.7 -203.3 1987.4 -239.6Q2012 -276 2052.7 -295.3Q2093.3 -314.6 2141.6 -314.6Q2214.7 -314.6 2261 -281.2Q2307.3 -247.8 2321.3 -182.9L2255.3 -198.2V-308.6Q2255.3 -334.3 2237 -352.2Q2218.7 -370.2 2181 -370.2Q2153.8 -370.2 2118.7 -363.3Q2083.7 -356.4 2045.4 -337.4L1998.6 -451.9Q2043.4 -474.2 2096.2 -488.4Q2149 -502.6 2205.5 -502.6Q2275.4 -502.6 2322.9 -477.7Q2370.4 -452.8 2394.3 -407.4Q2418.1 -362 2418.1 -300.2V0H2281.8L2251.4 -96.7L2321.3 -118.5Q2305.6 -58 2261.1 -22.4Q2216.6 13.2 2140.1 13.2ZM2194.8 -97.2Q2222.8 -97.2 2239.8 -112.3Q2256.9 -127.5 2256.9 -150.7Q2256.9 -174.2 2239.8 -189.2Q2222.8 -204.2 2194.8 -204.2Q2165.4 -204.2 2148.7 -189.2Q2132.1 -174.2 2132.1 -150.7Q2132.1 -127.5 2148.7 -112.3Q2165.4 -97.2 2194.8 -97.2Z";

/** The mark and the name. Its height sets its size; the words are for screen readers. */
export function Logo({ className, tone = "default" }: { className?: string; tone?: Tone }) {
  const [right, left] = INKS[tone];
  return (
    <svg viewBox="0 -729 3548 960" className={cn("logo h-9 w-auto", className)} aria-hidden="true">
      <g transform="translate(0 -729) scale(9.6)">
        {MARK_ANGLES.map((a, i) => <path key={a} d={MARK} fill={i < 4 ? right : left} className={i < 4 ? undefined : "mark-lit"} style={i < 4 ? undefined : { "--i": 7 - i } as CSSProperties} transform={`rotate(${a} 50 50)`} />)}
      </g>
      <path d={WORD} fill={right} transform="translate(1126 0)" />
    </svg>
  );
}

/** A round as a flower. Lit petals are the ones found: marigold on the left, white (or ink) on the right. A petal that
 *  wasn't found is an outline, so nothing depends on colour. `blooms`: petals open in the order they were found.
 *  `ground="auto"`: whatever it stands on, light or dark, its ink is the text's. */
export function Flower({ petals, className, label, blooms = false, ground = "night", children }: {
  petals: Petal[]; className?: string; label?: string; blooms?: boolean; ground?: "night" | "light" | "marigold" | "auto"; children?: React.ReactNode;
}) {
  const d = petalFor(petals.length), right = ground === "night" ? "#ffffff" : ground === "auto" ? "var(--foreground)" : "var(--night)", left = ground === "marigold" ? "#ffffff" : "var(--marigold)";
  const rim = ground === "night" ? "rgb(255 255 255 / 0.62)" : ground === "auto" ? "color-mix(in srgb, var(--foreground) 62%, transparent)" : "rgb(42 17 64 / 0.62)", thin = petals.length > 16 ? 0.7 : 1.1;
  return (
    <svg viewBox="-1.5 -1.5 103 103" className={cn("block size-full overflow-visible", className)} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {petals.map((p) => (
        <g key={p.angle} transform={`rotate(${p.angle} 50 50)`}>
          <path d={d} fill="none" stroke={rim} strokeWidth={thin} strokeDasharray={petals.length > 16 ? "2.2 1.8" : "3.4 2.8"} strokeLinecap="round" opacity={p.found ? 0 : 1} />
          {p.found && <path d={d} fill={p.side === "L" ? left : right} className={blooms ? "petal-opens" : undefined} style={blooms ? { "--i": p.at } as CSSProperties : undefined} />}
        </g>
      ))}
      {children}
    </svg>
  );
}

/** A flower on its own piece of night, for lists and gardens on any page. */
export function FlowerTile({ petals, label, className, blooms }: { petals: Petal[]; label?: string; className?: string; blooms?: boolean }) {
  return <span className={cn("block aspect-square rounded-[26%] bg-night p-[13%] dark:bg-night-raised", className)}><Flower petals={petals} label={label} blooms={blooms} /></span>;
}
