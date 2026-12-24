// Where the data goes, as four rooms and the doors between them: what Plan (plan.tsx) lights up for each thing somebody may
// want to follow, and how long everything is kept. Every line is true of the code: family/src/api.ts, src/cleanup.ts,
// migrations, web/src/lib/{unsent,here,clinic}.ts. web-test/trust.test.tsx holds the numbers to them.

export type Room = "device" | "cloud" | "family" | "therapist";
/** The three doors, and what each one says when it's open. */
export type Door = "save" | "key" | "link";
export type Glyph = "round" | "plate" | "note" | "face" | "key" | "print" | "ip" | "at";
/** `step`: the order it gets there, from 0. Without one the room stays dark: it's never seen there. */
export interface Stop { step?: number; says: string; glyph?: Glyph }
export interface Thing { id: string; name: string; glyph: Glyph; line: string; rooms: Record<Room, Stop>; doors: Partial<Record<Door, string>> }

export const ROOMS: { id: Room; name: string }[] = [{ id: "device", name: "This device" }, { id: "cloud", name: "Cloudflare" }, { id: "family", name: "The family" }, { id: "therapist", name: "The therapist" }];
export const DOORS: Record<Door, string> = { save: "Save", key: "Family’s key", link: "Therapist’s link" };
const NEVER = { says: "Never gets here." }, NOTHING = { says: "Nothing here." };

export const THINGS: Thing[] = [
  {
    id: "round", name: "A round", glyph: "round", line: "A round goes nowhere until somebody presses Save. The next ones of that sitting follow it.", doors: DOORS,
    rooms: {
      device: { step: 0, says: "Stays in this tab until somebody presses Save. Close the tab, and it’s gone." }, cloud: { step: 1, says: "Keeps every saved round, until the family deletes it." },
      family: { step: 2, says: "Sees every round. Can download them, delete one, or delete them all." }, therapist: { step: 2, says: "Sees every round, for as long as the link works." },
    },
  },
  {
    id: "own", name: "A page on one device", glyph: "round", line: "With “Only on this device” switched on, the first round makes a page here, and here it stays.", doors: {},
    rooms: {
      device: { step: 0, says: "Keeps every round, what was noticed and the therapist’s notes, in this browser alone." }, cloud: NEVER,
      family: { says: "Whoever holds this device can open it. It leaves only as a file, if somebody takes a copy." }, therapist: { says: "Reads it on this device, or not at all." },
    },
  },
  {
    id: "along", name: "A round somebody watches", glyph: "round", line: "Only after somebody presses “Let someone watch along”, and only until the page that plays is closed.", doors: { save: "Sharing", key: "Six letters", link: "Six letters" },
    rooms: {
      device: { step: 0, says: "Says what happens on the table. No name goes with it, and no picture or sound." }, cloud: { step: 1, says: "Passes it on from memory, and writes none of it down." },
      family: { step: 2, says: "Whoever has the letters sees the table live, and can pause the round. Nothing stays on their phone." }, therapist: { step: 2, says: "The same, if somebody gave them the letters." },
    },
  },
  {
    id: "camera", name: "The camera’s picture", glyph: "face", line: "The camera is off until somebody switches on “Turn with your head”.", doors: {},
    rooms: { device: { step: 0, says: "Each picture says which way a face is turned, and is forgotten at once." }, cloud: NEVER, family: NEVER, therapist: NEVER },
  },
  {
    id: "noticed", name: "What the family noticed", glyph: "plate", line: "Food left on one side, a missed sleeve, a bumped door: a tap on the family’s page.", doors: { key: DOORS.key, link: DOORS.link },
    rooms: {
      device: NOTHING, cloud: { step: 1, says: "Keeps the day and what was tapped. There’s no room for free text." },
      family: { step: 0, says: "Taps what they saw that day." }, therapist: { step: 2, says: "Sees the last 90 days, next to the rounds." },
    },
  },
  {
    id: "note", name: "A therapist’s note", glyph: "note", line: "At most 1,000 characters, and everyone in the family can read it.", doors: { key: DOORS.key, link: DOORS.link },
    rooms: {
      device: NOTHING, cloud: { step: 1, says: "Keeps it until the family deletes the page." },
      family: { step: 2, says: "Reads it on their page, with the date." }, therapist: { step: 0, says: "Writes it on the page the link opens." },
    },
  },
  {
    id: "keys", name: "The keys", glyph: "key", line: "Send a link by WhatsApp or email, and that service carries the key too.", doors: {},
    rooms: {
      device: { step: 0, says: "Keeps the family’s key, once a round has been saved from here." }, cloud: { says: "Keeps only a fingerprint. Even a copy of the database couldn’t open a page.", glyph: "print" },
      family: { step: 1, says: "Every phone with the invite keeps the key in its browser." }, therapist: { step: 1, says: "Their browser keeps the link, until they press Forget everyone." },
    },
  },
  {
    id: "ip", name: "An IP address", glyph: "ip", line: "Every website sees the address a request comes from. This is what happens to it here.", doors: { save: "Every request" },
    rooms: {
      device: { step: 0, says: "Sends it along with every request, as on any website." }, cloud: { step: 1, says: "Purna counts tries by it for a minute at a time, and never writes it down. Cloudflare’s traffic statistics keep it with samples of the requests, for 31 days." },
      family: NEVER, therapist: NEVER,
    },
  },
  {
    id: "email", name: "An email address", glyph: "at", line: "Only if you ask us to tell you when Purna is ready for a headset.", doors: { save: "Tell me" },
    rooms: {
      device: { step: 0, says: "Typed on the Devices page, by whoever wants to know." }, cloud: { step: 1, says: "On a list of its own, next to no round, until that one email is sent. Two years at most." },
      family: NEVER, therapist: NEVER,
    },
  },
];

