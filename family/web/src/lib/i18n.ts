// English, Spanish, French, Portuguese and Hindi for the family's own screens (dashboard, its dialogs, a session, join and sign-in messages).
// The therapist view stays in English. Sentences built from numbers have their own functions, so Hindi word
// and Spanish word order is right rather than translated word by word.
import { createContext, useContext } from "react";
import type { SessionJson } from "./types";

export type Lang = "en" | "es" | "fr" | "pt" | "hi";
/** The languages offered, each named in its own language. */
export const LANGS: { code: Lang; name: string }[] = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "pt", name: "Português" },
  { code: "hi", name: "हिन्दी" },
];
const KEY = "purna.lang";

export function getLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    return v === "hi" || v === "es" || v === "fr" || v === "pt" ? v : "en";
  } catch { return "en"; }
}
/** The language the visitor picked on an earlier visit, or null if they never picked one. */
export function chosenLang(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "en" || v === "hi" || v === "es" || v === "fr" || v === "pt" ? v : null;
  } catch { return null; }
}
/** The browser's first preferred language that Purna speaks; "other" for a language it doesn't, null for English. */
export function browserLang(langs: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language]): Lang | "other" | null {
  for (const raw of langs) {
    const base = raw.toLowerCase().split("-")[0];
    if (base === "en") return null;
    if (base === "es" || base === "fr" || base === "pt" || base === "hi") return base;
  }
  return langs.length ? "other" : null;
}
export function saveLang(l: Lang): void {
  try { localStorage.setItem(KEY, l); } catch { /* private mode: the choice lasts this visit */ }
  if (typeof document !== "undefined") document.documentElement.lang = l;
}

export const LangContext = createContext<Lang>("en");
export const useLang = () => useContext(LangContext);
export const locale = (l: Lang) => (l === "hi" ? "hi-IN" : l === "en" ? undefined : l);

const EN = {
  example: "Example",
  pairGlasses: "Pair glasses",
  signOut: "Sign out here",
  switchTo: "हिन्दी",
  switchToLabel: "Show this page in Hindi",
  practiceOf: (name: string) => `${name}’s practice`,
  shareDoctor: "Share with doctor",
  inviteFamily: "Invite family",
  demoAlert: "This is an example with simulated data. Pair with a code from the glasses to see a real practice.",
  noPractice: "No practice yet. Start one on the glasses, then pinch Send to family.",
  since: (weekday: string) => `No practice since ${weekday}. A few minutes today helps.`,
  latest: "Latest session",
  earlier: "Earlier sessions",
  noneYet: "Sessions show up here after the first practice.",
  overTime: "Over time",
  overTimeHelp: "Share of diyas found on each side. The solid line is the left side.",
  chartLater: "The chart appears after the first session.",
  band: (name: string) => `Shaded: ${name}’s usual change from one session to the next. A change inside it may be chance.`,
  notesTitle: "Notes from the therapist",
  notesEmpty: "When the therapist writes a note on the doctor link, it shows here.",
  manage: "Manage",
  importLogger: "Import from Logger",
  deleteAll: "Delete everything",
  openSession: "Open session from",
  wholeTable: "Whole table",
  hints: (n: number) => (n === 1 ? "1 hint" : `${n} hints`),
  left: "Left",
  right: "Right",
  replay: "Replay",
  replayLegend: "Numbers: order found. Dashed: missed.",
  notDiagnosis: "Practice result, not a diagnosis. Share it with your therapist.",
  detailsTherapist: "Details for the therapist",
  shareTitle: "Share with doctor",
  shareHelp: "Makes a read-only link to every session. It stops working after 7 days, or when you stop it here.",
  makeLink: "Make a 7-day link",
  shareOnce: "Send this to the therapist. You’ll only see it once, so copy it now.",
  copyLink: "Copy link",
  copyInvite: "Copy invite link",
  copied: "Copied ✓",
  copyThis: "Copy this:",
  activeLinks: "Active links",
  noLinks: "None yet.",
  madeUntil: (made: string, until: string) => `Made ${made}, works until ${until}`,
  stopSharing: "Stop sharing",
  stopped: "Stopped. That link no longer works.",
  inviteTitle: "Invite family",
  inviteHelp: "Send this link to a brother, sister or carer. Anyone with it can see this practice, so share it only with family.",
  importTitle: "Import from Logger",
  importHelp: "If the glasses couldn’t send, copy the line that starts with PURNA_SESSION from the Lens Studio Logger and paste it here.",
  sessionLine: "Session line",
  importBtn: "Import",
  imported: "Imported ✓",
  alreadyHere: "Already here. Nothing changed.",
  notASession: "That doesn't look like a Purna session. Copy the whole line that starts with PURNA_SESSION.",
  deleteTitle: "Delete everything?",
  deleteHelp: "Removes every session, note, doctor link and the paired glasses. This can’t be undone.",
  typeToConfirm: (name: string) => `Type “${name}” to confirm`,
  cancel: "Cancel",
  signedOut: "Signed out on this device. Use your invite link to come back.",
  deleted: "Everything is deleted. To start again, send a session from the glasses for a new code.",
  keyGone: "This family link isn't valid any more. Ask your family for a new invite link, or pair again with a code from the glasses.",
  measures: { sides: "Left vs right", chipped: "Chipped diyas", order: "Search order", head: "Head turn" },
  replayAria: (lit: number, mL: number, mR: number, cL: number, cR: number) => `Table seen from above. ${lit} diyas lit, numbered in the order found. Missed: ${mL} on the left, ${mR} on the right. Chipped diyas lit by mistake: ${cL} with the gap on the left, ${cR} with the gap on the right.`,
  replayLeft: "← Left",
  replayRight: "Right →",
  replaySeat: "they sit here",
  attentionAria: (leftPct: number) => ` Warm light on the table shows where the head pointed: ${leftPct}% of the time on the left half.`,
  planSet: (level: string, delay: number, date: string) => `The therapist set the next session on ${date}: ${level}, hint after ${delay} s. The glasses will load it.`,
  language: "Language",
  noSessions: "No sessions yet",
  trendAria: (n: number, l0: string, l1: string, r0: string, r1: string) => `Trend over ${n} session${n === 1 ? "" : "s"}: left found went from ${l0} to ${l1}; right found went from ${r0} to ${r1}.`,
  foundOf: (label: string, h: number, t: number) => `${label}: ${h} of ${t} found`,
  today: "Today",
  yesterday: "Yesterday",
  felt: (c: "fine" | "tired" | "dizzy"): string => (c === "fine" ? "Felt fine" : c === "tired" ? "Felt tired" : "Felt dizzy"),
};

