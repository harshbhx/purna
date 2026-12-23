// A reminder to practise, as a calendar file made on this device: a weekly event at the family's own time that opens the
// round. Purna keeps nothing about it and sends nothing.
import { dayKey, daysFrom, fromMonday } from "./family";

const BYDAY = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
/** Text in an iCalendar line (RFC 5545 §3.3.11). */
const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** Lines longer than 75 bytes go on to the next one, which then starts with a space (§3.1). */
function fold(line: string): string {
  const out: string[] = [];
  let now = "", bytes = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (bytes + n > 74) { out.push(now); now = " "; bytes = 1; }
    now += ch;
    bytes += n;
  }
  return [...out, now].join("\r\n");
}

/** The next time one of these days (0 = Monday) comes round at this hour. */
export function nextTime(days: number[], hour: number, minute: number, now = new Date()): Date {
  for (let i = 0; i <= 7; i++) {
    const d = daysFrom(now, i), at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute);
    if (days.indexOf(fromMonday(d)) >= 0 && at > now) return at;
  }
  return now;
}

/** `days`: 0 is Monday. `time`: "18:00". The times are local ones with no time zone, so it stays at six wherever they are. */
export function makeReminder({ days, time, url, title, body, now = new Date() }: { days: number[]; time: string; url: string; title: string; body: string; now?: Date }): string {
  const [h, m] = time.split(":").map(Number), first = nextTime(days, h, m, now);
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), at = `${dayKey(first).replace(/-/g, "")}T${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Purna//Reminder//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:purna-${stamp}-${days.join("")}@purna`, `DTSTAMP:${stamp}`, `DTSTART:${at}`, "DURATION:PT15M",
    `RRULE:FREQ=WEEKLY;BYDAY=${days.slice().sort((a, b) => a - b).map((d) => BYDAY[d]).join(",")}`,
    `SUMMARY:${text(title)}`, `DESCRIPTION:${text(`${body}\n${url}`)}`, `URL:${url}`, "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(title)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
