// The three sounds of a round: the bell, a lamp catching, and a tick for a broken one. They load after the first tap
// (browsers ask for one before any sound), and a round never waits for them.
import { useCallback, useEffect, useRef } from "react";
import { heard } from "./heard";
import bellUrl from "../../../../Assets/Audio/bell.wav?url";
import lightUrl from "../../../../Assets/Audio/light.wav?url";
import tickUrl from "../../../../Assets/Audio/tick.wav?url";

export type SoundName = "bell" | "light" | "tick";

/** Loud, with Large and clear, asks for nearly twice what a speaker can give, and what goes over the top crackles. So the strike is rounded
 *  off there, and what rings after it stays as loud as was asked for. */
export const rounded = (y: number): number => { const a = Math.abs(y); return a <= 0.6 ? y : Math.sign(y) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); };
const MOST = 3, SHAPE = Float32Array.from({ length: 4097 }, (_, i) => rounded((i / 2048 - 1) * MOST));

export function useSounds() {
  const ctx = useRef<AudioContext | null>(null);
  const buffers = useRef<Partial<Record<SoundName, AudioBuffer>>>({});
  const unlock = useCallback(async () => {
    if (ctx.current || typeof AudioContext === "undefined") return;
    // On an iPhone set to silent, a page makes no sound unless it says that sound is what it's for, like a video does.
    const phone = navigator as Navigator & { audioSession?: { type: string } };
    if (phone.audioSession) phone.audioSession.type = "playback";
    const c = (ctx.current = new AudioContext());
    await Promise.all((Object.entries({ bell: bellUrl, light: lightUrl, tick: tickUrl }) as [SoundName, string][]).map(async ([k, url]) => {
      try { buffers.current[k] = await c.decodeAudioData(await (await fetch(url)).arrayBuffer()); } catch { /* no sound is fine */ }
    }));
  }, []);
  /** pan: -1 is the left speaker, 1 the right. gain: 1 is as recorded. */
  const play = useCallback((name: SoundName, pan: number, gain = 1) => {
    const c = ctx.current, b = buffers.current[name];
    if (!c || !b) return;
    const sound = () => {
      const src = c.createBufferSource(), p = c.createStereoPanner(), g = c.createGain();
      src.buffer = b;
      p.pan.value = Math.max(-1, Math.min(1, pan));
      if (gain > 1.2) {
        const top = c.createWaveShaper();
        top.curve = SHAPE;
        top.oversample = "2x";
        g.gain.value = gain / MOST;
        src.connect(g).connect(top).connect(p);
      } else { g.gain.value = gain; src.connect(g).connect(p); }
      p.connect(c.destination);
      src.start();
    };
    // Asleep after a call, or when Start was pressed before the page was awake (public/theme.js).
    const now = heard(c);
    if (now === true) sound(); else void now.then((yes) => { if (yes) sound(); });
  }, []);
  useEffect(() => () => { void ctx.current?.close(); ctx.current = null; }, []);
  return { unlock, play, context: ctx };
}