type Dict = typeof EN;

const HI: Dict = {
  example: "उदाहरण",
  pairGlasses: "चश्मा जोड़ें",
  signOut: "साइन आउट",
  switchTo: "English",
  switchToLabel: "Show this page in English",
  practiceOf: (name) => `${name} का अभ्यास`,
  shareDoctor: "डॉक्टर के साथ साझा करें",
  inviteFamily: "परिवार को जोड़ें",
  demoAlert: "यह नकली (सिम्युलेटेड) डेटा वाला एक उदाहरण है। असली अभ्यास देखने के लिए चश्मे पर दिखा कोड डालें।",
  noPractice: "अभी कोई अभ्यास नहीं हुआ। चश्मे पर एक सत्र शुरू करें, फिर \"Send to family\" पर पिंच करें।",
  since: (weekday) => `${weekday} से कोई अभ्यास नहीं हुआ। आज के कुछ मिनट मदद करेंगे।`,
  latest: "सबसे नया सत्र",
  earlier: "पिछले सत्र",
  noneYet: "पहले अभ्यास के बाद सत्र यहाँ दिखेंगे।",
  overTime: "समय के साथ",
  overTimeHelp: "हर तरफ़ मिले दीयों का हिस्सा। ठोस रेखा बाईं ओर की है।",
  chartLater: "पहले सत्र के बाद चार्ट दिखेगा।",
  band: (name) => `छायांकित पट्टी: एक सत्र से अगले सत्र तक ${name} का सामान्य बदलाव। इसके भीतर का बदलाव संयोग हो सकता है।`,
  notesTitle: "थेरेपिस्ट के नोट",
  notesEmpty: "जब थेरेपिस्ट डॉक्टर लिंक पर नोट लिखेंगे, वह यहाँ दिखेगा।",
  manage: "प्रबंधन",
  importLogger: "Logger से जोड़ें",
  deleteAll: "सब कुछ मिटाएँ",
  openSession: "यह सत्र खोलें:",
  wholeTable: "पूरी मेज़",
  hints: (n) => `${n} संकेत`,
  left: "बायाँ",
  right: "दायाँ",
  replay: "फिर से चलाएँ",
  replayLegend: "अंक: मिलने का क्रम। धारीदार घेरा: छूटा हुआ।",
  notDiagnosis: "यह अभ्यास का परिणाम है, निदान नहीं। इसे अपने थेरेपिस्ट को दिखाएँ।",
  detailsTherapist: "थेरेपिस्ट के लिए विवरण",
  shareTitle: "डॉक्टर के साथ साझा करें",
  shareHelp: "हर सत्र का एक केवल-देखने वाला लिंक बनाता है। यह 7 दिन बाद, या यहाँ रोकने पर, काम करना बंद कर देता है।",
  makeLink: "7 दिन का लिंक बनाएँ",
  shareOnce: "यह लिंक थेरेपिस्ट को भेजें। यह सिर्फ़ एक बार दिखेगा, इसलिए अभी कॉपी कर लें।",
  copyLink: "लिंक कॉपी करें",
  copyInvite: "आमंत्रण लिंक कॉपी करें",
  copied: "कॉपी हो गया ✓",
  copyThis: "इसे कॉपी करें:",
  activeLinks: "चालू लिंक",
  noLinks: "अभी कोई नहीं।",
  madeUntil: (made, until) => `${made} को बना, ${until} तक चलेगा`,
  stopSharing: "साझा करना बंद करें",
  stopped: "बंद कर दिया। वह लिंक अब काम नहीं करेगा।",
  inviteTitle: "परिवार को जोड़ें",
  inviteHelp: "यह लिंक भाई, बहन या देखभाल करने वाले को भेजें। जिसके पास यह लिंक है वह यह अभ्यास देख सकता है, इसलिए इसे सिर्फ़ परिवार के साथ साझा करें।",
  importTitle: "Logger से जोड़ें",
  importHelp: "अगर चश्मा सत्र नहीं भेज पाया, तो Lens Studio Logger में PURNA_SESSION से शुरू होने वाली पंक्ति कॉपी करके यहाँ चिपकाएँ।",
  sessionLine: "सत्र की पंक्ति",
  importBtn: "जोड़ें",
  imported: "जुड़ गया ✓",
  alreadyHere: "यह पहले से यहाँ है। कुछ नहीं बदला।",
  notASession: "यह Purna सत्र नहीं लगता। PURNA_SESSION से शुरू होने वाली पूरी पंक्ति कॉपी करें।",
  deleteTitle: "सब कुछ मिटाएँ?",
  deleteHelp: "हर सत्र, नोट, डॉक्टर लिंक और जुड़ा हुआ चश्मा हट जाएगा। इसे वापस नहीं लाया जा सकता।",
  typeToConfirm: (name) => `पुष्टि के लिए “${name}” लिखें`,
  cancel: "रद्द करें",
  signedOut: "इस डिवाइस से साइन आउट हो गए। वापस आने के लिए अपना आमंत्रण लिंक खोलें।",
  deleted: "सब कुछ मिट गया। फिर से शुरू करने के लिए चश्मे से एक सत्र भेजें, नया कोड मिलेगा।",
  keyGone: "यह पारिवारिक लिंक अब मान्य नहीं है। परिवार से नया आमंत्रण लिंक माँगें, या चश्मे के कोड से फिर से जोड़ें।",
  replayAria: (lit: number, mL: number, mR: number, cL: number, cR: number) => `ऊपर से दिखती मेज़। ${lit} दीये जले, मिलने के क्रम में अंकित। छूटे: बाईं ओर ${mL}, दाईं ओर ${mR}। ग़लती से जले टूटे दीये: बाईं दरार वाले ${cL}, दाईं दरार वाले ${cR}।`,
  replayLeft: "← बायाँ",
  replayRight: "दायाँ →",
  replaySeat: "आप यहाँ बैठते हैं",
  attentionAria: (leftPct: number) => ` मेज़ पर गर्म रोशनी दिखाती है कि सिर किधर था: ${leftPct}% समय बाएँ आधे हिस्से पर।`,
  planSet: (level: string, delay: number, date: string) => `थेरेपिस्ट ने ${date} को अगला सत्र तय किया: ${level}, ${delay} सेकंड बाद संकेत। चश्मा इसे अपने आप चुन लेगा।`,
  measures: { sides: "बायाँ बनाम दायाँ", chipped: "टूटे दीये", order: "खोजने का क्रम", head: "सिर का घुमाव" },
  language: "भाषा",
  noSessions: "अभी कोई सत्र नहीं",
  trendAria: (n, l0, l1, r0, r1) => `${n} सत्रों का रुझान: बाईं ओर मिले दीये ${l0} से ${l1} हुए; दाईं ओर ${r0} से ${r1}।`,
  foundOf: (label, h, t) => `${label}: ${t} में से ${h} मिले`,
  today: "आज",
  yesterday: "कल",
  felt: (c) => (c === "fine" ? "ठीक लगा" : c === "tired" ? "थकान लगी" : "चक्कर आया"),
};

