// Every line Purna says, in English and in one other language, next to each other (/words). For people who speak the language
// at home and can hear what's wrong, and for an ethics committee, which reads what a person in a study would read and hear.
// The lines come from the files Purna itself speaks from, so what's here can't be older than what it says.
import { PRESETS } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { ALONG } from "./along-text";
import { locale, presetName, roundLines, STRINGS } from "./i18n";
import type { Lang } from "./lang";
import { PLAY } from "./play-text";
import { en, type SiteText } from "./site-text";
import { spokenLines } from "./spoken";
import type { SessionJson } from "./types";
import { XR_TEST } from "./xr-test-text";
import { XR } from "./xr-text";

export interface Line { /** Where it stands in the files: "play.check.lede". */ id: string; en: string; own: string; aloud: boolean }
export interface Part { id: string; h: string; b: string; lines: Line[] }

/** What the lines made from a name, a day or a number are given here, in the language they're in. */
interface Given { name: string; thing: string; level: string; day: string; until: string; week: string; today: string; invite: string; family: string }
const given = (l: Lang, site: SiteText): Given => {
  const t = STRINGS[l], day = (d: number, how: Intl.DateTimeFormatOptions) => new Date(2027, 2, d).toLocaleDateString(locale(l) ?? "en-GB", how);
  const long = { weekday: "long" } as const, short = { day: "numeric", month: "long" } as const;
  return { name: t.exampleName, thing: site.table.names.flowers, level: presetName("easy", l), day: day(8, short), until: day(15, short), week: `${day(8, long)}, ${day(10, long)}`, today: day(11, long), invite: t.family.show, family: t.tabs.family };
};
const both = () => [["L"], ["R"]], one = (g: Given) => [[g.name]], counts = () => [[3, 4, 4, 4]], some = () => [[1], [3]];
/** An example or two for each of those lines, by its place. */
const EXAMPLES: Record<string, (g: Given) => unknown[][]> = {
  "play.broken": both, "play.sound": both, "play.bell": both, "play.light": both, "play.chosen": (g) => [[g.level, 6]], "play.result": counts, "play.oneSide": () => [["R", 4], ["L", 1]], "play.minutes": () => [[1], [6]], "play.minutesSet": () => [[1, 10, 1], [6, 15, 5], [12, 20, 7]], "play.heard": () => [["L", 3, 4], ["R", 4, 4]],
  "play.simple": () => [[0, false], [7, false], [8, true]], "site.code.own": one, "play.shareLine": (g) => [[g.name], [null]], "play.check.before": (g) => [[g.day, 5, 8, 8, 8]], "play.saveTo": one, "play.saved": one, "play.kept": (g) => [[g.name], [null]], "play.unsaved": some, "play.whose": one, "play.leftOut": one,
  "xr.count": () => [[3, 8]], "xr.also": some,
  "family.ofN": () => [[3, 4]], "family.found": counts, "family.felt": () => [["fine"], ["tired"], ["dizzy"]], "family.replayAria": () => [[7, 1, 0, 2, 0]], "family.attentionAria": () => [[38]], "family.trendAria": () => [[4, "50%", "75%", "100%", "100%"]],
  "family.invite.h": one, "family.invite.b": one, "family.invite.bSame": one, "family.invite.stay": one, "family.invite.open": one, "family.unkept": (g) => [[g.family, g.invite]],
  "family.practiceOf": one, "family.week.days": () => [[1], [3], [7]], "family.week.before": some, "family.week.aria": (g) => [[g.week, g.today], ["", g.today]], "family.planSet": (g) => [[g.level, 6]], "family.planStands": (g) => [[g.level, 6]], "family.amount": () => [[10, 1], [15, 5], [20, 7]], "family.noticed.days": some,
  "family.steps.done": () => [[2, 6]], "family.check.from": (g) => [[g.day]], "family.rounds.since": (g) => [[1, g.day], [5, g.day]], "family.rounds.newest": (g) => [[200, 312, g.family]], "family.rounds.earlier": some, "family.rounds.of4": () => [[2]],
  "family.rounds.change.all": both, "family.rounds.change.same": both, "family.rounds.change.more": both, "family.rounds.change.less": both, "family.rounds.change.alone": both,
  "family.rounds.counts": () => [[5, 12, 10, 12, 3]], "family.rounds.alone": () => [[4, 12, 9, 12, 3]], "family.rounds.why.all": one, "family.rounds.why.same": one, "family.rounds.why.more": one, "family.rounds.why.less": one, "family.rounds.counted": () => [[1], [5]], "family.rounds.inDay": some, "family.rounds.missed": both, "family.rounds.band": one,
  "family.round.line": one, "family.therapist.readyB": (g) => [[g.until]], "family.therapist.line": (g) => [[g.name, g.until]], "family.therapist.subject": one, "family.therapist.until": (g) => [[g.until]], "family.therapist.endedOn": (g) => [[g.until]], "family.therapist.later": (g) => [[g.until]], "family.therapist.askCopy": () => [[1], [3], [5]],
  "family.family.line": one, "family.family.getting": () => [[2, 9]], "family.family.since": (g) => [[g.name, g.day]], "family.typeToConfirm": one, "family.signOutLoses": some,
  "along.lede": () => [["purna.byharsh.cv"]], "along.letters": () => [["KMPRTW"]], "along.watching": () => [[0], [1], [2]], "along.sign": () => [[2]], "along.found": () => [[3, 8]], "along.bell": () => [["L"], ["R"], ["C"]], "along.light": both,
  "site.people.body": () => [[{ emails: 200, countries: 26, repliers: 29, changes: 19 }]], "site.table.alt": (g) => [[g.thing]], "site.notify.done": () => [["Meta Quest 3"]], "site.code.inviteB": (g) => [[g.family, g.invite]], "site.devicesPage.any.asOf": (g) => [[g.day]], "site.devicesPage.any.rounds": some, "site.devicesPage.any.all": () => [[18]],
};

