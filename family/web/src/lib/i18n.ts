// Every word on the family's page (/family), and the few a round shares with it. English comes first; Spanish, French,
// Portuguese and Hindi have what's been translated so far and show English for the rest (`say`). The therapist's view stays
// in English. Sentences built from numbers have their own functions, so each language keeps its own word order.
import { createContext, useContext } from "react";
import type { Lang } from "./lang";
import { measures } from "./session";
import type { SessionJson } from "./types";

export * from "./lang";

export const LangContext = createContext<Lang>("en");
export const useLang = () => useContext(LangContext);
export const locale = (l: Lang) => (l === "hi" ? "hi-IN" : l === "en" ? undefined : l);

/** "four", for a number of days. */
const DAYS = ["no", "one", "two", "three", "four", "five", "six", "seven"];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const EN = {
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
  example: "Example",
  exampleB: "Papa is made up, and so are his rounds. To start a page of your own, play a round and press Save.",
  exampleLeave: "I have a code",
  away: { h: "We can’t reach Purna just now", b: "Your page is safe. Check your connection, then try again.", again: "Try again" },
  signedOut: "Signed out on this device. Use your invite link to come back.",
  deleted: "Everything is deleted. To start again, play a round and press Save.",
  keyGone: "This family link isn’t valid any more. Ask your family for a new invite link, or play a round and press Save to start a new page.",
  copyThis: "Copy this:", copied: "Copied",
  close: "Close",

  // Today
  week: {
    h: "This week",
    days: (n: number) => (n >= 7 ? "Practice on every day this week." : `${Up(DAYS[n])} ${plural(n, "day", "days")} of practice this week.`),
    first: "The first petal is lit.", fresh: "A new week.", none: "No rounds yet this week.", never: "The first round goes here.",
    each: "Each day with a round lights a petal. Resting days are fine.",
    before: (n: number) => `Last week had ${DAYS[n]} ${plural(n, "day", "days")} of practice. Resting days are fine too.`,
    few: "A few minutes is enough, on a day that suits you both.",
    neverB: "Play one, press Save, and its flower shows up on this page.",
    aria: (lit: string, today: string) => `${lit ? `Days with a round this week: ${lit}.` : "No rounds yet this week."} Today is ${today}.`,
  },
  planSet: (level: string, delay: number) => `The therapist chose your next round: ${level}, a hint after ${delay} s.`,
  latest: "The latest round", firstRound: "The first round", see: "See this round",
  dizzy: "Dizziness is a reason to stop for the day. If it keeps happening, tell the therapist.",
  noticed: {
    h: { today: "What did you notice today?", yesterday: "What did you notice yesterday?" },
    when: { today: "Today", yesterday: "Yesterday", label: "Which day" },
    b: "Tap anything you saw. The therapist sees it next to the rounds.", bNobody: "Tap anything you saw. When you share this page, the therapist sees it next to the rounds.",
    own: "These are your own notes, not a test.",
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
  },
  newNote: "A note from the therapist", allNotes: "All notes",

  // Rounds
  rounds: {
    h: "Rounds", since: (n: number, when: string) => (n === 1 ? "One round so far." : `${n} rounds since ${when}.`),
    gardenH: "Every round is a flower", gardenB: "The oldest first. Open one to watch the search.",
    next: "Next round", earlier: (n: number) => `Show ${n} earlier ${plural(n, "round", "rounds")}`,
    of4: (n: number) => `${n} of 4 rounds before Purna compares`,
    of4B: "A single round can go well or badly by chance. From four rounds on, this page says whether the side they miss is changing.",
    change: {
      all: (side: "L" | "R") => `Finding everything on the ${side === "R" ? "right" : "left"}, from the first round to the last.`,
      same: (side: "L" | "R") => `No clear change on the ${side === "R" ? "right" : "left"} yet.`,
      more: (side: "L" | "R") => `Finding more on the ${side === "R" ? "right" : "left"} than at the start.`,
      less: (side: "L" | "R") => `Finding less on the ${side === "R" ? "right" : "left"} than at the start.`,
    },
    counts: (a: number, aOf: number, b: number, bOf: number, k: number) => `${a} of ${aOf} in the first ${DAYS[k]} rounds, ${b} of ${bOf} in the last ${DAYS[k]}.`,
    why: {
      all: () => "Rounds this good can’t show a change. A harder level can, if the therapist agrees.",
      same: (name: string) => `${name}’s rounds go up and down about this much anyway, so it may be chance.`,
      more: (name: string) => `That’s more than ${name}’s usual ups and downs. It doesn’t say anything yet about daily life.`,
      less: (name: string) => `That’s more than ${name}’s usual ups and downs. Being tired can do that, and so can a harder level. If it goes on, tell the therapist. If it came on suddenly, call their doctor.`,
    },
    mixed: "The rounds weren’t all at the same level, so take this with care.",
    chart: "Found in each round", missed: (side: "L" | "R") => `${side === "R" ? "Right" : "Left"}, the side they miss`,
    all: "All", half: "Half", none: "None",
    band: (name: string) => `${name}’s usual ups and downs`,
    table: "Show the numbers", noTable: "Hide the numbers", day: "Day",
  },
  round: {
    searchH: "The search", legend: "The line is the search, in order. The dashed rings are the ones they missed.", again: "Play it again",
    getting: "Getting the search…", failed: "We couldn’t get this search.",
    wentH: "How it went", what: "What these mean",
    send: "Send the flower", line: (name: string) => `${name}’s flower from a round of practice.`, sent: "Saved as a picture.",
    details: "Details for the therapist", earlier: "Earlier round", later: "Later round",
  },

  // The therapist
  therapist: {
    h: "Bring the therapist in",
    b: "One link shows them every round, what was missed and what you noticed. They don’t need an account.",
    make: "Make a link", making: "Making it…", works: "It works for 7 days. You can stop it at any time.",
    ready: "Your link is ready", readyB: (until: string) => `Let them scan this at the appointment, or send them the link. It works until ${until}.`,
    qr: "A square code that opens the therapist’s link", copy: "Copy the link", whatsapp: "WhatsApp", email: "Email", more: "More ways to send",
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
    event: "A round with Purna", eventB: "A few minutes of practice for the side they miss, when they’re rested.",
    dataH: "Everything here is yours", dataB: "Download the whole page as one file. It’s made on this device.",
    csv: "Spreadsheet (CSV)", json: "Every detail (JSON)", getting: (n: number, of: number) => `Getting round ${n} of ${of}…`, got: "Downloaded.",
    deviceH: "This page", since: (name: string, when: string) => `For ${name}, since ${when}`, look: "Light or dark", language: "Language",
    exampleB: "On your own page, you invite the family here, download everything, and delete it whenever you like.",
    diary: { head: ["Date", "Time", "What", "Level", "Left found", "Left of", "Right found", "Right of", "Hints", "How it felt", "In words"] as [string, string, string, string, string, string, string, string, string, string, string], round: "Round", noticed: "Noticed", note: "Note from the therapist" },
  },
  signOut: "Sign out on this device",
  importLogger: "Add a round by hand", importTitle: "Add a round by hand",
  importHelp: "For people testing the glasses. If a round couldn’t be sent, copy the line that starts with PURNA_SESSION from the Lens Studio Logger and paste it here.",
  sessionLine: "Session line", importBtn: "Import", imported: "Imported", alreadyHere: "Already here. Nothing changed.",
  notASession: "That doesn’t look like a Purna session. Copy the whole line that starts with PURNA_SESSION.",
  deleteAll: "Delete everything", deleteTitle: "Delete everything?",
  deleteHelp: "Removes every round, note and link, and what you noticed, for the whole family. It also unlinks any glasses or headset. This can’t be undone.",
  typeToConfirm: (name: string) => `Type “${name}” to confirm`, cancel: "Cancel",
};

