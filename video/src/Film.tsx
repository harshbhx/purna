import React from "react";
import { AbsoluteFill, Audio, getStaticFiles, Sequence, staticFile } from "remotion";
import { lineTimes, sceneFrames, starts, TOTAL } from "./lib";
import { SCRIPT, type SceneId, type SceneScript } from "./script";
import { C, F } from "./theme";
import { Caption, Grain, useFonts } from "./ui";
import { useLight } from "./transitions";
import { SceneClock } from "./clock";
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
import { Research } from "./scenes/Research";
import { Report } from "./scenes/Report";
import { Task } from "./scenes/Task";
import { Thanks } from "./scenes/Thanks";
import { Title } from "./scenes/Title";
import { Turn } from "./scenes/Turn";
import { Try } from "./scenes/Try";
import { Why } from "./scenes/Why";

export const SCENES: Record<SceneId, React.FC<{ s: SceneScript }>> = {
  hook: Hook, title: Title, problem: Problem, paper: Paper, lift: Lift, task: Task, why: Why, hint: Hint, turn: Turn, replay: Replay, report: Report,
  glasses: Glasses, family: Family, research: Research, plan: Plan, asked: Asked, changed: Changed, thanks: Thanks, bench: Bench, built: Built, try: Try, close: Close,
};

const hasMix = () => getStaticFiles().some((f) => f.name === "mix.wav");

/** One scene with its captions and the film's finish (a soft vignette, grain over everything). Rendered
 *  alone (S-<id>) or inside the whole film: either way it looks the same, frame for frame. */
export const SceneFrame: React.FC<{ s: SceneScript }> = ({ s }) => {
  const Scene = SCENES[s.id];
  const k = SCRIPT.findIndex((x) => x.id === s.id);
  const light = useLight(sceneFrames(s), k === 0 ? "cut" : s.into, SCRIPT[k + 1]?.into ?? "end");
  const next = SCRIPT[k + 1]?.into ?? "end";
  return (
    <AbsoluteFill style={{ background: "#050302", color: C.cream, fontFamily: F.sans }}>
      <SceneClock.Provider value={{ frames: sceneFrames(s), next }}>
        <Scene s={s} />
      </SceneClock.Provider>
      <AbsoluteFill style={{ background: "radial-gradient(125% 100% at 50% 46%, transparent 58%, rgba(5,3,2,.5)), linear-gradient(180deg, transparent 76%, rgba(5,3,2,.55))", pointerEvents: "none" }} />
      <Caption lines={lineTimes(s)} />
      <Grain />
      {light < 1 ? <AbsoluteFill style={{ background: "#000", opacity: 1 - light }} /> : null}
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
    <AbsoluteFill style={{ background: "#050302" }}>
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
