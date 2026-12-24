// English, the language Purna is written in: the family's page (`EN`) and a round (`PLAY_EN`).
import type { AlongText } from "../along-text";
import type { PlayText } from "../play-text";
import type { SessionJson } from "../types";
import { plural, repeats, side, turnOf } from "./say";

/** "four", for a number of days. */
const DAYS = ["no", "one", "two", "three", "four", "five", "six", "seven"];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** So many days a week. */
export const often = (days: number) => (days === 7 ? "every day" : days === 1 ? "on one day a week" : `on ${days} days a week`);

export const EN = {
  // Found and missed, wherever a round is shown
  left: "Left", right: "Right",
  ofN: (a: number, b: number) => `${a} of ${b}`,
  allFound: "Found them all, on both sides.",
  found: (l: number, lt: number, r: number, rt: number) => `Found ${l} of ${lt} on the left and ${r} of ${rt} on the right.`,
  felt: (c: "fine" | "tired" | "dizzy"): string => (c === "fine" ? "Felt fine" : c === "tired" ? "Felt tired" : "Felt dizzy"),
  measures: { sides: "Left vs right", chipped: "Broken ones touched", order: "Search order", head: "Turned to look" },
  notDiagnosis: "Practice result, not a diagnosis. Share it with your therapist.",
  replayAria: (lit: number, mL: number, mR: number, cL: number, cR: number) => `Table seen from above. ${lit} found, numbered in order. Missed: ${mL} on the left, ${mR} on the right. Broken ones touched: ${cL} with the gap on the left, ${cR} with the gap on the right.`,
  replayLeft: "← Left", replayRight: "Right →", replaySeat: "they sit here",
  attentionAria: (leftPct: number) => ` Warm light on the table shows where they faced: ${leftPct}% of the time, the left half.`,
  noSessions: "No rounds yet",
  trendAria: (n: number, l0: string, l1: string, r0: string, r1: string) => `Over ${n} round${n === 1 ? "" : "s"}: found on the left went from ${l0} to ${l1}; on the right, from ${r0} to ${r1}.`,

  // The family's page: its frame
  yourPage: "Your page",
  tabs: { today: "Today", rounds: "Rounds", therapist: "Therapist", family: "Family" },
  start: "Start a round",
  practiceOf: (name: string) => `${name}’s practice`,
  example: "Example", exampleName: "Papa",
  exampleB: "Papa is made up, and so are his rounds. To start a page of your own, play a round and press Save.",
  exampleLeave: "I have a code",
  away: { h: "We can’t reach Purna just now", b: "Your page is safe. Check your connection, then try again.", again: "Try again" },
  signedOut: "Signed out on this device. Use your invite link to come back. If this device isn’t yours, clear the browser’s history too: your link can still be in it.",
  deleted: "Everything is deleted. To start again, play a round and press Save.",
  keyGone: "This family link isn’t valid any more. Ask your family for a new invite link, or play a round and press Save to start a new page.",
  copyThis: "Copy this:", copied: "Copied",
  close: "Close",
  // A link opened on a device that has a page already, and a page that doesn't open
  invite: {
    h: (name: string) => `This device already has ${name}’s page`, hSome: "This device already has a page", hGone: "The page on this device doesn’t open any more",
    b: (name: string) => `The link you opened is for ${name}’s page.`, bSame: (name: string) => `The link you opened is for another page, also called ${name}.`,
    stay: (name: string) => `Keep ${name}’s page`, stayHere: "Keep the page that’s here", notNow: "Not now", open: (name: string) => `Open ${name}’s page`, other: "Open the other page",
    forgets: "If you open the other page, this device forgets the one it has. To come back to it, you need its invite.",
    keeps: "If you open the other page, this one stays on the device. To see it again, sign out of the other.",
    deadH: "That link doesn’t work any more", deadB: "Ask for a new one. Nothing has changed on this device.",
  },
  shut: {
    h: "Your page didn’t open", b: "The key on this device didn’t open it. That can be our mistake, so nothing here has been deleted. Try again in a few minutes.",
    gone: "Has somebody in the family deleted the page? Then let this device forget it, along with anything still waiting here to be sent.", forget: "Forget this page",
  },
  unkept: (family: string, show: string) => `This browser won’t remember this page. Before you close it, press “${family}”, then “${show}”, and send the invite to yourself.`,

  // Today
  week: {
    h: "This week",
    days: (n: number) => (n >= 7 ? "Practice on every day this week." : `${Up(DAYS[n])} ${plural(n, "day", "days")} of practice this week.`),
    first: "The first petal is lit.", fresh: "A new week.", none: "No rounds yet this week.", never: "The first round goes here.",
    each: "Each day with a round lights a petal. Resting days are fine.",
    before: (n: number) => `Last week had ${DAYS[n]} ${plural(n, "day", "days")} of practice. Resting days are fine too.`,
    few: "One round is enough to begin again, on a day that suits you both.",
    neverB: "Play one, press Save, and its flower shows up on this page.",
    aria: (lit: string, today: string) => `${lit ? `Days with a round this week: ${lit}.` : "No rounds yet this week."} Today is ${today}.`,
  },
  planSet: (level: string, delay: number) => `The therapist chose your next round: ${level}, a hint after ${delay} s.`,
  planStands: (level: string, delay: number) => `The therapist’s choice for every round: ${level}, a hint after ${delay} s.`,
  planEased: "A round felt tired or dizzy. So for a day, the rounds are easier than the therapist’s choice.",
  planAside: "A round felt dizzy, so Purna chooses the next ones, until the therapist has set them again. Let them know about it.",
  amount: (minutes: number, days: number) => `The therapist suggests about ${minutes} minutes, ${often(days)}.`,
  petals: "A petal for each one found.", dashed: "A dashed one was missed.",
  latest: "The latest round", firstRound: "The first round", see: "See this round",
  dizzy: "Dizziness is a reason to stop for the day. If it keeps happening, tell the therapist.",
  noticed: {
    h: { today: "What did you notice today?", yesterday: "What did you notice yesterday?" },
    when: { today: "Today", yesterday: "Yesterday", label: "Which day" },
    b: "Tap anything you saw. Purna doesn’t send anybody a message. The therapist sees it only when they open your page, so if it matters, call them.", bNobody: "Tap anything you saw. Purna doesn’t send anybody a message. When you share this page, the therapist sees it only when they open it, so if it matters, call them.",
    own: "These are your own notes, not a test.", pillsB: "Don’t double the next dose. Call the pharmacist or the doctor today.",
    kinds: { plate: "Left food on one side", bumped: "Bumped or knocked something", person: "Missed someone or something on that side", dressing: "Missed a sleeve or half the face", reading: "Missed words when reading", pills: "Missed pills", none: "Nothing" },
    none: { today: "Nothing today", yesterday: "Nothing yesterday" },
    said: { saving: "Saving…", saved: "Saved.", kept: "Kept on this device for now. It goes out when you’re back online.", refused: "That didn’t save, so it’s back the way it was. Please try again.", example: "This is an example, so it isn’t saved." },
    lately: "In the last two weeks", days: (n: number) => `${n} ${plural(n, "day", "days")}`,
  },
  tip: { h: "One small thing for today", another: "Another one" },
  steps: {
    h: "First steps", done: (n: number, of: number) => `${n} of ${of} done`, hide: "Put this list away", ticked: "done",
    round: "The first round is saved", roundB: "Its flower is on this page.", roundYet: "Play a round and save it", roundYetB: "Its flower comes to this page.",
    share: "Share with the therapist", shareB: "One link, and no account for them to make.",
    invite: "Invite the family", inviteB: "Brothers, sisters, whoever helps.",
    print: "Print the fridge card", printB: "What helps, on one page, for everyone who visits.",
    remind: "Set a reminder", remindB: "A time that suits you, in your own calendar.",
    home: "Put Purna on the home screen", homeB: "One tap to your page, like any other app.", homeSafari: "Safari forgets this page after a week without a visit. An app there doesn’t.",
  },
  newNote: "A note from the therapist", allNotes: "All notes",

  // The check, on Today and under Rounds
  check: {
    h: "The check", b: "The same kind of table every time, with no bell, so one can be laid beside the next. Stay with them, and don’t help with this one.", start: "Start a check",
    first: "A good moment for the first one is after a few rounds of practice.", from: (day: string) => `The next one is worth doing from ${day}.`, due: "It’s time for the next one.",
    key: "Each dot is a whole lamp, from the far left of the table to the far right. The bright ones were found.",
    chance: "A small change can be chance. Nobody knows yet how much a check moves by itself.",
    latest: "The latest check", planned: "The therapist asked for a check next.", today: "It’s a good time for a check, too.",
  },

  // Rounds
  rounds: {
    h: "Rounds", since: (n: number, when: string) => (n === 1 ? "One round so far." : `${n} rounds since ${when}.`),
    newest: (n: number, of: number, tab: string) => `These are the newest ${n} of ${of} rounds. To get them all, download the page under “${tab}”.`,
    gardenH: "Every round is a flower", gardenB: "The oldest first. Open one to watch the search.",
    next: "Next round", earlier: (n: number) => `Show ${n} earlier ${plural(n, "round", "rounds")}`,
    of4: (n: number) => `${n} of 4 rounds before Purna compares`,
    of4B: "A single round can go well or badly by chance. From four rounds on, this page says whether the side they miss is changing.",
    change: {
      all: (side: "L" | "R") => `Finding everything on the ${side === "R" ? "right" : "left"}, from the first round to the last.`,
      same: (side: "L" | "R") => `No clear change on the ${side === "R" ? "right" : "left"} yet.`,
      more: (side: "L" | "R") => `Finding more on the ${side === "R" ? "right" : "left"} than at the start.`,
      less: (side: "L" | "R") => `Finding less on the ${side === "R" ? "right" : "left"} than at the start.`,
      alone: (side: "L" | "R") => `Finding more on the ${side === "R" ? "right" : "left"} without a hint.`,
    },
    counts: (a: number, aOf: number, b: number, bOf: number, k: number) => `${a} of ${aOf} in the first ${DAYS[k]} rounds, ${b} of ${bOf} in the last ${DAYS[k]}.`,
    alone: (a: number, aOf: number, b: number, bOf: number, k: number) => `Without a hint: ${a} of ${aOf} in the first ${DAYS[k]} rounds, ${b} of ${bOf} in the last ${DAYS[k]}.`,
    why: {
      all: () => "Rounds this good can’t show a change, and they don’t mean it’s gone. A road or a busy kitchen asks much more than a quiet table. Driving and being alone are still for the doctor to decide.",
      same: (name: string) => `${name}’s rounds go up and down by themselves, so Purna waits until it’s clear. This looks only at the side they miss. If they suddenly miss things on the other side too, call your local emergency number now.`,
      more: (name: string) => `That’s more than ${name}’s usual ups and downs. It doesn’t say anything yet about daily life.`,
      less: (name: string) => `That’s more than ${name}’s usual ups and downs. Tell their doctor or therapist this week, even if it looks like tiredness. If it came on suddenly, or anything else is new, call your local emergency number now: it can be a stroke.`,
    },
    mixed: "Only rounds played the same way are compared.", mixedAt: (level: string) => `Here, that’s the ones at ${level}.`, turned: "Only rounds for this side count here.",
    chart: "Found in each round", missed: (side: "L" | "R") => `${side === "R" ? "Right" : "Left"}, the side they miss`,
    all: "All", half: "Half", none: "None",
    band: (name: string) => `${name}’s usual ups and downs`,
    table: "Show the numbers", noTable: "Hide the numbers", day: "Day",
  },
  round: {
    searchH: "The search", legend: "The line is the search, in order. The dashed rings are the ones they missed.", again: "Play it again",
    getting: "Getting the search…", failed: "We couldn’t get this search.", gone: "Somebody in the family has deleted this round.",
    wentH: "How it went", what: "What these mean",
    send: "Send the flower", line: (name: string) => `${name}’s flower from a round of practice.`, notTest: "A round of practice, not a test.", sent: "Saved as a picture.",
    details: "Details for the therapist", earlier: "Earlier round", later: "Later round",
    drop: "Delete this round", dropB: "It will be gone for everyone, the therapist too. This can’t be undone.", dropNo: "That didn’t work. Check your connection and try again.",
  },

  // The therapist
  therapist: {
    h: "Bring the therapist in",
    b: "One link shows them every round, what was missed and what you noticed. They don’t need an account.",
    make: "Make a link", making: "Making it…", works: "You can stop it at any time.",
    howLong: "How long should it work?", spans: ["A week", "A month", "Three months"] as [string, string, string], longer: "One more month", endedH: "Links that have stopped", endedOn: (when: string) => `Stopped on ${when}`, again: "Let it work again",
    later: (until: string) => `It works until ${until} now. The therapist can use the link they have.`,
    ready: "Your link is ready", readyB: (until: string) => `Let them scan this at the appointment, or send them the link. It works until ${until}.`,
    qr: "A square code that opens the therapist’s link", copy: "Copy the link", whatsapp: "WhatsApp", email: "Email", more: "WhatsApp and more", paste: "Copied. Now paste it in WhatsApp.",
    line: (name: string, until: string) => `Here are ${name}’s practice rounds with Purna. The link works until ${until}.`, subject: (name: string) => `${name}’s practice with Purna`,
    linksH: "Links that work now", until: (when: string) => `Works until ${when}`, show: "Show it", stop: "Stop", another: "Make another",
    stopped: "Stopped. That link no longer works.", elsewhere: "Made on another device",
    exampleB: "On your own page, you make a link here and send it, or let them scan it at the appointment.", exampleSee: "See what a therapist sees",
    notesH: "Notes from the therapist", notesNone: "When the therapist writes a note on your link, it shows up here.",
    askH: "Good questions for the next visit", askB: "Tick the ones you want to ask, then copy them.",
    ask: [
      "Is it neglect, a problem with the visual field, or both?",
      "Which side should we put things on, and when?",
      "How often should we practise, and for how long?",
      "Is it safe for them to walk, cook or take pills alone?",
      "When will you test again?",
    ],
    askCopy: (n: number) => (n === 0 || n === 5 ? "Copy all five" : `Copy ${DAYS[n]} ${plural(n, "question", "questions")}`),
  },

  // The family
  family: {
    h: "Bring the family in",
    b: "Brothers, sisters, children, a carer. Anyone with the invite sees everything here and can add to it, so send it only to people you trust.",
    show: "Show the invite", title: "Invite family", titleB: "They open the link, or scan the code, and this page opens on their phone too.",
    qr: "A square code that opens this page on another phone", copy: "Copy the invite", line: (name: string) => `Here’s the page where we follow ${name}’s practice.`,
    remindH: "A reminder that suits you", remindB: "Pick the days and a time. It goes into your own calendar, and opens a round when you tap it. Purna never messages you.",
    days: "Days", time: "Time", add: "Add to my calendar", pick: "Pick at least one day.", added: "Your calendar file is ready. Open it to add the reminder.",
    homeH: "Purna on your home screen", homeB: "Your page and a round, one tap away. A round works without the internet too.", homeAdd: "Add it", homeIos: "In Safari, tap Share, then “Add to Home Screen”.",
    homeKeeps: "Safari forgets this page after seven days without a visit. The app on your home screen keeps it.", homeOwn: "Safari clears this page after seven days without a visit, with every round on it. An app on the home screen keeps its own pages. So take a copy of this one, add Purna to the home screen, and open the copy there.",
    event: "A round with Purna", eventB: "About ten minutes of practice for the side they miss, when they’re rested.",
    dataH: "Everything here is yours", dataB: "Download the whole page as one file. It’s made on this device.",
    csv: "Spreadsheet (CSV)", json: "Every detail (JSON)", getting: (n: number, of: number) => `Getting round ${n} of ${of}…`, got: "Downloaded.",
    deviceH: "This page", since: (name: string, when: string) => `For ${name}, since ${when}`, look: "Light or dark", language: "Language",
    exampleB: "On your own page, you invite the family here, download everything, and delete it whenever you like.",
    diary: { head: ["Date", "Time", "What", "Level", "Left found", "Left of", "Right found", "Right of", "Hints", "How it felt", "In words"] as [string, string, string, string, string, string, string, string, string, string, string], round: "Round", noticed: "Noticed", note: "Note from the therapist" },
  },
  signOut: "Sign out on this device",
  signOutLoses: (n: number) => (n === 1 ? "One round here isn’t on the page yet. Signing out takes it off this device." : `${n} rounds here aren’t on the page yet. Signing out takes them off this device.`),
  importLogger: "Add a round by hand", importTitle: "Add a round by hand",
  importHelp: "For people testing the glasses. If a round couldn’t be sent, copy the line that starts with PURNA_SESSION from the Lens Studio Logger and paste it here.",
  sessionLine: "Session line", importBtn: "Import", imported: "Imported", alreadyHere: "Already here. Nothing changed.",
  notASession: "That doesn’t look like a Purna session. Copy the whole line that starts with PURNA_SESSION.",
  // A page that's kept on this device and nowhere else
  own: {
    h: "This page is only on this device", b: "Nothing on this page is sent, unless you let somebody watch a round. Nobody can open it anywhere else, and if this browser is cleared, it’s gone. So take a copy now and then.", copy: "Take a copy",
    therapistH: "They can read it right here", therapistB: "Hand them this device. They see every round, what was missed and what you noticed, and they can write you a note or choose the next round.", therapist: "Open the therapist’s page",
    deleteHelp: "Removes every round and note, and what you noticed, from this device. Nobody else has them, unless you took a copy. This can’t be undone.",
    fromFile: "From the file that was opened here.", fileAsk: "If it surprises you, ask the therapist first.",
  },
  deleteAll: "Delete everything", deleteTitle: "Delete everything?",
  deleteHelp: "Removes every round, note and link, and what you noticed, for the whole family. It also unlinks any glasses or headset. This can’t be undone.",
  typeToConfirm: (name: string) => `Type “${name}” to confirm`, cancel: "Cancel",
};
export type Dict = typeof EN;

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
/** A round in four plain lines. `right`: it's the right side they miss. */
export const linesEn = (s: SessionJson, right: boolean): { label: string; value: string }[] => {
  const n = s.near, { back, again } = repeats(s), deg = turnOf(s, right), gap = (k: number, side: string) => (k ? [`${k} with the gap on the ${side}`] : []);
  const broken = [...gap(n.fpChipLeft, "left"), ...gap(n.fpChipRight, "right"), ...(again ? [`pressed again ${times(again)}`] : [])];
  return [
    { label: "Left and right", value: `${n.leftHits} of ${n.leftTotal} on the left, ${n.rightHits} of ${n.rightTotal} on the right` },
    { label: "Broken ones touched", value: broken.length ? broken.join(", ") : "None" },
    { label: "The path", value: n.bestR === null ? "Too short to say" : n.crossings + back === 0 ? "Never crossed itself" : [n.crossings ? `Crossed itself ${times(n.crossings)}` : "", back ? `${n.crossings ? "went" : "Went"} back to ${back} already found` : ""].filter(Boolean).join(", ") },
    { label: "Turned to look", value: deg > 0 ? `As far as ${deg}° to the ${right ? "right" : "left"}` : `Didn’t turn ${right ? "right" : "left"}` },
  ];
};