type Dict = typeof EN;
/** Another language: its own words where it has them, English where it doesn't yet. */
const say = (own: Partial<Dict>): Dict => ({ ...EN, ...own });

const HI = say({
  example: "उदाहरण",
  signOut: "साइन आउट",
  practiceOf: (name) => `${name} का अभ्यास`,
  latest: "सबसे नया राउंड",
  allFound: "दोनों तरफ़ सारे मिले।",
  found: (l, lt, r, rt) => `बाईं ओर ${lt} में से ${l} और दाईं ओर ${rt} में से ${r} मिले।`,
  see: "खोज देखें",
  start: "राउंड शुरू करें",
  importLogger: "राउंड हाथ से जोड़ें",
  deleteAll: "सब कुछ मिटाएँ",
  left: "बायाँ",
  right: "दायाँ",
  notDiagnosis: "यह अभ्यास का परिणाम है, निदान नहीं। इसे अपने थेरेपिस्ट को दिखाएँ।",
  copied: "कॉपी हो गया ✓",
  copyThis: "इसे कॉपी करें:",
  importTitle: "राउंड हाथ से जोड़ें",
  importHelp: "चश्मे की जाँच करने वालों के लिए। अगर राउंड भेजा नहीं जा सका, तो Lens Studio Logger से PURNA_SESSION से शुरू होने वाली पंक्ति कॉपी करके यहाँ चिपकाएँ।",
  sessionLine: "सत्र की पंक्ति",
  importBtn: "जोड़ें",
  imported: "जुड़ गया ✓",
  alreadyHere: "यह पहले से यहाँ है। कुछ नहीं बदला।",
  notASession: "यह Purna सत्र नहीं लगता। PURNA_SESSION से शुरू होने वाली पूरी पंक्ति कॉपी करें।",
  deleteTitle: "सब कुछ मिटाएँ?",
  deleteHelp: "हर राउंड, नोट और डॉक्टर लिंक हट जाएगा, और जुड़ा चश्मा या हेडसेट अलग हो जाएगा। इसे वापस नहीं लाया जा सकता।",
  typeToConfirm: (name) => `पुष्टि के लिए “${name}” लिखें`,
  cancel: "रद्द करें",
  signedOut: "इस डिवाइस से साइन आउट हो गए। वापस आने के लिए अपना आमंत्रण लिंक खोलें।",
  deleted: "सब कुछ मिट गया। फिर से शुरू करने के लिए एक राउंड खेलिए और सेव दबाइए।",
  keyGone: "यह पारिवारिक लिंक अब मान्य नहीं है। परिवार से नया आमंत्रण लिंक माँगिए, या एक राउंड खेलकर सेव दबाइए और नया पेज शुरू कीजिए।",
  replayAria: (lit, mL, mR, cL, cR) => `ऊपर से दिखती मेज़। ${lit} मिले, क्रम से अंकित। छूटे: बाईं ओर ${mL}, दाईं ओर ${mR}। टूटे हुए जो छुए गए: बाईं दरार वाले ${cL}, दाईं दरार वाले ${cR}।`,
  replayLeft: "← बायाँ",
  replayRight: "दायाँ →",
  replaySeat: "वे यहाँ बैठते हैं",
  attentionAria: (leftPct) => ` मेज़ पर गर्म रोशनी दिखाती है कि वे किस ओर मुड़े थे: ${leftPct}% समय बायाँ हिस्सा।`,
  planSet: (level, delay) => `थेरेपिस्ट ने अगला राउंड चुना है: ${level}, ${delay} सेकंड बाद संकेत।`,
  measures: { sides: "बायाँ बनाम दायाँ", chipped: "छुए गए टूटे हुए", order: "खोजने का क्रम", head: "देखने के लिए मुड़े" },
  noSessions: "अभी कोई राउंड नहीं",
  trendAria: (n, l0, l1, r0, r1) => `${n} राउंड में: बाईं ओर मिले ${l0} से ${l1} हुए; दाईं ओर ${r0} से ${r1}।`,
  ofN: (a, b) => `${b} में से ${a}`,
  felt: (c) => (c === "fine" ? "ठीक लगा" : c === "tired" ? "थकान लगी" : "चक्कर आया"),
});

