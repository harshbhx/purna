// English in every language's place. Another language's words take theirs when they arrive (learn.ts).
import { LANGS, type Lang } from "../lang";

export const everywhere = <T,>(en: T) => Object.fromEntries(LANGS.map((l) => [l.code, en])) as Record<Lang, T>;
