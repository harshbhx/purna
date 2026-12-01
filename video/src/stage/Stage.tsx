// The stage as a React component: loads a plate's pictures once, then redraws on every frame.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getStaticFiles, staticFile, useVideoConfig } from "remotion";
import { StageGL, type Look } from "./gl";
import { PLATES, type PlateId } from "./plates";

// A plate that hasn't been rendered at full size yet falls back to its quick preview (scripts/plates.py --preview).
const folder = (plate: PlateId) => {
  const have = new Set(getStaticFiles().map((f) => f.name));
  return PLATES[plate].passes.every((p) => have.has(`plates/${plate}/${p.name}.png`)) ? `plates/${plate}/` : `plates/${plate}-preview/`;
};
const load = (src: string) => new Promise<HTMLImageElement>((ok, bad) => {
  const im = new Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error("missing plate picture " + src)); im.src = src;
});

/** A plate, lit by `look`. Children are laid over it in plate pixels and follow its camera.
 *  `res` draws it smaller and scales it up (0.5 = a quarter of the pixels): for a table that is blurred or shown small. */
export const Stage: React.FC<{ plate: PlateId; look: Look; res?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ plate, look, res = 1, children, style }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gl = useRef<StageGL | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender(`stage ${plate}`, { timeoutInMilliseconds: 180000 }));
  const meta = PLATES[plate];
  const { width, height } = useVideoConfig();
  useEffect(() => {
    let dead = false;
    const dir = folder(plate);
    Promise.all([...meta.passes.map((p) => load(staticFile(dir + p.name + ".png"))), load(staticFile(dir + "depth.png"))]).then((ims) => {
      if (dead || !canvas.current) return;
      const depth = ims.pop()!;
      gl.current = new StageGL(canvas.current, meta, ims, depth);
      setReady(true);
    });
    return () => { dead = true; gl.current?.dispose(); gl.current = null; };
  }, [plate, meta]);
  useLayoutEffect(() => {
    if (!ready || !gl.current) return;
    gl.current.draw(look);
    continueRender(handle);
  });
  const z = look.zoom ?? 1, cx = look.cx ?? meta.w / 2, cy = look.cy ?? meta.h / 2;
  return (
    <AbsoluteFill style={{ background: "#000", ...style }}>
      <canvas ref={canvas} width={Math.round(width * res)} height={Math.round(height * res)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      {children ? <AbsoluteFill style={{ transformOrigin: `${cx}px ${cy}px`, transform: `scale(${z})` }}>{children}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