const ES = say({
  example: "Ejemplo",
  signOut: "Cerrar sesión aquí",
  practiceOf: (name) => `Práctica de ${name}`,
  latest: "Última ronda",
  allFound: "Lo encontró todo, a los dos lados.",
  found: (l, lt, r, rt) => `Encontró ${l} de ${lt} a la izquierda y ${r} de ${rt} a la derecha.`,
  see: "Ver la búsqueda",
  start: "Empezar una ronda",
  importLogger: "Añadir una ronda a mano",
  deleteAll: "Borrar todo",
  left: "Izquierda",
  right: "Derecha",
  notDiagnosis: "Resultado de práctica, no un diagnóstico. Compártelo con tu terapeuta.",
  copied: "Copiado ✓",
  copyThis: "Copia esto:",
  importTitle: "Añadir una ronda a mano",
  importHelp: "Para quienes prueban las gafas. Si una ronda no se pudo enviar, copia la línea que empieza por PURNA_SESSION en el Logger de Lens Studio y pégala aquí.",
  sessionLine: "Línea de la sesión",
  importBtn: "Importar",
  imported: "Importado ✓",
  alreadyHere: "Ya estaba aquí. No cambió nada.",
  notASession: "Eso no parece una sesión de Purna. Copia la línea completa que empieza por PURNA_SESSION.",
  deleteTitle: "¿Borrar todo?",
  deleteHelp: "Borra todas las rondas, notas y enlaces del médico, y desvincula las gafas o el visor. No se puede deshacer.",
  typeToConfirm: (name) => `Escribe “${name}” para confirmar`,
  cancel: "Cancelar",
  signedOut: "Sesión cerrada en este dispositivo. Usa tu enlace de invitación para volver.",
  deleted: "Todo está borrado. Para empezar de nuevo, juega una ronda y pulsa Guardar.",
  keyGone: "Este enlace familiar ya no es válido. Pide a tu familia un nuevo enlace de invitación, o juega una ronda y pulsa Guardar para empezar una página nueva.",
  replayAria: (lit, mL, mR, cL, cR) => `Mesa vista desde arriba. ${lit} encontrados, numerados en orden. Sin encontrar: ${mL} a la izquierda, ${mR} a la derecha. Rotos tocados: ${cL} con el hueco a la izquierda, ${cR} con el hueco a la derecha.`,
  replayLeft: "← Izquierda",
  replayRight: "Derecha →",
  replaySeat: "aquí se sienta",
  attentionAria: (leftPct) => ` La luz cálida sobre la mesa muestra hacia dónde se giraba: el ${leftPct}% del tiempo, la mitad izquierda.`,
  planSet: (level, delay) => `El terapeuta eligió la próxima ronda: ${level}, una pista a los ${delay} s.`,
  measures: { sides: "Izquierda frente a derecha", chipped: "Rotos tocados", order: "Orden de búsqueda", head: "Giró para mirar" },
  noSessions: "Aún no hay rondas",
  trendAria: (n, l0, l1, r0, r1) => `En ${n} ${n === 1 ? "ronda" : "rondas"}: lo encontrado a la izquierda pasó de ${l0} a ${l1}; a la derecha, de ${r0} a ${r1}.`,
  ofN: (a, b) => `${a} de ${b}`,
  felt: (c) => (c === "fine" ? "Se sintió bien" : c === "tired" ? "Se sintió cansado" : "Se sintió mareado"),
});

