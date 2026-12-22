// Where someone is on the family's page, kept in the address so links and Back work: /family#rounds, /family#rounds/<id> for
// one round, and the same after #example for the example family. No word at all is Today.
import { useCallback, useEffect, useState } from "react";

export const TABS = ["today", "rounds", "therapist", "family"] as const;
export type Tab = (typeof TABS)[number];
export interface Place { demo: boolean; tab: Tab; /** The round that's open. */ round: string | null }

export function readPlace(hash: string): Place {
  const parts = hash.replace(/^#/, "").split("/").filter(Boolean), demo = parts[0] === "example";
  if (demo) parts.shift();
  const tab = TABS.find((x) => x === parts[0]) ?? "today";
  return { demo, tab, round: tab === "rounds" && /^[A-Za-z0-9_-]{4,64}$/.test(parts[1] ?? "") ? parts[1] : null };
}

export function placeHash({ demo, tab, round = null }: { demo: boolean; tab: Tab; round?: string | null }): string {
  const parts = [demo ? "example" : "", tab === "today" && demo ? "" : tab, round ?? ""].filter(Boolean);
  return "#" + parts.join("/");
}

/** The place now, and a way to go somewhere without adding a step to Back. */
export function usePlace(): [Place, (hash: string) => void] {
  const [place, setPlace] = useState(() => readPlace(location.hash));
  useEffect(() => {
    const on = () => setPlace(readPlace(location.hash));
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => { window.removeEventListener("hashchange", on); window.removeEventListener("popstate", on); };
  }, []);
  const replace = useCallback((hash: string) => {
    history.replaceState(null, "", location.pathname + location.search + hash);
    setPlace(readPlace(hash));
  }, []);
  return [place, replace];
}
