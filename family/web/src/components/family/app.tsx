// What every part of the family's page needs: whose page it is, where we are, what this device remembers, and the words.
import { createContext, useContext } from "react";
import type { Here } from "@/lib/here";
import type { Tab } from "@/lib/family-place";
import type { useNoticed } from "@/lib/noticed";
import type { Me, SessionJson, Share } from "@/lib/types";

export interface FamilyApp {
  me: Me;
  /** The example family: everything works, nothing is sent. */
  demo: boolean;
  familyKey: string | null;
  /** The page is kept on this device and nowhere else (lib/on-device.ts): there's nobody to invite and no link to send. */
  own: boolean;
  /** The address of a tab, or of a round. */
  to: (tab: Tab, round?: string) => string;
  leaveExample: () => void;
  here: Here;
  keep: (change: Here) => void;
  noticed: ReturnType<typeof useNoticed>;
  shares: Share[];
  setShares: (next: (s: Share[]) => Share[]) => void;
  /** Links that ran out in the last 30 days and can work again. */
  ended: Share[];
  setEnded: (next: (s: Share[]) => Share[]) => void;
  /** Rounds already here in full. */
  full: Map<string, SessionJson>;
  reload: () => Promise<void>;
}
export const AppCtx = createContext<FamilyApp | null>(null);
export function useApp(): FamilyApp {
  const app = useContext(AppCtx);
  if (!app) throw new Error("useApp outside the family's page");
  return app;
}