const FR = say({
  example: "Exemple",
  signOut: "Se déconnecter ici",
  practiceOf: (name) => `Entraînement de ${name}`,
  latest: "Dernière partie",
  allFound: "Tout a été trouvé, des deux côtés.",
  found: (l, lt, r, rt) => `${l} sur ${lt} trouvés à gauche et ${r} sur ${rt} à droite.`,
  see: "Voir la recherche",
  start: "Commencer une partie",
  importLogger: "Ajouter une partie à la main",
  deleteAll: "Tout supprimer",
  left: "Gauche",
  right: "Droite",
  notDiagnosis: "Résultat d’entraînement, pas un diagnostic. Partagez-le avec votre thérapeute.",
  copied: "Copié ✓",
  copyThis: "Copiez ceci :",
  importTitle: "Ajouter une partie à la main",
  importHelp: "Pour les personnes qui testent les lunettes. Si une partie n’a pas pu être envoyée, copiez la ligne qui commence par PURNA_SESSION dans le Logger de Lens Studio et collez-la ici.",
  sessionLine: "Ligne de séance",
  importBtn: "Importer",
  imported: "Importé ✓",
  alreadyHere: "Déjà là. Rien n’a changé.",
  notASession: "Cela ne ressemble pas à une séance Purna. Copiez toute la ligne qui commence par PURNA_SESSION.",
  deleteTitle: "Tout supprimer ?",
  deleteHelp: "Supprime toutes les parties, notes et liens du médecin, et dissocie les lunettes ou le casque. C’est irréversible.",
  typeToConfirm: (name) => `Tapez « ${name} » pour confirmer`,
  cancel: "Annuler",
  signedOut: "Déconnecté sur cet appareil. Utilisez votre lien d’invitation pour revenir.",
  deleted: "Tout est supprimé. Pour recommencer, jouez une partie et appuyez sur Enregistrer.",
  keyGone: "Ce lien familial n’est plus valable. Demandez un nouveau lien d’invitation à votre famille, ou jouez une partie et appuyez sur Enregistrer pour commencer une nouvelle page.",
  measures: { sides: "Gauche ou droite", chipped: "Objets abîmés touchés", order: "Ordre de recherche", head: "A tourné pour regarder" },
  replayAria: (lit, mL, mR, cL, cR) => `La table vue d’en haut. ${lit} trouvés, numérotés dans l’ordre. Manqués : ${mL} à gauche, ${mR} à droite. Objets abîmés touchés : ${cL} avec le manque à gauche, ${cR} avec le manque à droite.`,
  replayLeft: "← Gauche",
  replayRight: "Droite →",
  replaySeat: "la personne est assise ici",
  attentionAria: (leftPct) => ` La lumière chaude sur la table montre vers où la personne se tournait : ${leftPct}% du temps, la moitié gauche.`,
  planSet: (level, delay) => `Le thérapeute a choisi la prochaine partie : ${level}, un indice après ${delay} s.`,
  noSessions: "Aucune partie pour l’instant",
  trendAria: (n, l0, l1, r0, r1) => `Sur ${n} ${n === 1 ? "partie" : "parties"} : à gauche, de ${l0} à ${l1} ; à droite, de ${r0} à ${r1}.`,
  ofN: (a, b) => `${a} sur ${b}`,
  felt: (c) => (c === "fine" ? "Bien ressenti" : c === "tired" ? "Fatigué" : "Étourdi"),
});

