// The sky behind the hero and the closing band: a slow mesh of indigo, violet and plum (Paper Shaders'
// MeshGradient, Apache-2.0, bundled), under a warm pool of lamplight anchored at the lower left, where the bell
// and the beam come from. A CSS gradient paints first and stays if WebGL isn't there. The shader loads after
// the page, stands still with reduced motion, and pauses while it's off screen or the tab is hidden.
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useResolvedTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const Mesh = lazy(() => import("@paper-design/shaders-react").then((m) => ({ default: m.MeshGradient })));

const COLORS = {
  dark: ["#090a20", "#17164a", "#2c1c5e", "#4a2160", "#1b2a6b", "#0d1030"],
  light: ["#f6f5ff", "#e4defd", "#f6dcef", "#dfe7ff", "#efe8ff", "#fbf3ff"],
  night: ["#090a20", "#17164a", "#2c1c5e", "#4a2160", "#1b2a6b", "#0d1030"],
};

class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    const vis = () => { if (document.hidden) setOn(false); else io.takeRecords(); };
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return [ref, on] as const;
}

/** Fills its positioned parent. `tone="night"` keeps the dark sky in both themes (bands that are always night). */
export function DuskSky({ className, tone = "auto", warmth = 1 }: { className?: string; tone?: "auto" | "night"; warmth?: number }) {
  const reduce = useReducedMotion();
  const theme = useResolvedTheme();
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  const [ready, setReady] = useState(false);
  const mode = tone === "night" ? "night" : theme;
  const dark = mode !== "light";

  // Start the shader after first paint, so the words and the table come first.
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 250);
    return () => clearTimeout(id);
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className={cn("dusk-sky pointer-events-none absolute inset-0 overflow-hidden", dark ? "is-dark" : "is-light", className)} style={{ ["--warmth" as string]: String(warmth) }}>
      {ready && (
        <Quiet>
          <Suspense fallback={null}>
            <Mesh
              className="dusk-mesh absolute inset-0"
              colors={COLORS[mode]}
              distortion={0.85}
              swirl={0.35}
              grainMixer={0}
              grainOverlay={0}
              speed={reduce || !onScreen ? 0 : 0.12}
              frame={reduce ? 42000 : undefined}
              scale={1.15}
              minPixelRatio={1}
              maxPixelCount={1600 * 900}
            />
          </Suspense>
        </Quiet>
      )}
      <div className="dusk-lamp absolute inset-0" />
      <div className="dusk-fade absolute inset-x-0 bottom-0 h-40" />
    </div>
  );
}