export const PLAY_EN: PlayText = {
  table: "The table. The left and right arrow keys look around, up and down pick a lamp, Enter lights it, and P pauses.",
  whole: "Whole", done: "Found", broken: (s) => `Broken on the ${side(s, "left", "right")}`,
  h: { lamps: "Find the whole lamps.", flowers: "Find the whole daisies.", cups: "Find the whole cups.", apples: "Find the whole apples.", biscuits: "Find the whole biscuits." },
  lede: "Light every whole lamp and leave the broken ones. Look on both sides of the table.", ledeOther: "Tap every whole one and leave the rest. Look on both sides of the table.",
  onTable: "On the table", sideH: "Which side gets missed?", sideB: "Not sure? Leave it on Left.", left: "Left", right: "Right",
  sideOther: (s) => `Lately, more was missed on the ${s === "R" ? "right" : "left"} than on the ${s === "R" ? "left" : "right"}. Is that the side that gets missed? Then choose it here. If it came on suddenly, or anything else is new, call your local emergency number now: it can be a stroke.`,
  start: "Start", starting: "Getting the table ready…", sound: (s) => `Turn the sound on if you can. If you’re stuck, a bell rings from the ${side(s, "left", "right")}.`,
  care: "Practising after a stroke? Ask your therapist first, and your doctor if you’ve ever had a fit or a blackout. Have someone sit with you.", careLink: "Read this first", settings: "Settings",
  chosen: (level, s) => `Your therapist chose this round: ${level}, with a hint after ${s} seconds.`, eased: "You felt tired or dizzy, so this round is easier than the one your therapist chose.", usual: "Play the usual round instead",
  ask: "One of these is whole. Tap it.", no: "That one has a piece missing. Try another one.", yes: "That’s it. Now find them all.", skip: "Skip",
  first: "Light every whole lamp. Drag to look around.", firstOther: "Tap every whole one. Drag to look around.",
  lookL: "Look left", lookR: "Look right", pause: "Pause", paused: "Paused", pausedB: "Take your time. The round waits for you.", leave: "Leave the broken ones.", leaveOther: "Leave the rest.", on: "Carry on", end: "Finish", finish: "Finish here",
  ended: "That’s the end of this round. Well done.",
  rest: "You’ve been practising for about ten minutes. A short rest helps.",
  bell: (s) => `A bell rings from the ${side(s, "left", "right")}.`, bellAhead: "A bell rings from straight ahead.", light: (s) => `Light comes from the ${side(s, "left", "right")}.`,
  head: {
    turn: "Turn with your head", about: "The table follows your face. It uses the camera, and the picture never leaves this device.",
    starting: "Starting the camera…", finding: "Look straight at the screen.", on: "Turn your head. The table follows.",
    lost: "No face in view. Sit in front of the screen, or use the arrows.",
    denied: "The camera is blocked for this page. Allow it in the browser’s address bar, or use the arrows.",
    missing: "There’s no camera to use here. The arrows work just as well.", failed: "The camera didn’t start. The arrows work just as well.",
    dark: "The camera can’t see your face in this light. Sit facing the lamp or the window, or use the arrows.",
    asked: "The camera needs your yes. Switch this on again and press Allow, or use the arrows.",
    busy: "Another app is using the camera. Close it and switch this on again, or use the arrows.",
    inside: "The camera doesn’t work inside this app. Open this page in Chrome or Safari, or use the arrows.",
    first: "Light every whole lamp. Turn your head to look around.", firstOther: "Tap every whole one. Turn your head to look around.",
  },
  follow: {
    table: "Things float across the table. When one glows, press Enter. P pauses.",
    first: "First, a warm-up.", rule: "Follow the one that glows, and touch it.", go: "Good. Now watch where it goes.", done: "That’s the warm-up done.",
    stop: "Stop", off: "The warm-up is switched off now. Ask the therapist before anyone switches it on again.",
  },
  feelH: "How did that feel?", fine: "Fine", tired: "Tired", dizzy: "Dizzy",
  fineB: "Good.", tiredB: "Thanks for saying. Rest now. The next round stays at the same level.",
  dizzyB: "Stop for today, and sit or lie down until it passes. If it’s sudden or severe, or comes with weakness, numbness, trouble speaking or a drooping face, call your local emergency number now. These can be signs of a stroke.",
  result: (l, lt, r, rt) => `You found ${l} of ${lt} on the left and ${r} of ${rt} on the right.`, all: "You found them all, on both sides.", none: "Thank you for practising.",
  oneSide: (s, n) => `You found ${n} on the ${side(s, "left", "right")}. The ${side(s, "right", "left")} is still waiting.`,
  petals: "A petal for each one found.", dashed: "The dashed ones are still waiting.",
  hear: "Read it to me", hush: "Stop reading", aloud: "Read aloud", heard: (s, n, of) => `On the ${side(s, "left", "right")}, ${n} of ${of}.`, well: "Well done.",
  see: "See how it went", simple: (n, all) => (n === 0 ? "Thank you for practising today." : all ? `You found all ${n}. Well done.` : `You found ${n} today. Well done.`),
  more: "Next time there are more to find.", fewer: "Next time there are fewer to find.",
  seeH: "Where you looked", seeLine: "The line is your search, in order.", seeMissed: "The rings are the ones still waiting.", replay: "Play it back", again: "Another round", therapist: "Show a therapist", numbers: "All the numbers",
  private: "Nothing has left this browser.",
  share: "Send the flower", shareLine: (n) => (n ? `${n}’s flower from today’s round.` : "The flower from today’s round."), shared: "Saved as a picture.",
  check: {
    h: "Time for a check.", lede: "Light every whole lamp, as usual. This time no bell rings. Press Done when you think you’ve found them all.",
    beside: "Sitting with them? Let them do this one by themselves, so it can be laid beside the last.",
    start: "Start the check", asked: "Your therapist asked for this check.", usual: "Play a usual round instead",
    first: "Light every whole lamp. Press Done when you’ve finished.", done: "Done",
    before: (day, l, lt, r, rt) => `The check on ${day}: ${l} of ${lt} on the left, ${r} of ${rt} on the right.`,
    chance: "A small change can be chance.", alone: "The next check can be laid beside this one. Two weeks is a good gap.",
  },
  saveH: "Keep this flower", saveRound: "Keep this round", saveB: "Save it on a private page for the family, with no account. Tomorrow’s flower goes beside it.", saveName: "Who played?", keep: "Save", saveNameEx: "For example, Dad", save: "Save it on a new page", saving: "Saving…",
  saveTo: (n) => `Save it on ${n}’s page`, saved: (n) => `It’s on ${n}’s page.`, kept: (n) => (n ? `Kept on this device for now. It goes to ${n}’s page when you’re back online.` : "Kept on this device for now. It goes to the family’s page when you’re back online."), open: "Open the page", saveFail: "That didn’t save. Check your connection and try again.",
  shut: "The page on this device didn’t open. Try again in a moment. Or save this on a new page: this device then forgets the old one.", retry: "Try again",
  only: "Only on this device", onlyB: "Make a page on this device alone. Nothing is sent, nobody can open it anywhere else, and if this browser is cleared, it’s gone.", onlySafari: "Safari also clears it after seven days without a visit. The page says how to keep it.", onlyNo: "This browser won’t keep anything. Open Purna in an ordinary window, or switch off “Only on this device”.",
  goes: "It goes to Purna’s server, maybe in another country. Save it only if whoever played agrees.", goesMore: "Privacy",
  unsaved: (n) => (n === 1 ? "One round isn’t saved yet." : `${n} rounds aren’t saved yet.`),
  minutes: (n) => `${n} ${plural(n, "minute", "minutes")} today. Purna suggests about ten, on most days.`, minutesSet: (n, minutes, days) => `${n} ${plural(n, "minute", "minutes")} today. Your therapist suggests about ${minutes}, ${often(days)}.`, firstDay: "For a first day, one round is plenty.", enough: "That’s enough for today",
  next: { h: "When’s the next one?", at: "Tomorrow at", other: "Another day", google: "Google Calendar opens, already filled in. Google gets the time, never a name or a result." },
  goAlong: "If you go on, the next rounds are saved there too.",
  whose: (n) => `Was this ${n}’s round?`, trying: "No, I was trying it", leftOut: (n) => `It stays off ${n}’s page.`,
  slip: "I pressed the wrong one",
};