const ES: Dict = {
  example: "Ejemplo",
  pairGlasses: "Vincular gafas",
  signOut: "Cerrar sesión aquí",
  switchTo: "Español",
  switchToLabel: "Mostrar esta página en español",
  practiceOf: (name) => `Práctica de ${name}`,
  shareDoctor: "Compartir con el médico",
  inviteFamily: "Invitar a la familia",
  demoAlert: "Este es un ejemplo con datos simulados. Vincula las gafas con un código para ver una práctica real.",
  noPractice: "Aún no hay prácticas. Empieza una en las gafas y luego pellizca Send to family.",
  since: (weekday) => `Sin práctica desde el ${weekday}. Unos minutos hoy ayudan.`,
  latest: "Última sesión",
  earlier: "Sesiones anteriores",
  noneYet: "Las sesiones aparecen aquí después de la primera práctica.",
  overTime: "Con el tiempo",
  overTimeHelp: "Parte de lo encontrado en cada lado. La línea continua es el lado izquierdo.",
  chartLater: "El gráfico aparece después de la primera sesión.",
  band: (name) => `Sombreado: el cambio habitual de ${name} de una sesión a la siguiente. Un cambio dentro de esa franja puede ser casualidad.`,
  notesTitle: "Notas del terapeuta",
  notesEmpty: "Cuando el terapeuta escriba una nota en el enlace del médico, aparecerá aquí.",
  manage: "Gestionar",
  importLogger: "Importar desde Logger",
  deleteAll: "Borrar todo",
  openSession: "Abrir la sesión del",
  wholeTable: "Mesa completa",
  hints: (n) => (n === 1 ? "1 pista" : `${n} pistas`),
  left: "Izquierda",
  right: "Derecha",
  replay: "Repetir",
  replayLegend: "Números: orden en que se encontraron. Discontinuo: no encontrados.",
  notDiagnosis: "Resultado de práctica, no un diagnóstico. Compártelo con tu terapeuta.",
  detailsTherapist: "Detalles para el terapeuta",
  shareTitle: "Compartir con el médico",
  shareHelp: "Crea un enlace de solo lectura a todas las sesiones. Deja de funcionar a los 7 días, o cuando lo detengas aquí.",
  makeLink: "Crear un enlace de 7 días",
  shareOnce: "Envía esto al terapeuta. Solo lo verás una vez, así que cópialo ahora.",
  copyLink: "Copiar enlace",
  copyInvite: "Copiar enlace de invitación",
  copied: "Copiado ✓",
  copyThis: "Copia esto:",
  activeLinks: "Enlaces activos",
  noLinks: "Ninguno todavía.",
  madeUntil: (made, until) => `Creado el ${made}, funciona hasta el ${until}`,
  stopSharing: "Dejar de compartir",
  stopped: "Detenido. Ese enlace ya no funciona.",
  inviteTitle: "Invitar a la familia",
  inviteHelp: "Envía este enlace a un hermano, una hermana o un cuidador. Cualquiera que lo tenga puede ver esta práctica, así que compártelo solo con la familia.",
  importTitle: "Importar desde Logger",
  importHelp: "Si las gafas no pudieron enviar, copia la línea que empieza por PURNA_SESSION en el Logger de Lens Studio y pégala aquí.",
  sessionLine: "Línea de la sesión",
  importBtn: "Importar",
  imported: "Importado ✓",
  alreadyHere: "Ya estaba aquí. No cambió nada.",
  notASession: "Eso no parece una sesión de Purna. Copia la línea completa que empieza por PURNA_SESSION.",
  deleteTitle: "¿Borrar todo?",
  deleteHelp: "Elimina todas las sesiones, notas, enlaces del médico y las gafas vinculadas. No se puede deshacer.",
  typeToConfirm: (name) => `Escribe “${name}” para confirmar`,
  cancel: "Cancelar",
  signedOut: "Sesión cerrada en este dispositivo. Usa tu enlace de invitación para volver.",
  deleted: "Todo está borrado. Para empezar de nuevo, envía una sesión desde las gafas y obtendrás un código nuevo.",
  keyGone: "Este enlace familiar ya no es válido. Pide a tu familia un enlace de invitación nuevo, o vuelve a vincular con un código de las gafas.",
  replayAria: (lit, mL, mR, cL, cR) => `Mesa vista desde arriba. ${lit} encontrados, numerados en el orden en que se encontraron. No encontrados: ${mL} a la izquierda, ${mR} a la derecha. Defectuosos tocados por error: ${cL} con el hueco a la izquierda, ${cR} con el hueco a la derecha.`,
  replayLeft: "← Izquierda",
  replayRight: "Derecha →",
  replaySeat: "aquí se sienta",
  attentionAria: (leftPct) => ` La luz cálida sobre la mesa muestra hacia dónde apuntaba la cabeza: el ${leftPct}% del tiempo en la mitad izquierda.`,
  planSet: (level, delay, date) => `El terapeuta fijó la próxima sesión el ${date}: ${level}, pista a los ${delay} s. Las gafas la cargarán.`,
  measures: { sides: "Izquierda frente a derecha", chipped: "Defectuosos", order: "Orden de búsqueda", head: "Giro de la cabeza" },
  language: "Idioma",
  noSessions: "Aún no hay sesiones",
  trendAria: (n, l0, l1, r0, r1) => `Tendencia en ${n} ${n === 1 ? "sesión" : "sesiones"}: lo encontrado a la izquierda pasó de ${l0} a ${l1}; a la derecha, de ${r0} a ${r1}.`,
  foundOf: (label, h, t) => `${label}: ${h} de ${t} encontrados`,
  today: "Hoy",
  yesterday: "Ayer",
  felt: (c) => (c === "fine" ? "Se sintió bien" : c === "tired" ? "Se sintió cansado" : "Se sintió mareado"),
};

