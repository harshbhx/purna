// Purna's voice. Reading is one of the things neglect breaks: the left of a line goes missing the way the left of a table
// does. So a round can be heard as well as read. Every line has its own small recording, named after its words, so a page
// that knows what to say knows which file to get, and a line that changes can't be read out the old way (scripts/voice).
//
// It says what to do, and what was found. It never says where to look: that would be a hint, and hints are the engine's.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { heard } from "./heard";
import type { Lang } from "./lang";

/** The name of a line's recording: a hash of its words (cyrb53), the same in the browser and where they're recorded. */
export function nameOf(words: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < words.length; i++) {
    const c = words.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const voiceUrl = (lang: Lang, words: string) => `/voice/${lang}/${nameOf(words)}.mp3`;

/** How long a line may take to arrive (ms). After that its moment has passed, and it stays on the screen only. */
const LATE = 4000;
/** How fast it goes quiet when something else needs to be heard (seconds). */
const FADE = 0.07;

/** Says lines out loud, one after the other. Without sound, or without the recording, a round goes on just the same. */
export class Voice {
  private got = new Map<string, Promise<AudioBuffer | null>>();
  private queue: string[] = [];
  private now: { src: AudioBufferSourceNode; vol: GainNode } | null = null;
  private turn = 0;
  private busy = false;

  constructor(private sound: () => { context: AudioContext; out: AudioNode } | null, private lang: Lang, private onTalk?: (talking: boolean) => void) {}

  private get(words: string): Promise<AudioBuffer | null> {
    const s = this.sound(), url = voiceUrl(this.lang, words);
    if (!s) return Promise.resolve(null);
    let b = this.got.get(url);
    if (!b) {
      b = fetch(url).then(async (r) => (r.ok ? await s.context.decodeAudioData(await r.arrayBuffer()) : null)).catch(() => { this.got.delete(url); return null; });
      this.got.set(url, b);
    }
    return b;
  }
  /** Fetches these, so they start at once when their moment comes. */
  ready(...lines: string[]) { for (const w of lines) void this.get(w); }
  /** Says these instead of whatever it was saying. */
  say(...lines: string[]) { this.hush(); this.queue = lines; void this.go(); }
  /** Says these when it's done with what it's saying. */
  then(...lines: string[]) { this.queue.push(...lines); if (!this.busy) void this.go(); }
  /** Goes quiet: a bell must be heard on its own. */
  hush() {
    this.turn++;
    this.queue = [];
    if (this.busy) { this.busy = false; this.onTalk?.(false); }
    const s = this.sound(), n = this.now;
    this.now = null;
    if (!s || !n) return;
    const t = s.context.currentTime;
    n.vol.gain.setValueAtTime(n.vol.gain.value, t);
    n.vol.gain.linearRampToValueAtTime(0, t + FADE);
    n.src.stop(t + FADE + 0.01);
  }
  get talking() { return this.busy; }

  private async go() {
    const turn = ++this.turn;
    this.busy = true;
    this.onTalk?.(true);
    while (this.queue.length && turn === this.turn) {
      const words = this.queue.shift()!;
      if (this.queue.length) this.ready(this.queue[0]);
      const line = await Promise.race([this.get(words), new Promise<null>((r) => setTimeout(() => r(null), LATE))]);
      if (turn !== this.turn) return;
      const s = this.sound();
      if (line && s && (await heard(s.context)) && turn === this.turn) await new Promise<void>((done) => {
        const src = s.context.createBufferSource(), vol = s.context.createGain();
        src.buffer = line;
        src.connect(vol).connect(s.out);
        src.onended = () => done();
        this.now = { src, vol };
        src.start();
      });
    }
    if (turn !== this.turn) return;
    this.busy = false;
    this.now = null;
    this.onTalk?.(false);
  }
}

/** A page's voice, on the audio context its other sounds use. `talking`: it's saying something just now. */
export function useVoice(context: RefObject<AudioContext | null>, lang: Lang) {
  const [talking, setTalking] = useState(false);
  const made = useRef<{ lang: Lang; voice: Voice } | null>(null);
  const voice = useCallback(() => {
    if (made.current?.lang !== lang) {
      made.current?.voice.hush();
      made.current = { lang, voice: new Voice(() => (context.current ? { context: context.current, out: context.current.destination } : null), lang, setTalking) };
    }
    return made.current.voice;
  }, [lang, context]);
  useEffect(() => () => made.current?.voice.hush(), []);
  return { voice, talking };
}
