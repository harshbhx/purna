import React from "react";
import { AbsoluteFill, Audio, getStaticFiles, Sequence, staticFile } from "remotion";
import { lineTimes, sceneFrames, starts, TOTAL } from "./lib";
import { SCRIPT, type SceneId, type SceneScript } from "./script";
import { C, F } from "./theme";
import { Caption, useFonts } from "./ui";
import { contentStyle, Cover, usePhase } from "./transitions";
import { Asked } from "./scenes/Asked";
import { Bench } from "./scenes/Bench";
import { Built } from "./scenes/Built";
import { Changed } from "./scenes/Changed";
import { Close } from "./scenes/Close";
import { Family } from "./scenes/Family";
import { Glasses } from "./scenes/Glasses";
import { Hint } from "./scenes/Hint";
import { Hook } from "./scenes/Hook";
import { Lift } from "./scenes/Lift";
import { Paper } from "./scenes/Paper";
import { Plan } from "./scenes/Plan";
import { Problem } from "./scenes/Problem";
import { Replay } from "./scenes/Replay";
import { Report } from "./scenes/Report";
import { Task } from "./scenes/Task";
import { Thanks } from "./scenes/Thanks";
import { Title } from "./scenes/Title";
import { Turn } from "./scenes/Turn";
import { Try } from "./scenes/Try";

export const SCENES: Record<SceneId, React.FC<{ s: SceneScript }>> = {
  hook: Hook, title: Title, problem: Problem, paper: Paper, lift: Lift, task: Task, hint: Hint, turn: Turn, replay: Replay, report: Report,
  glasses: Glasses, family: Family, plan: Plan, asked: Asked, changed: Changed, thanks: Thanks, bench: Bench, built: Built, try: Try, close: Close,
};

const hasMix = () => getStaticFiles().some((f) => f.name === "mix.wav");

/** One scene, its captions and a soft vignette, arriving and leaving by the scene changes. Rendered alone
 *  (S-<id>) or inside the whole film: either way it looks the same, frame for frame. */
export const SceneFrame: React.FC<{ s: SceneScript }> = ({ s }) => {
  const Scene = SCENES[s.id];
  const k = SCRIPT.findIndex((x) => x.id === s.id);
  const next = SCRIPT[k + 1]?.into ?? "iris";
  const { pin, pout } = usePhase(sceneFrames(s));
  const look = pout > 0 ? contentStyle(next, pout, "out") : contentStyle(s.into, pin, "in");
  return (
    <AbsoluteFill style={{ background: C.night, color: C.cream, fontFamily: F.sans }}>
      <AbsoluteFill style={look}>
        <Scene s={s} />
        <AbsoluteFill style={{ background: "radial-gradient(120% 95% at 50% 45%, transparent 62%, rgba(8,5,3,.55))", pointerEvents: "none" }} />
        <Caption lines={lineTimes(s)} />
      </AbsoluteFill>
      {k > 0 ? <Cover kind={s.into} p={pin} role="in" /> : null}
      <Cover kind={next} p={pout} role="out" />
    </AbsoluteFill>
  );
};

/** A scene by itself, with its stretch of the mix so it can be checked with sound in the studio. */
export const Single: React.FC<{ id: SceneId }> = ({ id }) => {
  useFonts();
  const k = SCRIPT.findIndex((s) => s.id === id);
  return (
    <AbsoluteFill>
      <SceneFrame s={SCRIPT[k]} />
      {hasMix() ? <Audio src={staticFile("mix.wav")} trimBefore={starts[k]} /> : null}
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {SCRIPT.map((s, k) => (
        <Sequence key={s.id} from={starts[k]} durationInFrames={sceneFrames(s)} name={s.id}>
          <SceneFrame s={s} />
        </Sequence>
      ))}
      {hasMix() ? <Audio src={staticFile("mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
export { TOTAL };
