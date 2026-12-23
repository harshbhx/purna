// Says lines aloud on /words, one or a whole part after another, from the recordings a round uses.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/lang";
import { voiceUrl } from "@/lib/voice";

/** The pause between two lines, long enough to stop it when one sounds wrong (ms). */
const BETWEEN = 700;

export interface Said { id: string; own: string }
export function useReader(lang: Lang) {
  const sound = useRef<HTMLAudioElement | null>(null), next = useRef(0), [now, setNow] = useState<{ id: string; many: boolean } | null>(null);
  const hush = useCallback(() => {
    clearTimeout(next.current);
    if (sound.current) { sound.current.onended = null; sound.current.onerror = null; sound.current.pause(); }
    setNow(null);
  }, []);
  const say = useCallback((list: Said[]) => {
    hush();
    const a = (sound.current ??= new Audio()), many = list.length > 1;
    const go = (i: number) => {
      if (i >= list.length) { setNow(null); return; }
      setNow({ id: list[i].id, many });
      const on = () => { if (many) next.current = window.setTimeout(() => go(i + 1), BETWEEN); else setNow(null); };
      a.onended = on;
      a.onerror = on;                                            // one that can't be had doesn't hold up the rest
      a.src = voiceUrl(lang, list[i].own);
      a.play().catch((e: unknown) => { if ((e as { name?: string })?.name === "NotAllowedError") hush(); });
    };
    go(0);
  }, [hush, lang]);
  useEffect(() => hush, [hush, lang]);
  return { now, say, hush };
}