/** Watching a round along. */
export const along: AlongText = {
  open: "Let someone watch along", h: "Watch along", lede: (host) => `On another phone or computer, open ${host}/along and type these letters.`,
  making: "Getting your letters…", failed: "The letters didn’t come. This part needs the internet.", retry: "Try again", over: "Nobody can watch any more. Share again for new letters.",
  letters: (s) => `Your letters: ${s}`, scan: "Or scan this.", copy: "Copy the link", copied: "Copied", stop: "Stop sharing",
  plain: "Whoever has these letters can see the table and where you look. They can pause the round and finish it. Nothing is kept.",
  watching: (n) => (n === 0 ? "Nobody is watching yet." : n === 1 ? "1 person is watching." : `${n} people are watching.`),
  sign: (n) => `${n} watching`,
  did: { pause: "Whoever is watching pressed Pause.", go: "Whoever is watching pressed Carry on.", finish: "Whoever is watching finished the round." },
  enterH: "Watch a round as it happens", enterB: "Ask whoever plays for their six letters.", beside: "Not in the same room? Make sure someone is with them.", field: "The six letters", watch: "Watch",
  short: "It takes all six letters. Ask them to look on both sides.",
  is: {
    opening: "Opening…", away: "Their connection dropped. The round goes on without it.", lost: "No connection here. Trying again…",
    unknown: "Nobody is sharing a round with these letters. Check them, or ask for new ones.", full: "Five people are watching already.", often: "There were a lot of tries from your internet connection just now. Wait a minute, then try again.", over: "That’s the end of it. Nothing was kept.",
  },
  another: "Type other letters",
  now: { ready: "Getting ready", learn: "Learning the rule", round: "Searching", paused: "Paused", feel: "Saying how it felt", flower: "Looking at the flower", rest: "Resting for two minutes" },
  readyB: "The table shows here once the round begins.",
  found: (n, of) => `${n} of ${of} found`,
  unlooked: { left: "The left end hasn’t been looked at yet.", right: "The right end hasn’t been looked at yet.", both: "Neither end has been looked at yet.", none: "The whole table has been looked at." },
  bell: (s) => (s === "C" ? "The bell rang, straight ahead." : `The bell rang, from the ${side(s, "left", "right")}.`), light: (s) => `A light came on, on the ${side(s, "left", "right")}.`, broken: "A broken one was pressed.",
  bright: "Bright: in front of them now", dark: "Dark: not looked at yet", ring: "Ring: still to find",
  check: "This round measures, so there’s no bell. Let them finish it on their own.",
  well: "Do they look well to you? Many people don’t say so when they feel unwell. If they’re pale or sweating, or rub their eyes or neck, stop for today, and make sure someone stays with them. If it hasn’t passed in a few minutes, or they have chest pain or seem confused, whoever is with them should call the emergency number.",
};
