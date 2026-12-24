// What everybody has to be told: something happened to their data, a promise on the Privacy page is about to change, somebody
// else is going to run Purna. We know nobody's address, so we can't write to them. We tell them on their own page: this stands
// above every family's page, every therapist's and the whole site, in the language it's read in, until it's null again.
// When to fill it in, and with what: docs/18-IF-SOMETHING-GOES-WRONG.md.
import type { Lang } from "./lang";

export interface Told {
  /** What happened, what it might mean for them, what we've done, and what they can do. In plain words. */
  say: Record<Lang, string>;
  /** The page with the whole story, and what the link to it says. */
  more?: { href: string; say: Record<Lang, string> };
}

export const TELL: Told | null = null;