/** Every line under a place, with its examples said. */
function lines(o: unknown, at: string, g: Given): [string, string][] {
  if (typeof o === "string") return [[at, o]];
  if (typeof o === "function") return EXAMPLES[at](g).map((a, i) => [i ? `${at} ${i + 1}` : at, (o as (...x: unknown[]) => string)(...a)]);
  return o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => lines(v, `${at}.${k}`, g)) : [];
}

/** A made-up round, for the lines a therapist's page and the family's page make from one. */
const ROUND = {
  settings: { side: "L", preset: "standard" }, head: { maxLeftDeg: 38, maxRightDeg: 21 }, comfort: "tired", rest: { pauses: 1, pausedS: 40 }, hand: { asked: 2, waitedS: 14 }, bisection: { lines: [], meanDevPct: 9 },
  near: { leftHits: 3, leftTotal: 4, rightHits: 4, rightTotal: 4, fpChipLeft: 1, fpChipRight: 0, bestR: 0.8, crossings: 1, revisits: 2, possibleSlips: 1 },
} as unknown as SessionJson;
const numbers = (l: Lang): [string, string][] => [
  ...Object.keys(PRESETS).map((p): [string, string] => [`family.level.${p}`, presetName(p, l)]),
  ...roundLines(ROUND, l).map((x, i): [string, string] => [`family.numbers.${i + 1}`, `${x.label}: ${x.value}`]),
];

const PARTS: { id: string; h: string; b: string; of: (l: Lang, site: SiteText) => unknown; more?: (l: Lang) => [string, string][] }[] = [
  { id: "play", h: "A round", b: "What the person sees and hears, on a phone, a tablet or a computer.", of: (l) => PLAY[l] },
  { id: "xr", h: "A round in a headset", b: "What they see in front of them, and hear.", of: (l) => XR[l] },
  { id: "family", h: "The family’s page", b: "What the family reads on their own phone.", of: (l) => STRINGS[l], more: numbers },
  { id: "along", h: "Watching along", b: "For somebody who watches a round from another place.", of: (l) => ALONG[l] },
  { id: "test", h: "Trying a headset", b: "The two-minute test, for whoever sets one up.", of: (l) => XR_TEST[l] },
  { id: "site", h: "The website", b: "The public pages.", of: (_, site) => site },
];

/** What only a screen reader says. It comes after what everybody reads, at the end of its part. */
const UNSEEN = /^(play\.(table|whole|done|broken|follow\.table)|family\.(replayAria|attentionAria|trendAria|week\.aria))\b/;

/** All of it, for one language. Its words have to be there already (words/learn.ts, site-text). */
export function everyWord(l: Lang, site: SiteText): Part[] {
  const aloud = new Set(spokenLines(l)), g = given(l, site), e = given("en", en);
  return PARTS.map(({ id, h, b, of, more }) => {
    const english = [...lines(of("en", en), id, e), ...(more?.("en") ?? [])], own = new Map([...lines(of(l, site), id, g), ...(more?.(l) ?? [])]);
    const all = english.map(([k, words]) => { const mine = own.get(k)!; return { id: k, en: words.trim(), own: mine.trim(), aloud: aloud.has(mine) }; });
    return { id, h, b, lines: [...all.filter((x) => !UNSEEN.test(x.id)), ...all.filter((x) => UNSEEN.test(x.id))] };
  });
}