const PT = say({
  example: "Exemplo",
  signOut: "Sair aqui",
  practiceOf: (name) => `Prática de ${name}`,
  latest: "Última rodada",
  allFound: "Encontrou tudo, dos dois lados.",
  found: (l, lt, r, rt) => `Encontrou ${l} de ${lt} à esquerda e ${r} de ${rt} à direita.`,
  see: "Ver a busca",
  start: "Começar uma rodada",
  importLogger: "Adicionar uma rodada à mão",
  deleteAll: "Apagar tudo",
  left: "Esquerda",
  right: "Direita",
  notDiagnosis: "Resultado de prática, não um diagnóstico. Compartilhe com seu terapeuta.",
  copied: "Copiado ✓",
  copyThis: "Copie isto:",
  importTitle: "Adicionar uma rodada à mão",
  importHelp: "Para quem está testando os óculos. Se uma rodada não pôde ser enviada, copie a linha que começa com PURNA_SESSION no Logger do Lens Studio e cole aqui.",
  sessionLine: "Linha da sessão",
  importBtn: "Importar",
  imported: "Importado ✓",
  alreadyHere: "Já estava aqui. Nada mudou.",
  notASession: "Isso não parece uma sessão do Purna. Copie a linha inteira que começa com PURNA_SESSION.",
  deleteTitle: "Apagar tudo?",
  deleteHelp: "Remove todas as rodadas, notas e links do médico, e desvincula os óculos ou o headset. Não dá para desfazer.",
  typeToConfirm: (name) => `Digite “${name}” para confirmar`,
  cancel: "Cancelar",
  signedOut: "Você saiu neste dispositivo. Use seu link de convite para voltar.",
  deleted: "Tudo foi apagado. Para recomeçar, jogue uma rodada e toque em Salvar.",
  keyGone: "Este link da família não é mais válido. Peça à família um novo link de convite, ou jogue uma rodada e toque em Salvar para começar uma página nova.",
  measures: { sides: "Esquerda e direita", chipped: "Quebrados tocados", order: "Ordem de busca", head: "Virou para olhar" },
  replayAria: (lit, mL, mR, cL, cR) => `Mesa vista de cima. ${lit} encontrados, numerados em ordem. Não encontrados: ${mL} à esquerda, ${mR} à direita. Quebrados tocados: ${cL} com a falha à esquerda, ${cR} com a falha à direita.`,
  replayLeft: "← Esquerda",
  replayRight: "Direita →",
  replaySeat: "a pessoa senta aqui",
  attentionAria: (leftPct) => ` A luz quente sobre a mesa mostra para onde a pessoa se virava: ${leftPct}% do tempo, a metade esquerda.`,
  planSet: (level, delay) => `O terapeuta escolheu a próxima rodada: ${level}, uma dica após ${delay} s.`,
  noSessions: "Ainda não há rodadas",
  trendAria: (n, l0, l1, r0, r1) => `Em ${n} ${n === 1 ? "rodada" : "rodadas"}: à esquerda, de ${l0} para ${l1}; à direita, de ${r0} para ${r1}.`,
  ofN: (a, b) => `${a} de ${b}`,
  felt: (c) => (c === "fine" ? "Sentiu-se bem" : c === "tired" ? "Sentiu cansaço" : "Sentiu tontura"),
});

