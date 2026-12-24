// The warm-up, for the page a round is on (pages/Play): whether it comes before the next one, the screen it's on, and what goes into the
// round's record. All the page has to do is to ask `first` when Start is pressed, and to show `screen` while there is one.
import { Suspense, useEffect, useRef, useState } from "react";
import { followedLately, followSide, giveFollowedBack, rememberFollowed, takeFollowed, withFollowed, type Followed } from "@/lib/follow";
import type { Lang } from "@/lib/lang";
import { part } from "@/lib/part";
import type { PlaySettings } from "@/lib/play-settings";
import { addActive } from "@/lib/round";
import type { SessionJson } from "@/lib/types";
import type { Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import type { FollowStageProps } from "./stage";

/** It couldn't be fetched: the round begins without it. */
function Missing({ onGo }: FollowStageProps) {
  useEffect(() => { onGo(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
const FollowStage = part<FollowStageProps>(() => import("./stage"), Missing);

interface Around {
  set: PlaySettings; /** As this device has it, without a therapist's choice for one round. */ own: PlaySettings; change: (patch: Partial<PlaySettings>) => void; lang: Lang;
  /** The device asks for less motion, and this is nothing but motion. */
  calm: boolean;
  /** The next one is a check: the same every time, with nothing before it. */
  checking: boolean; drawn: boolean;
  /** A round felt dizzy in the last day. */
  dizzy: () => boolean;
  /** Starts what comes after it. */
  begin: () => void;
}

export function useFollowing({ set, own, change, lang, calm, checking, dizzy, drawn, begin, ...sound }: Around & Pick<FollowStageProps, "play" | "say" | "hush">) {
  const [on, setOn] = useState<Side | null>(null), done = useRef(-Infinity), along = useRef<Followed | null>(null);
  const next = useRef(begin);
  next.current = begin;
  const ended = (r: Followed) => {
    if (!r.felt && done.current < Date.parse(r.at)) addActive(r.s);   // once, and not again when an answer is taken back
    done.current = Date.parse(r.at);
    rememberFollowed(r);
    // After it made them dizzy, somebody has to switch it on again. If a therapist's choice for one round brought it, it stays on for the
    // sittings after it, toward the side they named.
    change(r.felt === "dizzy" ? { follow: "off" } : { follow: on!, side: on! });
  };
  const leave = () => { setOn(null); window.setTimeout(() => document.getElementById("play-start")?.focus({ preventScroll: true })); };
  useEffect(() => { if (calm) setOn(null); }, [calm]);             // less motion was asked for just now
  return {
    /** It's on just now. */
    on: on !== null, leave,
    /** Start was pressed. True: the warm-up comes first, and calls `begin` again afterwards. */
    first(): boolean {
      const side = checking || calm || dizzy() || followedLately() || Date.now() - done.current < 3_600_000 ? null : followSide(set);
      setOn(side);
      return !!side;
    },
    screen: on && (
      <Suspense fallback={<div className="on-night min-h-dvh bg-background" />}>
        <FollowStage side={on} theme={set.theme} large={set.large} dwell={set.dwell} lang={lang} drawn={drawn} {...sound} onEnd={ended} onLeave={leave}
          onGo={() => { done.current = Date.now(); setOn(null); next.current(); }} />
      </Suspense>
    ),
    /** A round begins, and takes what came of the warm-up along; it's left without being kept, and gives it back; its record. */
    begins: () => {
      along.current = checking ? null : takeFollowed();
      if (!checking && set.follow === "off" && own.follow !== "off") change({ follow: "off" });      // the therapist said no to it
    },
    dropped: () => { giveFollowedBack(along.current); along.current = null; },
    into: (s: SessionJson): SessionJson => withFollowed(s, along.current),
  };
}