/** The same in four lines, for the page: the whole list is on the privacy page, and in KEPT for the printed answers. */
export const KEPT_SHORT: { until: string; what: string }[] = [
  { until: "Until the family deletes it", what: "Their rounds, the name on their page, what they noticed and the therapist’s notes. One round at a time, or all of it with one button." },
  { until: "Two years at most", what: "An email address somebody left with us, until the one email has gone to it. A report from the test of a headset. Neither is linked to a page." },
  { until: "30 days", what: "A round from glasses that nobody linked to a page. The record of a therapist’s link, once it has ended. And that something was deleted: the number it had, never what it was." },
  { until: "7 days at most", what: "A line about something that went wrong on our side, without an IP address, a name or a round." },
];

/** Everything that's kept anywhere, and until when. */
export const KEPT: { what: string; where: string; until: string }[] = [
  { what: "A round nobody has saved", where: "The browser tab it was played in", until: "The tab is closed" },
  { what: "The key to a round that’s watched", where: "Its fingerprint, at Cloudflare", until: "Sharing stops, or two hours pass" },
  { what: "A round saved without the internet", where: "That device", until: "It has been sent. After 60 days it’s let go" },
  { what: "A page that’s only on one device", where: "That device’s browser", until: "Somebody presses **Delete everything**, or clears the browser" },
  { what: "A family’s rounds, the name on their page, what they noticed and the therapist’s notes", where: "The database", until: "The family presses **Delete everything**, or **Delete this round** for one of them" },
  { what: "The next round, when the therapist chose one", where: "The database", until: "They choose another. It’s offered until a round has been played with it" },
  { what: "What the therapist set for every round, and how much to practise", where: "The database", until: "They change it or take it back, the family stops their link, or 30 days after it ran out" },
  { what: "That a page, a round, a note or a link was deleted", where: "The database: the number it had, never what it was. A round’s number says when it was played", until: "30 days have passed. With it we can delete it again, if the database ever has to be put back" },
  { what: "A round from glasses nobody linked to a page", where: "The database", until: "30 days have passed" },
  { what: "A therapist’s link", where: "The database keeps its fingerprint, the therapist’s browser the link", until: "It works for a week, a month or three, as the family chose, or until they stop it. Its record goes 30 days after the day it was due to end" },
  { what: "An email address, for “tell me when it’s ready”", where: "The database, linked to nothing else", until: "The one email is sent, or two years have passed" },
  { what: "A report from the test of a headset, if somebody sent it: what the headset can do, and how two minutes in it went", where: "The database, linked to nothing else", until: "Two years have passed" },
  { what: "A line about something that went wrong on our side, without an IP address, a name or a round", where: "Cloudflare’s log", until: "7 days have passed, at most" },
  { what: "What the database looked like before", where: "Cloudflare’s own history of it", until: "30 days have passed, at most" },
];