export const STRINGS: Record<Lang, Dict> = { en: EN, es: ES, fr: FR, pt: PT, hi: HI };
export const useT = () => STRINGS[useLang()];

/**
 * How each language builds its sentences from the numbers (English uses the engine's own summary and
 * measures()). Kept apart from the word lists so word order and plurals are right in each language.
 */
interface Grammar {
  preset: Record<string, string>;
  rows: (s: SessionJson, right: boolean) => { label: string; value: string }[];
  extras: { bisect: string; slips: string; rests: string; felt: string; dev: (pct: number | null) => string; slipN: (n: number) => string; restN: (n: number, sec: number) => string };
}

const sideOf = (s: SessionJson) => s.settings?.side === "R";
const turnOf = (s: SessionJson, right: boolean) => Math.round(right ? s.head.maxRightDeg : s.head.maxLeftDeg);

const GRAMMAR: Record<Exclude<Lang, "en">, Grammar> = {
  es: {
    preset: { easy: "Fácil", standard: "Normal", hard: "Difícil" },
    rows: (s, right) => {
      const n = s.near, m = STRINGS.es.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `Izquierda ${n.leftHits}/${n.leftTotal}, derecha ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "Ninguno" : `Hueco a la izquierda: ${n.fpChipLeft}, hueco a la derecha: ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "Muy pocos para saberlo" : `Orden ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "cruce", "cruces")}, ${n.revisits} ${plural(n.revisits, "repetido", "repetidos")}` },
        { label: m.head, value: turnOf(s, right) > 0 ? `Hasta ${turnOf(s, right)}° a la ${right ? "derecha" : "izquierda"}` : `No giró a la ${right ? "derecha" : "izquierda"}` },
      ];
    },
    extras: {
      bisect: "Mitad de las líneas", slips: "Posibles resbalones", rests: "Pausas", felt: "Cómo se sintió",
      dev: (p) => (p === null ? "Ninguna línea marcada" : Math.round(Math.abs(p)) === 0 ? "En el centro" : `${Math.round(Math.abs(p))}% a la ${p > 0 ? "derecha" : "izquierda"}`),
      slipN: (n) => `${n} ${plural(n, "roto tocado", "rotos tocados")} justo después de uno vecino`,
      restN: (n, sec) => `${n} ${plural(n, "pausa", "pausas")}, ${sec} s`,
    },
  },
  fr: {
    preset: { easy: "Facile", standard: "Normal", hard: "Difficile" },
    rows: (s, right) => {
      const n = s.near, m = STRINGS.fr.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `Gauche ${n.leftHits}/${n.leftTotal}, droite ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "Aucun" : `Manque à gauche : ${n.fpChipLeft}, manque à droite : ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "Trop peu pour le dire" : `Ordre ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "croisement", "croisements")}, ${n.revisits} ${plural(n.revisits, "retour", "retours")}` },
        { label: m.head, value: turnOf(s, right) > 0 ? `Jusqu’à ${turnOf(s, right)}° vers la ${right ? "droite" : "gauche"}` : `N’a pas tourné vers la ${right ? "droite" : "gauche"}` },
      ];
    },
    extras: {
      bisect: "Milieu des lignes", slips: "Glissements possibles", rests: "Pauses", felt: "Ressenti",
      dev: (p) => (p === null ? "Aucune ligne marquée" : Math.round(Math.abs(p)) === 0 ? "Au centre" : `${Math.round(Math.abs(p))} % vers la ${p > 0 ? "droite" : "gauche"}`),
      slipN: (n) => `${n} ${plural(n, "objet abîmé touché", "objets abîmés touchés")} juste après un voisin`,
      restN: (n, sec) => `${n} ${plural(n, "pause", "pauses")}, ${sec} s`,
    },
  },
  pt: {
    preset: { easy: "Fácil", standard: "Normal", hard: "Difícil" },
    rows: (s, right) => {
      const n = s.near, m = STRINGS.pt.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `Esquerda ${n.leftHits}/${n.leftTotal}, direita ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "Nenhum" : `Falha à esquerda: ${n.fpChipLeft}, falha à direita: ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "Poucos para saber" : `Ordem ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "cruzamento", "cruzamentos")}, ${n.revisits} ${plural(n.revisits, "repetição", "repetições")}` },
        { label: m.head, value: turnOf(s, right) > 0 ? `Até ${turnOf(s, right)}° para a ${right ? "direita" : "esquerda"}` : `Não virou para a ${right ? "direita" : "esquerda"}` },
      ];
    },
    extras: {
      bisect: "Meio das linhas", slips: "Possíveis deslizes", rests: "Pausas", felt: "Como se sentiu",
      dev: (p) => (p === null ? "Nenhuma linha marcada" : Math.round(Math.abs(p)) === 0 ? "No centro" : `${Math.round(Math.abs(p))}% para a ${p > 0 ? "direita" : "esquerda"}`),
      slipN: (n) => `${n} ${plural(n, "quebrado tocado", "quebrados tocados")} logo depois de um vizinho`,
      restN: (n, sec) => `${n} ${plural(n, "pausa", "pausas")}, ${sec} s`,
    },
  },
  hi: {
    preset: { easy: "आसान", standard: "सामान्य", hard: "कठिन" },
    rows: (s, right) => {
      const n = s.near, m = STRINGS.hi.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `बायाँ ${n.leftHits}/${n.leftTotal}, दायाँ ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "कोई नहीं" : `बाईं दरार वाले ${n.fpChipLeft}, दाईं दरार वाले ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "–" : `क्रम ${n.bestR.toFixed(2)}, ${n.crossings} बार रास्ता कटा, ${n.revisits} बार दोबारा` },
        { label: m.head, value: turnOf(s, right) > 0 ? `${right ? "दाईं" : "बाईं"} ओर ${turnOf(s, right)}° तक` : `${right ? "दाईं" : "बाईं"} ओर नहीं मुड़े` },
      ];
    },
    extras: {
      bisect: "रेखाओं का बीच", slips: "संभावित फिसलन", rests: "विराम", felt: "कैसा लगा",
      dev: (p) => (p === null ? "कोई रेखा नहीं चुनी" : Math.round(Math.abs(p)) === 0 ? "ठीक बीच में" : `${Math.round(Math.abs(p))}% ${p > 0 ? "दाईं" : "बाईं"} ओर`),
      slipN: (n) => `${n} टूटे हुए, पास वाले के ठीक बाद`,
      restN: (n, sec) => `${n} विराम, ${sec} सेकंड`,
    },
  },
};