const FR: Dict = {
  example: "Exemple",
  pairGlasses: "Associer les lunettes",
  signOut: "Se déconnecter ici",
  switchTo: "Français",
  switchToLabel: "Afficher cette page en français",
  practiceOf: (name) => `Entraînement de ${name}`,
  shareDoctor: "Partager avec le médecin",
  inviteFamily: "Inviter la famille",
  demoAlert: "Ceci est un exemple avec des données simulées. Associez les lunettes avec un code pour voir un vrai entraînement.",
  noPractice: "Pas encore d’entraînement. Commencez-en un sur les lunettes, puis pincez Send to family.",
  since: (weekday) => `Pas d’entraînement depuis ${weekday}. Quelques minutes aujourd’hui, ça aide.`,
  latest: "Dernière séance",
  earlier: "Séances précédentes",
  noneYet: "Les séances apparaissent ici après le premier entraînement.",
  overTime: "Au fil du temps",
  overTimeHelp: "Part des objets trouvés de chaque côté. La ligne pleine est le côté gauche.",
  chartLater: "Le graphique apparaît après la première séance.",
  band: (name) => `Zone ombrée : la variation habituelle de ${name} d’une séance à l’autre. Un changement dans cette zone peut être dû au hasard.`,
  notesTitle: "Notes du thérapeute",
  notesEmpty: "Quand le thérapeute écrit une note sur le lien médecin, elle apparaît ici.",
  manage: "Gérer",
  importLogger: "Importer depuis le Logger",
  deleteAll: "Tout supprimer",
  openSession: "Ouvrir la séance du",
  wholeTable: "Table complète",
  hints: (n) => (n === 1 ? "1 indice" : `${n} indices`),
  left: "Gauche",
  right: "Droite",
  replay: "Rejouer",
  replayLegend: "Chiffres : ordre trouvé. Pointillés : manqués.",
  notDiagnosis: "Résultat d’entraînement, pas un diagnostic. Partagez-le avec votre thérapeute.",
  detailsTherapist: "Détails pour le thérapeute",
  shareTitle: "Partager avec le médecin",
  shareHelp: "Crée un lien en lecture seule vers toutes les séances. Il cesse de fonctionner après 7 jours, ou quand vous l’arrêtez ici.",
  makeLink: "Créer un lien de 7 jours",
  shareOnce: "Envoyez-le au thérapeute. Vous ne le verrez qu’une fois : copiez-le maintenant.",
  copyLink: "Copier le lien",
  copyInvite: "Copier le lien d’invitation",
  copied: "Copié ✓",
  copyThis: "Copiez ceci :",
  activeLinks: "Liens actifs",
  noLinks: "Aucun pour l’instant.",
  madeUntil: (made, until) => `Créé le ${made}, valable jusqu’au ${until}`,
  stopSharing: "Arrêter le partage",
  stopped: "Arrêté. Ce lien ne fonctionne plus.",
  inviteTitle: "Inviter la famille",
  inviteHelp: "Envoyez ce lien à un frère, une sœur ou un aidant. Toute personne qui l’a peut voir cet entraînement : ne le partagez qu’en famille.",
  importTitle: "Importer depuis le Logger",
  importHelp: "Si les lunettes n’ont pas pu envoyer, copiez la ligne qui commence par PURNA_SESSION dans le Logger de Lens Studio et collez-la ici.",
  sessionLine: "Ligne de séance",
  importBtn: "Importer",
  imported: "Importé ✓",
  alreadyHere: "Déjà là. Rien n’a changé.",
  notASession: "Cela ne ressemble pas à une séance Purna. Copiez toute la ligne qui commence par PURNA_SESSION.",
  deleteTitle: "Tout supprimer ?",
  deleteHelp: "Supprime toutes les séances, notes, liens médecin et les lunettes associées. C’est définitif.",
  typeToConfirm: (name) => `Tapez « ${name} » pour confirmer`,
  cancel: "Annuler",
  signedOut: "Déconnecté sur cet appareil. Utilisez votre lien d’invitation pour revenir.",
  deleted: "Tout est supprimé. Pour recommencer, envoyez une séance depuis les lunettes pour obtenir un nouveau code.",
  keyGone: "Ce lien familial n’est plus valable. Demandez un nouveau lien d’invitation à votre famille, ou associez à nouveau avec un code des lunettes.",
  measures: { sides: "Gauche ou droite", chipped: "Objets ébréchés", order: "Ordre de recherche", head: "Rotation de la tête" },
  replayAria: (lit, mL, mR, cL, cR) => `Table vue d’en haut. ${lit} trouvés, numérotés dans l’ordre. Manqués : ${mL} à gauche, ${mR} à droite. Objets ébréchés touchés par erreur : ${cL} avec le manque à gauche, ${cR} avec le manque à droite.`,
  replayLeft: "← Gauche",
  replayRight: "Droite →",
  replaySeat: "place de la personne",
  attentionAria: (leftPct) => ` La lumière chaude sur la table montre où pointait la tête : ${leftPct} % du temps sur la moitié gauche.`,
  planSet: (level, delay, date) => `Le thérapeute a fixé la prochaine séance le ${date} : ${level}, indice après ${delay} s. Les lunettes la chargeront.`,
  language: "Langue",
  noSessions: "Pas encore de séance",
  trendAria: (n, l0, l1, r0, r1) => `Évolution sur ${n} séance${n === 1 ? "" : "s"} : à gauche, de ${l0} à ${l1} ; à droite, de ${r0} à ${r1}.`,
  foundOf: (label, h, t) => `${label} : ${h} sur ${t} trouvés`,
  today: "Aujourd’hui",
  yesterday: "Hier",
  felt: (c) => (c === "fine" ? "Bien ressenti" : c === "tired" ? "Fatigué" : "Étourdi"),
};

