// What a sitting sounds like: the bell from one end of the table, a lamp catching, a tick for a broken one, a soft knock
// under a pressed button, a note for each petal and a warm one when the flower is whole. Sounds come from where they happen and turn with the head.
// Without them everything still works: each one also shows as words, or as light.
import { AudioListener, AudioLoader, PositionalAudio, type Object3D } from "three";
import { heard } from "@/lib/heard";

export type SoundName = "bell" | "light" | "tick";
/** A quiet scale with no wrong notes in it (semitones), for the petals. */
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const VOICES = 4;

export class Sound {
  private listener: AudioListener | null = null;
  private voices: PositionalAudio[] = [];
  private bells: PositionalAudio | null = null;
  private next = 0;
  private buffers: Partial<Record<SoundName, AudioBuffer>> = {};

  /** `ears`: the camera. `table`: what the sounds' places are measured on, in centimetres from its middle. */
  constructor(ears: Object3D, table: Object3D, urls: Record<SoundName, string>) {
    try {
      const l = (this.listener = new AudioListener()), voice = () => { const a = new PositionalAudio(l); a.setRefDistance(0.6); table.add(a); return a; };
      ears.add(l);
      this.bells = voice();
      this.voices = Array.from({ length: VOICES }, voice);
      const loader = new AudioLoader();
      for (const k of Object.keys(urls) as SoundName[]) loader.load(urls[k], (b) => { this.buffers[k] = b; }, undefined, () => { /* the words still say it */ });
    } catch { this.listener = null; }
  }

  private play(a: PositionalAudio | null, name: SoundName, x: number, y: number, z: number, gain: number, rate = 1) {
    const b = this.buffers[name];
    if (!a || !b) return;
    const sound = () => {
      if (a.isPlaying) a.stop();
      a.position.set(x, y, z);
      a.setBuffer(b);
      a.setPlaybackRate(rate);
      a.setVolume(gain);
      a.play();
    };
    const now = heard(this.listener!.context);
    if (now === true) sound(); else void now.then((yes) => { if (yes) sound(); });
  }
  private voice() { return this.voices.length ? this.voices[this.next++ % this.voices.length] : null; }

  /** The bell, from the end of the table a hint comes from; from the middle when it's only an alert. */
  bell(from: "L" | "R" | null, gain: number) { this.play(this.bells, "bell", from === null ? 0 : from === "R" ? 40 : -40, 10, 0, gain); }
  light(x: number, z: number, gain = 1) { this.play(this.voice(), "light", x, 2, z, gain); }
  tick(x: number, z: number) { this.play(this.voice(), "tick", x, 2, z, 1); }
  /** The `i`th petal opening, somewhere on the flower. */
  petal(i: number, x: number, z: number) { this.play(this.voice(), "light", x, 2, z, 0.34, 2 ** ((NOTES[Math.min(i, NOTES.length - 1)] - 5) / 12)); }

  /** A note made on the spot: from one pitch to another, how loud, how soon it's there and how long it lasts (seconds). */
  private note(from: number, to: number, gain: number, attack: number, lasts: number) {
    const c = this.listener?.context;
    if (!c || c.state !== "running") return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + lasts * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lasts);
    o.connect(g).connect(this.listener!.getInput());
    o.start(t);
    o.stop(t + lasts + 0.02);
  }
  /** A soft knock under a pressed button. */
  press() { this.note(230, 110, 0.16, 0.006, 0.11); }
  /** The flower is whole: one low, warm chord that comes slowly and goes slowly. */
  bloom() { for (const [hz, gain] of [[196, 0.055], [293.7, 0.04], [493.9, 0.018]]) this.note(hz, hz, gain, 0.28, 2.6); }
  stop() { for (const a of [this.bells, ...this.voices]) if (a?.isPlaying) a.stop(); }
}
