// CSV export for the therapist view. Every cell is quoted; text a spreadsheet would run as a formula (it begins with =, +, -
// or @, also after a space, or with a tab or a new line) gets an apostrophe in front. Plain numbers stay numbers.
import { playedOn } from "./session";
import type { SessionCard, SessionJson } from "./types";
import { absoluteCoc, wentBack } from "../../../../Assets/Scripts/Core/Metrics";
import { foundBeforeHint } from "../../../../Assets/Scripts/Core/Report";

/** Found on the neglected side before the first hint, and how many were there; empty when unknown. (Two cells: "4/6" would open as a date.) */
const beforeHint = (s: SessionJson): (number | string)[] => { const b = foundBeforeHint(s); return b ? [b.found, b.total] : ["", ""]; };

/** A number and nothing after it: "-0.21" is one, "-1+HYPERLINK(…)" is a formula. */
const NUMBER = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i;
/** The wide signs are what a Japanese or Chinese keyboard types, and a spreadsheet can take them for the others. */
const RUNS = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/;
export function csvCell(v: unknown): string {
  const t = String(v ?? "");
  const safe = RUNS.test(t) && !NUMBER.test(t) ? "'" + t : t;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export const CSV_HEADER = ["started_at", "session_id", "preset", "duration_s", "hint_delay_s", "left_hits", "left_total", "right_hits", "right_total",
  "coc", "coc_abs", "ego_asym", "allo_asym", "fp_chip_left", "fp_chip_right", "best_r", "crossings", "revisits", "mean_step_cm",
  "t_left_s", "t_centre_s", "t_right_s", "hint1", "hint2", "first_hint_s", "found_before_hint", "neglected_side_total", "cued_left", "cued_right", "centre_tones", "beam_end", "max_left_deg", "max_right_deg", "pct_time_left",
  "far_left_hits", "far_left_total", "far_right_hits", "far_right_total", "far_coc", "summary", "played_on", "check_table"];

/** What the line of an older round says (family/src/lib/round.ts). The search itself isn't in it, so those columns stay empty. */
const LINE: Record<string, (c: SessionCard) => unknown> = {
  started_at: (c) => c.startedAt, session_id: (c) => c.id, preset: (c) => c.preset, duration_s: (c) => c.durationS ?? "", hint_delay_s: (c) => c.hintDelayS ?? "", left_hits: (c) => c.leftHits, left_total: (c) => c.leftTotal, right_hits: (c) => c.rightHits, right_total: (c) => c.rightTotal,
  coc: (c) => c.coc ?? "", coc_abs: (c) => absoluteCoc(c.coc) ?? "", played_on: (c) => c.on ?? "", check_table: (c) => c.check ?? "",
};
/** One row for each round, newest first. `before`: older rounds, as lines. */
export function toCsv(sessions: SessionJson[], before: SessionCard[] = []): string {
  const rows = sessions.map((s) => {
    const n = s.near, f = s.far;
    return [s.startedAt, s.sessionId, s.settings.preset, s.durationS, s.settings.hintDelayS, n.leftHits, n.leftTotal, n.rightHits, n.rightTotal,
      n.coc, absoluteCoc(n.coc) ?? "", n.egoAsym, n.alloAsym, n.fpChipLeft, n.fpChipRight, n.bestR, n.crossings, wentBack(n), n.meanStepCm,
      ...n.timeByColumnS, s.cues.hint1, s.cues.hint2, s.cues.firstHintS ?? "", ...beforeHint(s), n.cuedFinds ? n.cuedFinds.left : "", n.cuedFinds ? n.cuedFinds.right : "", s.cues.centreTones ?? "", s.cues.beamEnd, s.head.maxLeftDeg, s.head.maxRightDeg, s.head.pctTimeLeft,
      f ? f.leftHits : "", f ? f.leftTotal : "", f ? f.rightHits : "", f ? f.rightTotal : "", f ? f.coc : "", s.summary, playedOn(s), s.settings.check ?? ""];
  });
  return [CSV_HEADER, ...rows, ...before.map((c) => CSV_HEADER.map((h) => LINE[h]?.(c) ?? ""))].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