const PT: Dict = {
  example: "Exemplo",
  pairGlasses: "Parear os óculos",
  signOut: "Sair aqui",
  switchTo: "Português",
  switchToLabel: "Mostrar esta página em português",
  practiceOf: (name) => `Prática de ${name}`,
  shareDoctor: "Compartilhar com o médico",
  inviteFamily: "Convidar a família",
  demoAlert: "Este é um exemplo com dados simulados. Pareie os óculos com um código para ver uma prática real.",
  noPractice: "Ainda não há prática. Comece uma nos óculos e depois faça a pinça em Send to family.",
  since: (weekday) => `Sem prática desde ${weekday}. Alguns minutos hoje ajudam.`,
  latest: "Última sessão",
  earlier: "Sessões anteriores",
  noneYet: "As sessões aparecem aqui depois da primeira prática.",
  overTime: "Ao longo do tempo",
  overTimeHelp: "Parte encontrada de cada lado. A linha contínua é o lado esquerdo.",
  chartLater: "O gráfico aparece depois da primeira sessão.",
  band: (name) => `Sombreado: a variação habitual de ${name} de uma sessão para a outra. Uma mudança dentro dessa faixa pode ser acaso.`,
  notesTitle: "Notas do terapeuta",
  notesEmpty: "Quando o terapeuta escrever uma nota no link do médico, ela aparece aqui.",
  manage: "Gerenciar",
  importLogger: "Importar do Logger",
  deleteAll: "Apagar tudo",
  openSession: "Abrir a sessão de",
  wholeTable: "Mesa completa",
  hints: (n) => (n === 1 ? "1 dica" : `${n} dicas`),
  left: "Esquerda",
  right: "Direita",
  replay: "Repetir",
  replayLegend: "Números: ordem encontrada. Tracejado: não encontrados.",
  notDiagnosis: "Resultado de prática, não um diagnóstico. Compartilhe com seu terapeuta.",
  detailsTherapist: "Detalhes para o terapeuta",
  shareTitle: "Compartilhar com o médico",
  shareHelp: "Cria um link somente leitura para todas as sessões. Ele para de funcionar após 7 dias, ou quando você o interromper aqui.",
  makeLink: "Criar um link de 7 dias",
  shareOnce: "Envie isto ao terapeuta. Você só verá uma vez, então copie agora.",
  copyLink: "Copiar link",
  copyInvite: "Copiar link de convite",
  copied: "Copiado ✓",
  copyThis: "Copie isto:",
  activeLinks: "Links ativos",
  noLinks: "Nenhum ainda.",
  madeUntil: (made, until) => `Criado em ${made}, funciona até ${until}`,
  stopSharing: "Parar de compartilhar",
  stopped: "Interrompido. Esse link não funciona mais.",
  inviteTitle: "Convidar a família",
  inviteHelp: "Envie este link para um irmão, uma irmã ou um cuidador. Quem tiver o link pode ver esta prática, então compartilhe só com a família.",
  importTitle: "Importar do Logger",
  importHelp: "Se os óculos não conseguiram enviar, copie a linha que começa com PURNA_SESSION no Logger do Lens Studio e cole aqui.",
  sessionLine: "Linha da sessão",
  importBtn: "Importar",
  imported: "Importado ✓",
  alreadyHere: "Já estava aqui. Nada mudou.",
  notASession: "Isso não parece uma sessão do Purna. Copie a linha inteira que começa com PURNA_SESSION.",
  deleteTitle: "Apagar tudo?",
  deleteHelp: "Remove todas as sessões, notas, links do médico e os óculos pareados. Não dá para desfazer.",
  typeToConfirm: (name) => `Digite “${name}” para confirmar`,
  cancel: "Cancelar",
  signedOut: "Você saiu neste dispositivo. Use seu link de convite para voltar.",
  deleted: "Tudo foi apagado. Para recomeçar, envie uma sessão dos óculos e receba um código novo.",
  keyGone: "Este link da família não é mais válido. Peça à família um novo link de convite, ou pareie de novo com um código dos óculos.",
  measures: { sides: "Esquerda e direita", chipped: "Objetos lascados", order: "Ordem de busca", head: "Giro da cabeça" },
  replayAria: (lit, mL, mR, cL, cR) => `Mesa vista de cima. ${lit} encontrados, numerados na ordem em que foram achados. Não encontrados: ${mL} à esquerda, ${mR} à direita. Lascados tocados por engano: ${cL} com a falha à esquerda, ${cR} com a falha à direita.`,
  replayLeft: "← Esquerda",
  replayRight: "Direita →",
  replaySeat: "lugar da pessoa",
  attentionAria: (leftPct) => ` A luz quente na mesa mostra para onde a cabeça apontava: ${leftPct}% do tempo na metade esquerda.`,
  planSet: (level, delay, date) => `O terapeuta definiu a próxima sessão em ${date}: ${level}, dica após ${delay} s. Os óculos vão carregá-la.`,
  language: "Idioma",
  noSessions: "Ainda não há sessões",
  trendAria: (n, l0, l1, r0, r1) => `Tendência em ${n} ${n === 1 ? "sessão" : "sessões"}: à esquerda, de ${l0} para ${l1}; à direita, de ${r0} para ${r1}.`,
  foundOf: (label, h, t) => `${label}: ${h} de ${t} encontrados`,
  today: "Hoje",
  yesterday: "Ontem",
  felt: (c) => (c === "fine" ? "Sentiu-se bem" : c === "tired" ? "Sentiu cansaço" : "Sentiu tontura"),
};