/** What was found, in one plain sentence. */
export function foundWords(c: { leftHits: number; leftTotal: number; rightHits: number; rightTotal: number }, l: Lang): string {
  const t = STRINGS[l];
  return c.leftHits + c.rightHits === c.leftTotal + c.rightTotal ? t.allFound : t.found(c.leftHits, c.leftTotal, c.rightHits, c.rightTotal);
}

export const presetName = (p: string, l: Lang) => (l === "en" ? p.charAt(0).toUpperCase() + p.slice(1) : GRAMMAR[l].preset[p] ?? p);

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
/** A round in a few plain lines for the family: what happened, and nothing graded. */
export function roundLines(s: SessionJson, l: Lang): { label: string; value: string }[] {
  if (l !== "en") return measuresIn(s, l);
  const n = s.near, right = sideOf(s), deg = turnOf(s, right), gap = (k: number, side: string) => (k ? [`${k} with the gap on the ${side}`] : []);
  const broken = [...gap(n.fpChipLeft, "left"), ...gap(n.fpChipRight, "right")];
  return [
    { label: "Left and right", value: `${n.leftHits} of ${n.leftTotal} on the left, ${n.rightHits} of ${n.rightTotal} on the right` },
    { label: "Broken ones touched", value: broken.length ? broken.join(", ") : "None" },
    { label: "The path", value: n.bestR === null ? "Too short to say" : n.crossings + n.revisits === 0 ? "Never crossed itself" : [n.crossings ? `Crossed itself ${times(n.crossings)}` : "", n.revisits ? `${n.crossings ? "went" : "Went"} back to ${n.revisits} already found` : ""].filter(Boolean).join(", ") },
    { label: "Turned to look", value: deg > 0 ? `As far as ${deg}° to the ${right ? "right" : "left"}` : `Didn’t turn ${right ? "right" : "left"}` },
    ...measures(s).slice(4),
  ];
}

/** The plain-language measures in the session dialog, plus line halving, slips, pauses and how it felt when present. */
export function measuresIn(s: SessionJson, l: Lang): { label: string; value: string }[] {
  if (l === "en") return [];
  const g = GRAMMAR[l];
  const out = g.rows(s, sideOf(s));
  const x = g.extras;
  if (s.bisection) out.push({ label: x.bisect, value: x.dev(s.bisection.meanDevPct) });
  const slips = s.near.possibleSlips ?? 0;
  if (slips > 0) out.push({ label: x.slips, value: x.slipN(slips) });
  if (s.rest && s.rest.pauses > 0) out.push({ label: x.rests, value: x.restN(s.rest.pauses, Math.round(s.rest.pausedS)) });
  if (s.comfort) out.push({ label: x.felt, value: STRINGS[l].felt(s.comfort) });
  return out;
}