export const STRINGS: Record<Lang, Dict> = { en: EN, es: ES, fr: FR, pt: PT, hi: HI };
export const useT = () => STRINGS[useLang()];

export interface SummaryNumbers { summary: string; leftHits: number; leftTotal: number; rightHits: number; rightTotal: number; hints: number; maxLeftDeg: number; maxRightDeg?: number; side?: "L" | "R" }

/** The one-line summary. English is Core's sentence (Report.summarySentence); Hindi is built from the same numbers. */
/**
 * How each language builds its sentences from the numbers (English uses the engine's own summary and
 * measures()). Kept apart from the word lists so word order and plurals are right in each language.
 */
interface Grammar {
  preset: Record<string, string>;
  summary: (c: SummaryNumbers, right: boolean, turn: number) => string;
  rows: (s: SessionJson, right: boolean) => { label: string; value: string }[];
  extras: { bisect: string; slips: string; rests: string; felt: string; dev: (pct: number | null) => string; slipN: (n: number) => string; restN: (n: number, sec: number) => string };
}

const sideOf = (s: SessionJson) => s.settings?.side === "R";
const turnOf = (s: SessionJson, right: boolean) => Math.round(right ? s.head.maxRightDeg : s.head.maxLeftDeg);
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const GRAMMAR: Record<Exclude<Lang, "en">, Grammar> = {
  es: {
    preset: { easy: "Fácil", standard: "Normal", hard: "Difícil" },
    summary: (c, right, turn) => `Encontró ${c.leftHits} de ${c.leftTotal} a la izquierda y ${c.rightHits} de ${c.rightTotal} a la derecha. ${c.hints === 0 ? "Sin pistas." : c.hints === 1 ? "1 pista." : `${c.hints} pistas.`} ${turn > 0 ? `Giró hasta ${turn}° a la ${right ? "derecha" : "izquierda"}.` : `No giró a la ${right ? "derecha" : "izquierda"}.`}`,
    rows: (s, right) => {
      const n = s.near, m = STRINGS.es.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `Izquierda ${n.leftHits}/${n.leftTotal}, derecha ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "Ninguno tocado por error" : `Hueco a la izquierda: ${n.fpChipLeft}, hueco a la derecha: ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "Muy pocos para saberlo" : `Orden ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "cruce", "cruces")}, ${n.revisits} ${plural(n.revisits, "repetido", "repetidos")}` },
        { label: m.head, value: turnOf(s, right) > 0 ? `Hasta ${turnOf(s, right)}° a la ${right ? "derecha" : "izquierda"}` : `No giró a la ${right ? "derecha" : "izquierda"}` },
      ];
    },
    extras: {
      bisect: "Mitad de las líneas", slips: "Posibles resbalones", rests: "Pausas", felt: "Cómo se sintió",
      dev: (p) => (p === null ? "Ninguna línea marcada" : Math.round(Math.abs(p)) === 0 ? "En el centro" : `${Math.round(Math.abs(p))}% a la ${p > 0 ? "derecha" : "izquierda"}`),
      slipN: (n) => `${n} ${plural(n, "defectuoso tocado", "defectuosos tocados")} justo después de uno vecino`,
      restN: (n, sec) => `${n} ${plural(n, "pausa", "pausas")}, ${sec} s`,
    },
  },
  fr: {
    preset: { easy: "Facile", standard: "Normal", hard: "Difficile" },
    summary: (c, right, turn) => `${c.leftHits} sur ${c.leftTotal} trouvés à gauche et ${c.rightHits} sur ${c.rightTotal} à droite. ${c.hints === 0 ? "Aucun indice." : c.hints === 1 ? "1 indice." : `${c.hints} indices.`} ${turn > 0 ? `Tête tournée jusqu’à ${turn}° vers la ${right ? "droite" : "gauche"}.` : `Tête non tournée vers la ${right ? "droite" : "gauche"}.`}`,
    rows: (s, right) => {
      const n = s.near, m = STRINGS.fr.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `Gauche ${n.leftHits}/${n.leftTotal}, droite ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "Aucun touché par erreur" : `Manque à gauche : ${n.fpChipLeft}, manque à droite : ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "Trop peu pour le dire" : `Ordre ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "croisement", "croisements")}, ${n.revisits} ${plural(n.revisits, "retour", "retours")}` },
        { label: m.head, value: turnOf(s, right) > 0 ? `Jusqu’à ${turnOf(s, right)}° vers la ${right ? "droite" : "gauche"}` : `Pas tournée vers la ${right ? "droite" : "gauche"}` },
      ];
    },
    extras: {
      bisect: "Milieu des lignes", slips: "Glissements possibles", rests: "Pauses", felt: "Ressenti",
      dev: (p) => (p === null ? "Aucune ligne marquée" : Math.round(Math.abs(p)) === 0 ? "Au centre" : `${Math.round(Math.abs(p))} % vers la ${p > 0 ? "droite" : "gauche"}`),
      slipN: (n) => `${n} ${plural(n, "objet ébréché touché", "objets ébréchés touchés")} juste après un voisin`,
      restN: (n, sec) => `${n} ${plural(n, "pause", "pauses")}, ${sec} s`,
    },
  },
  pt: {
    preset: { easy: "Fácil", standard: "Normal", hard: "Difícil" },
    summary: (c, right, turn) => `Encontrou ${c.leftHits} de ${c.leftTotal} à esquerda e ${c.rightHits} de ${c.rightTotal} à direita. ${c.hints === 0 ? "Sem dicas." : c.hints === 1 ? "1 dica." : `${c.hints} dicas.`} ${turn > 0 ? `Girou até ${turn}° para a ${right ? "direita" : "esquerda"}.` : `Não girou para a ${right ? "direita" : "esquerda"}.`}`,
    rows: (s, right) => {
      const n = s.near, m = STRINGS.pt.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `Esquerda ${n.leftHits}/${n.leftTotal}, direita ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "Nenhum tocado por engano" : `Falha à esquerda: ${n.fpChipLeft}, falha à direita: ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "Poucos para saber" : `Ordem ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "cruzamento", "cruzamentos")}, ${n.revisits} ${plural(n.revisits, "repetição", "repetições")}` },
        { label: m.head, value: turnOf(s, right) > 0 ? `Até ${turnOf(s, right)}° para a ${right ? "direita" : "esquerda"}` : `Não girou para a ${right ? "direita" : "esquerda"}` },
      ];
    },
    extras: {
      bisect: "Meio das linhas", slips: "Possíveis deslizes", rests: "Pausas", felt: "Como se sentiu",
      dev: (p) => (p === null ? "Nenhuma linha marcada" : Math.round(Math.abs(p)) === 0 ? "No centro" : `${Math.round(Math.abs(p))}% para a ${p > 0 ? "direita" : "esquerda"}`),
      slipN: (n) => `${n} ${plural(n, "lascado tocado", "lascados tocados")} logo depois de um vizinho`,
      restN: (n, sec) => `${n} ${plural(n, "pausa", "pausas")}, ${sec} s`,
    },
  },
  hi: {
    preset: { easy: "आसान", standard: "सामान्य", hard: "कठिन" },
    summary: (c, right, turn) => `बाईं ओर ${c.leftTotal} में से ${c.leftHits} और दाईं ओर ${c.rightTotal} में से ${c.rightHits} मिले। ${c.hints === 0 ? "कोई संकेत नहीं।" : `${c.hints} संकेत।`} ${turn > 0 ? `${right ? "दाईं" : "बाईं"} ओर ${turn}° तक मुड़े।` : `${right ? "दाईं" : "बाईं"} ओर नहीं मुड़े।`}`,
    rows: (s, right) => {
      const n = s.near, m = STRINGS.hi.measures, chips = n.fpChipLeft + n.fpChipRight;
      return [
        { label: m.sides, value: `बायाँ ${n.leftHits}/${n.leftTotal}, दायाँ ${n.rightHits}/${n.rightTotal}` },
        { label: m.chipped, value: chips === 0 ? "कोई ग़लती से नहीं जला" : `ग़लती से जले: बाईं दरार ${n.fpChipLeft}, दाईं दरार ${n.fpChipRight}` },
        { label: m.order, value: n.bestR === null ? "–" : `क्रम ${n.bestR.toFixed(2)}, ${n.crossings} बार रास्ता कटा, ${n.revisits} बार दोबारा` },
        { label: m.head, value: turnOf(s, right) > 0 ? `${right ? "दाईं" : "बाईं"} ओर ${turnOf(s, right)}° तक` : `${right ? "दाईं" : "बाईं"} ओर नहीं मुड़े` },
      ];
    },
    extras: {
      bisect: "रेखाओं का बीच", slips: "संभावित फिसलन", rests: "विराम", felt: "कैसा लगा",
      dev: (p) => (p === null ? "कोई रेखा नहीं चुनी" : Math.round(Math.abs(p)) === 0 ? "ठीक बीच में" : `${Math.round(Math.abs(p))}% ${p > 0 ? "दाईं" : "बाईं"} ओर`),
      slipN: (n) => `${n} टूटे दीये, पास वाले के ठीक बाद`,
      restN: (n, sec) => `${n} विराम, ${sec} सेकंड`,
    },
  },
};

export function summaryOf(c: SummaryNumbers, l: Lang): string {
  if (l === "en") return c.summary;
  const right = c.side === "R";
  return GRAMMAR[l].summary(c, right, Math.round(right ? c.maxRightDeg ?? 0 : c.maxLeftDeg));
}

export const numbersOf = (s: SessionJson): SummaryNumbers => ({
  summary: s.summary, leftHits: s.near.leftHits, leftTotal: s.near.leftTotal, rightHits: s.near.rightHits, rightTotal: s.near.rightTotal,
  hints: s.cues.hint1 + s.cues.hint2, maxLeftDeg: s.head.maxLeftDeg, maxRightDeg: s.head.maxRightDeg, side: s.settings?.side === "R" ? "R" : "L",
});

export const presetName = (p: string, l: Lang) => (l === "en" ? p.charAt(0).toUpperCase() + p.slice(1) : GRAMMAR[l].preset[p] ?? p);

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
