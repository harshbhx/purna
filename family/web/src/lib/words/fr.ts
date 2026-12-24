// French: the family's page, the lines made from a round's numbers, and a round itself. "Round" is « séance », "the side they
// miss" is « le côté oublié », as on the public pages. The sentences are built so they never have to guess « il » or « elle ».
import type { Grammar } from "../i18n";
import type { AlongText } from "../along-text";
import type { PlayText } from "../play-text";
import type { XrTestText } from "../xr-test-text";
import type { XrText } from "../xr-text";
import type { Dict } from "./en";
import { repeats, side, turnOf } from "./say";

/** « trois », for a number of days, rounds or questions. */
const WORDS = ["aucun", "un", "deux", "trois", "quatre", "cinq", "six", "sept"];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** In French, nought and one are both singular. */
const count = (n: number, one: string, more: string) => (n < 2 ? one : more);
const times = (n: number) => (n === 1 ? "une fois" : n === 2 ? "deux fois" : `${n} fois`);
/** Broken ones, pressed again. */
const touchedAgain = (broken: number, n: number) => `${count(broken, "touché", "touchés")} de nouveau ${times(n)}`;
/** « de Papa », « d’Ana ». */
const de = (name: string) => (/^(?:[aeiouàâäéèêëîïôöùûüœæ]|h[eéèêiîoôuy]|yv)/i.test(name) ? `d’${name}` : `de ${name}`);

/** So many days a week. */
const often = (days: number) => (days === 7 ? "tous les jours" : days === 1 ? "un jour par semaine" : `${days} jours par semaine`);

export const family: Dict = {
  // Found and missed, wherever a round is shown
  left: "Gauche", right: "Droite",
  ofN: (a, b) => `${a} sur ${b}`,
  allFound: "Tout a été trouvé, des deux côtés.",
  found: (l, lt, r, rt) => `${l} sur ${lt} ${count(l, "trouvé", "trouvés")} à gauche et ${r} sur ${rt} à droite.`,
  felt: (c) => (c === "fine" ? "Tout allait bien" : c === "tired" ? "De la fatigue" : "Des vertiges"),
  measures: { sides: "Gauche et droite", chipped: "Objets cassés touchés", order: "Ordre de la recherche", head: "Tête tournée" },
  notDiagnosis: "Un résultat d’entraînement, pas un diagnostic. Partagez-le avec votre thérapeute.",
  replayAria: (lit, mL, mR, cL, cR) => `La table vue d’en haut. Trouvés : ${lit}, numérotés dans l’ordre. Manqués : ${mL} à gauche, ${mR} à droite. Objets cassés touchés, selon le côté cassé : ${cL} à gauche, ${cR} à droite.`,
  replayLeft: "← Gauche", replayRight: "Droite →", replaySeat: "sa place",
  attentionAria: (leftPct) => ` La lumière chaude sur la table montre vers où la personne se tournait : ${leftPct} % du temps, vers la moitié gauche.`,
  noSessions: "Pas encore de séance",
  trendAria: (n, l0, l1, r0, r1) => `Sur ${n} ${count(n, "séance", "séances")}, trouvé à gauche : de ${l0} à ${l1} ; trouvé à droite : de ${r0} à ${r1}.`,

  // The family's page: its frame
  yourPage: "Votre page",
  tabs: { today: "Aujourd’hui", rounds: "Séances", therapist: "Thérapeute", family: "Famille" },
  start: "Commencer une séance",
  practiceOf: (name) => `L’entraînement ${de(name)}`,
  example: "Exemple", exampleName: "Papa",
  exampleB: "Papa est inventé, et ses séances aussi. Pour commencer votre propre page, faites une séance et enregistrez-la.",
  exampleLeave: "J’ai un code",
  away: { h: "Impossible de joindre Purna pour l’instant", b: "Rien n’est perdu, votre page est bien gardée. Vérifiez votre connexion, puis réessayez.", again: "Réessayer" },
  signedOut: "Vous avez quitté cette page sur cet appareil. Pour revenir, utilisez votre lien d’invitation. Si l’appareil n’est pas à vous, effacez aussi l’historique du navigateur : votre lien peut encore s’y trouver.",
  deleted: "Tout est effacé. Pour recommencer, faites une séance et enregistrez-la.",
  keyGone: "Ce lien vers la page de la famille n’est plus valable. Demandez une nouvelle invitation à votre famille, ou faites une séance et enregistrez-la pour commencer une nouvelle page.",
  copyThis: "Copiez ceci :", copied: "Copié",
  close: "Fermer",
  invite: {
    h: (name) => `Cet appareil a déjà la page ${de(name)}`, hSome: "Cet appareil a déjà une page", hGone: "La page de cet appareil ne s’ouvre plus",
    b: (name) => `Le lien que vous avez ouvert mène à la page ${de(name)}.`, bSame: (name) => `Le lien que vous avez ouvert mène à une autre page, qui s’appelle aussi « ${name} ».`,
    stay: (name) => `Garder la page ${de(name)}`, stayHere: "Garder la page qui est ici", notNow: "Pas maintenant", open: (name) => `Ouvrir la page ${de(name)}`, other: "Ouvrir l’autre page",
    forgets: "Si vous ouvrez l’autre page, cet appareil oublie celle qu’il a. Pour y revenir, il vous faudra son invitation.",
    keeps: "Si vous ouvrez l’autre page, celle-ci reste sur l’appareil. Pour la revoir, déconnectez-vous de l’autre.",
    deadH: "Ce lien n’est plus valable", deadB: "Demandez-en un nouveau. Rien n’a changé sur cet appareil.",
  },
  shut: {
    h: "Votre page ne s’est pas ouverte", b: "La clé gardée sur cet appareil ne l’a pas ouverte. L’erreur vient peut-être de nous, alors rien n’a été effacé ici. Réessayez dans quelques minutes.",
    gone: "Quelqu’un de la famille a effacé la page ? Alors laissez cet appareil l’oublier, avec ce qui attend encore ici d’être envoyé.", forget: "Oublier cette page",
  },
  unkept: (family, show) => `Ce navigateur ne retiendra pas cette page. Avant de la fermer, appuyez sur « ${family} », puis sur « ${show} », et envoyez-vous l’invitation.`,

  // Today
  week: {
    h: "Cette semaine",
    days: (n) => (n >= 7 ? "Une séance chaque jour cette semaine." : `${Up(WORDS[n])} ${count(n, "jour", "jours")} avec une séance cette semaine.`),
    first: "Le premier pétale s’est ouvert.", fresh: "Une nouvelle semaine.", none: "Pas encore de séance cette semaine.", never: "La première séance viendra ici.",
    each: "Chaque jour avec une séance ouvre un pétale. Les jours de repos, c’est très bien.",
    before: (n) => `La semaine dernière, il y a eu ${WORDS[n]} ${count(n, "jour", "jours")} avec une séance. Les jours de repos, c’est très bien aussi.`,
    few: "Une séance suffit pour reprendre, un jour qui vous convient à tous les deux.",
    neverB: "Faites-en une, enregistrez-la, et sa fleur apparaîtra sur cette page.",
    aria: (lit, today) => `${lit ? `Jours avec une séance cette semaine : ${lit}.` : "Pas encore de séance cette semaine."} Aujourd’hui, c’est ${today}.`,
  },
  planSet: (level, delay) => `Le thérapeute a choisi votre prochaine séance : niveau ${level.toLowerCase()}, un indice après ${delay} s.`,
  planStands: (level, delay) => `Le choix du thérapeute pour toutes les séances : niveau ${level.toLowerCase()}, un indice après ${delay} s.`,
  planEased: "Une séance a fatigué ou donné des vertiges. Pendant un jour, les séances sont donc plus faciles que celle que le thérapeute a choisie.",
  planAside: "Une séance a donné des vertiges. Purna choisit donc les suivantes, jusqu’à ce que le thérapeute choisisse de nouveau. Parlez-lui-en.",
  amount: (minutes, days) => `Le thérapeute propose environ ${minutes} minutes, ${often(days)}.`,
  petals: "Un pétale pour chaque objet trouvé.", dashed: "Ceux en pointillé ont été oubliés.",
  latest: "La dernière séance", firstRound: "La première séance", see: "Voir cette séance",
  dizzy: "En cas de vertiges, on arrête pour la journée. Si cela se répète, parlez-en au thérapeute.",
  noticed: {
    h: { today: "Qu’avez-vous remarqué aujourd’hui ?", yesterday: "Qu’avez-vous remarqué hier ?" },
    when: { today: "Aujourd’hui", yesterday: "Hier", label: "Quel jour" },
    b: "Touchez ce que vous avez vu. Purna n’envoie de message à personne. Le thérapeute ne le voit qu’en ouvrant votre page, alors si c’est important, appelez-le.", bNobody: "Touchez ce que vous avez vu. Purna n’envoie de message à personne. Quand vous partagerez cette page, le thérapeute ne le verra qu’en l’ouvrant, alors si c’est important, appelez-le.",
    own: "Ce sont vos propres notes, pas un test.", pillsB: "Ne doublez pas la prochaine dose. Appelez le pharmacien ou le médecin aujourd’hui.",
    kinds: { plate: "De la nourriture laissée d’un côté", bumped: "Un choc, ou quelque chose de renversé", person: "Quelqu’un ou quelque chose d’oublié de ce côté", dressing: "Une manche ou la moitié du visage oubliée", reading: "Des mots sautés en lisant", pills: "Des médicaments oubliés", none: "Rien" },
    none: { today: "Rien aujourd’hui", yesterday: "Rien hier" },
    said: { saving: "Enregistrement…", saved: "Enregistré.", kept: "Gardé sur cet appareil pour l’instant. Ce sera envoyé quand la connexion reviendra.", refused: "Rien n’a été enregistré, tout est redevenu comme avant. Merci de réessayer.", example: "C’est un exemple : rien n’est enregistré." },
    lately: "Ces deux dernières semaines", days: (n) => `${n} ${count(n, "jour", "jours")}`,
  },
  tip: { h: "Une petite chose pour aujourd’hui", another: "Une autre" },
  steps: {
    h: "Premiers pas", done: (n, of) => `${n} ${count(n, "étape", "étapes")} sur ${of}`, hide: "Ranger cette liste", ticked: "c’est fait",
    round: "La première séance est enregistrée", roundB: "Sa fleur est sur cette page.", roundYet: "Faites une séance et enregistrez-la", roundYetB: "Sa fleur viendra sur cette page.",
    share: "Partagez avec le thérapeute", shareB: "Un lien, et aucun compte à créer.",
    invite: "Invitez la famille", inviteB: "Frères, sœurs, tous ceux qui aident.",
    print: "Imprimez la fiche du frigo", printB: "Ce qui aide, sur une page, pour tous ceux qui passent à la maison. En anglais.",
    remind: "Ajoutez un rappel", remindB: "À l’heure qui vous convient, dans votre propre agenda.",
    home: "Mettez Purna sur l’écran d’accueil", homeB: "Votre page en une touche, comme n’importe quelle appli.", homeSafari: "Safari oublie cette page après une semaine sans visite. Une appli, non.",
  },
  newNote: "Un mot du thérapeute", allNotes: "Tous ses messages",

  check: {
    h: "Le contrôle", b: "Le même genre de table à chaque fois, et sans cloche, pour pouvoir comparer l’un avec le suivant. Restez à ses côtés, sans aider pour celui-ci.", start: "Commencer un contrôle",
    first: "Le bon moment pour le premier, c’est après quelques séances d’entraînement.", from: (day) => `Le prochain vaut la peine à partir du ${day}.`, due: "C’est le moment du prochain.",
    key: "Chaque point est une lampe entière, du bout gauche de la table au bout droit. Celles qui brillent ont été trouvées.",
    chance: "Un petit changement peut être dû au hasard. Personne ne sait encore de combien un contrôle varie tout seul.",
    latest: "Le dernier contrôle", planned: "Le thérapeute a demandé que la prochaine séance soit un contrôle.", today: "C’est aussi le bon moment pour un contrôle.",
  },
  // Rounds
  rounds: {
    h: "Séances", since: (n, when) => (n === 1 ? "Une séance pour l’instant." : `${n} séances depuis le ${when}.`),
    newest: (n, of, tab) => `Voici les ${n} séances les plus récentes, sur ${of} en tout. Pour les avoir toutes, téléchargez la page sous « ${tab} ».`,
    gardenH: "Chaque séance est une fleur", gardenB: "La plus ancienne d’abord. Ouvrez-en une pour revoir la recherche.",
    next: "Prochaine séance", earlier: (n) => `Voir ${n} ${count(n, "séance plus ancienne", "séances plus anciennes")}`,
    of4: (n) => `${n} ${count(n, "séance", "séances")} sur 4 avant de comparer`,
    of4B: "Une seule séance peut bien ou mal se passer par hasard. À partir de quatre, cette page dit si quelque chose change du côté oublié.",
    change: {
      all: (s) => `Tout est trouvé à ${side(s, "gauche", "droite")}, de la première séance à la dernière.`,
      same: (s) => `Pas encore de changement net à ${side(s, "gauche", "droite")}.`,
      more: (s) => `Plus d’objets trouvés à ${side(s, "gauche", "droite")} qu’au début.`,
      less: (s) => `Moins d’objets trouvés à ${side(s, "gauche", "droite")} qu’au début.`,
      alone: (s) => `Davantage d’objets trouvés à ${side(s, "gauche", "droite")} sans indice.`,
    },
    counts: (a, aOf, b, bOf, k) => `${a} sur ${aOf} dans les ${WORDS[k]} premières séances, ${b} sur ${bOf} dans les ${WORDS[k]} dernières.`,
    alone: (a, aOf, b, bOf, k) => `Sans indice : ${a} sur ${aOf} dans les ${WORDS[k]} premières séances, ${b} sur ${bOf} dans les ${WORDS[k]} dernières.`,
    why: {
      all: () => "Quand tout est trouvé, aucun changement ne peut se voir, et cela ne veut pas dire que c’est fini. Une rue ou une cuisine animée demande bien plus qu’une table au calme. Pour conduire ou rester sans personne à la maison, c’est toujours au médecin de décider.",
      same: (name) => `Les séances ${de(name)} varient d’elles-mêmes d’une fois à l’autre : Purna attend que ce soit clair. Ici, on ne regarde que le côté oublié. Si des choses sont soudain oubliées de l’autre côté aussi, appelez tout de suite le numéro d’urgence de votre pays.`,
      more: (name) => `C’est plus que les hauts et les bas habituels ${de(name)}. Cela ne dit encore rien de la vie de tous les jours.`,
      less: (name) => `C’est plus que les hauts et les bas habituels ${de(name)}. Parlez-en cette semaine à son médecin ou à son thérapeute, même si cela ressemble à de la fatigue. Si c’est venu d’un coup, ou s’il y a autre chose de nouveau, appelez tout de suite le numéro d’urgence de votre pays : cela peut être un AVC.`,
    },
    mixed: "Seules les séances faites de la même façon sont comparées.", mixedAt: (level) => `Ici, celles du niveau ${level.toLowerCase()}.`, turned: "Ici, seules comptent les séances pour ce côté.",
    chart: "Trouvés à chaque séance", missed: (s) => `${side(s, "Gauche", "Droite")}, le côté oublié`,
    all: "Tout", half: "50 %", none: "Rien",
    band: (name) => `Les hauts et les bas habituels ${de(name)}`,
    table: "Afficher les chiffres", noTable: "Masquer les chiffres", day: "Jour",
  },
  round: {
    searchH: "La recherche", legend: "La ligne, c’est la recherche, dans l’ordre. Les cercles en pointillé montrent ce qui a été manqué.", again: "Revoir",
    getting: "La recherche arrive…", failed: "Impossible d’afficher cette recherche.", gone: "Quelqu’un de la famille a effacé cette séance.",
    wentH: "Comment ça s’est passé", what: "Ce que cela veut dire (en anglais)",
    send: "Envoyer la fleur", line: (name) => `La fleur ${de(name)}, après une séance d’entraînement.`, notTest: "Une séance d’entraînement, pas un test.", sent: "Enregistrée en image.",
    details: "Détails pour le thérapeute (en anglais)", earlier: "Séance précédente", later: "Séance suivante",
    drop: "Effacer cette séance", dropB: "Elle disparaît pour tous ceux qui voient cette page, le thérapeute aussi. C’est définitif.", dropNo: "Elle n’a pas pu être effacée. Vérifiez votre connexion et réessayez.",
  },

  // The therapist
  therapist: {
    h: "Associez le thérapeute",
    b: "Un seul lien lui montre chaque séance, ce qui a été manqué et ce que vous avez remarqué. Sans compte à créer.",
    make: "Créer un lien", making: "Création…", works: "Vous pouvez l’arrêter à tout moment.",
    howLong: "Combien de temps le lien doit-il rester valable ?", spans: ["Une semaine", "Un mois", "Trois mois"], longer: "Un mois de plus", endedH: "Les liens qui ne sont plus valables", endedOn: (when) => `N’est plus valable depuis le ${when}`, again: "Le réactiver",
    later: (until) => `Le lien est maintenant valable jusqu’au ${until}. Le thérapeute peut garder celui qu’il a.`,
    ready: "Votre lien est prêt", readyB: (until) => `Faites scanner ce code au rendez-vous, ou envoyez le lien. Il est valable jusqu’au ${until}.`,
    qr: "Un code carré qui ouvre le lien du thérapeute", copy: "Copier le lien", whatsapp: "WhatsApp", email: "E-mail", more: "WhatsApp et autres", paste: "Copié. Collez-le maintenant dans WhatsApp.",
    line: (name, until) => `Voici les séances d’entraînement ${de(name)} avec Purna. Le lien marche jusqu’au ${until}.`, subject: (name) => `L’entraînement ${de(name)} avec Purna`,
    linksH: "Les liens qui marchent en ce moment", until: (when) => `Valable jusqu’au ${when}`, show: "Afficher", stop: "Arrêter", another: "En créer un autre",
    stopped: "C’est arrêté. Ce lien ne marche plus.", elsewhere: "Créé sur un autre appareil",
    exampleB: "Sur votre propre page, c’est ici que vous créez un lien. Vous l’envoyez, ou vous le faites scanner au rendez-vous.", exampleSee: "Voir ce que voit un thérapeute (en anglais)",
    notesH: "Les messages du thérapeute", notesNone: "Quand le thérapeute vous écrira un mot depuis votre lien, vous le trouverez ici.",
    askH: "De bonnes questions pour le prochain rendez-vous", askB: "Cochez celles que vous voulez poser, puis copiez-les.",
    ask: [
      "Est-ce une négligence spatiale, un trouble du champ visuel, ou les deux ?",
      "De quel côté faut-il poser les choses, et à quel moment ?",
      "À quel rythme s’entraîner, et pendant combien de temps ?",
      "Marcher, cuisiner, prendre ses médicaments sans aide : est-ce sans danger ?",
      "Quand ferez-vous un nouveau test ?",
    ],
    askCopy: (n) => (n === 0 || n === 5 ? "Copier les cinq" : `Copier ${n === 1 ? "une question" : `${WORDS[n]} questions`}`),
  },

  // The family
  family: {
    h: "Invitez la famille",
    b: "Frères, sœurs, enfants, aide à domicile. Toute personne invitée voit tout ce qui est ici et peut en ajouter : n’envoyez l’invitation qu’à des gens de confiance.",
    show: "Afficher l’invitation", title: "Inviter la famille", titleB: "Il suffit d’ouvrir le lien ou de scanner le code, et cette page s’ouvre aussi sur leur téléphone.",
    qr: "Un code carré qui ouvre cette page sur un autre téléphone", copy: "Copier l’invitation", line: (name) => `Voici la page où nous suivons l’entraînement ${de(name)}.`,
    remindH: "Un rappel à votre heure", remindB: "Choisissez les jours et l’heure. Le rappel se met dans votre propre agenda, et il ouvre une séance quand vous le touchez. Purna ne vous envoie jamais de message.",
    days: "Jours", time: "Heure", add: "Ajouter à mon agenda", pick: "Choisissez au moins un jour.", added: "Votre fichier d’agenda est prêt. Ouvrez-le pour ajouter le rappel.",
    homeH: "Purna sur votre écran d’accueil", homeB: "Votre page et une séance, à portée de doigt. La séance marche aussi sans internet.", homeAdd: "L’ajouter", homeIos: "Dans Safari, touchez Partager, puis « Sur l’écran d’accueil ».",
    homeKeeps: "Safari oublie cette page après sept jours sans visite. L’appli sur votre écran d’accueil la garde.", homeOwn: "Safari efface cette page après sept jours sans visite, avec toutes ses séances. Une appli sur l’écran d’accueil garde ses propres pages. Prenez donc une copie de celle-ci, ajoutez Purna à l’écran d’accueil, puis ouvrez-y la copie.",
    event: "Une séance avec Purna", eventB: "Une dizaine de minutes d’entraînement du côté oublié, à un moment sans fatigue.",
    dataH: "Tout ce qui est ici est à vous", dataB: "Téléchargez toute la page en un seul fichier. Il est créé sur cet appareil.",
    csv: "Tableur (CSV)", json: "Tous les détails (JSON)", getting: (n, of) => `Séance ${n} sur ${of}…`, got: "Téléchargé.",
    deviceH: "Cette page", since: (name, when) => `Pour ${name}, depuis le ${when}`, look: "Clair ou sombre", language: "Langue",
    exampleB: "Sur votre propre page, c’est ici que vous invitez la famille, que vous téléchargez tout, et que vous effacez tout quand vous voulez.",
    diary: { head: ["Jour", "Heure", "Quoi", "Niveau", "Trouvés à gauche", "Total à gauche", "Trouvés à droite", "Total à droite", "Indices", "Ressenti", "En mots"], round: "Séance", noticed: "Remarqué", note: "Mot du thérapeute" },
  },
  signOut: "Se déconnecter de cet appareil",
  signOutLoses: (n) => (n === 1 ? "Une séance n’est pas encore sur la page. Si vous vous déconnectez, elle est effacée de cet appareil." : `${n} séances ne sont pas encore sur la page. Si vous vous déconnectez, elles sont effacées de cet appareil.`),
  importLogger: "Ajouter une séance à la main", importTitle: "Ajouter une séance à la main",
  importHelp: "Pour les personnes qui testent les lunettes. Si une séance n’a pas pu être envoyée, copiez la ligne qui commence par PURNA_SESSION dans le Lens Studio Logger, et collez-la ici.",
  sessionLine: "Ligne de séance", importBtn: "Importer", imported: "Importée", alreadyHere: "Elle est déjà là. Rien n’a changé.",
  notASession: "Cela ne ressemble pas à une séance Purna. Copiez toute la ligne qui commence par PURNA_SESSION.",
  // A page that's kept on this device and nowhere else
  own: {
    h: "Cette page est seulement sur cet appareil", b: "Rien de cette page n’est envoyé, sauf si vous laissez quelqu’un suivre une séance en direct. Personne ne peut l’ouvrir ailleurs et, si les données de ce navigateur sont effacées, elle est perdue. Prenez donc une copie de temps en temps.", copy: "Prendre une copie",
    therapistH: "Le thérapeute peut la lire ici même", therapistB: "Prêtez-lui cet appareil. Il voit chaque séance, ce qui a été manqué et ce que vous avez remarqué. Il peut vous laisser un message ou choisir la prochaine séance.", therapist: "Ouvrir la page du thérapeute",
    deleteHelp: "Efface de cet appareil chaque séance, chaque message et tout ce que vous avez remarqué. Personne d’autre ne les a, sauf si vous avez pris une copie. C’est définitif.",
    fromFile: "Vient du fichier ouvert ici.", fileAsk: "Si cela vous surprend, demandez d’abord au thérapeute.",
  },
  deleteAll: "Tout effacer", deleteTitle: "Tout effacer ?",
  deleteHelp: "Efface chaque séance, chaque message, chaque lien et tout ce que vous avez remarqué, pour toute la famille. Les lunettes ou le casque sont dissociés aussi. C’est définitif.",
  typeToConfirm: (name) => `Écrivez « ${name} » pour confirmer`, cancel: "Annuler",
};

export const grammar: Grammar = {
  preset: { easy: "Facile", standard: "Normal", hard: "Difficile", dense: "Chargé", challenge: "Défi" },
  lines: (s, right) => {
    const n = s.near, { back, again } = repeats(s), deg = turnOf(s, right), to = right ? "droite" : "gauche", gap = (k: number, at: string) => (k ? [`${k} avec un morceau en moins à ${at}`] : []);
    const broken = [...gap(n.fpChipLeft, "gauche"), ...gap(n.fpChipRight, "droite"), ...(again ? [touchedAgain(n.fpChipLeft + n.fpChipRight, again)] : [])];
    const path = [n.crossings ? `se croise ${times(n.crossings)}` : "", back ? `revient sur ${back} ${count(back, "objet déjà trouvé", "objets déjà trouvés")}` : ""].filter(Boolean).join(", ");
    return [
      { label: "Gauche et droite", value: `${n.leftHits} sur ${n.leftTotal} à gauche, ${n.rightHits} sur ${n.rightTotal} à droite` },
      { label: "Objets cassés touchés", value: broken.length ? broken.join(", ") : "Aucun" },
      { label: "Le trajet", value: n.bestR === null ? "Trop court pour le dire" : Up(path) || "Ne se croise jamais" },
      { label: "Tête tournée", value: deg > 0 ? `Jusqu’à ${deg}° vers la ${to}` : `Jamais vers la ${to}` },
    ];
  },
  rows: (s, right) => {
    const n = s.near, { back, again } = repeats(s), m = family.measures, deg = turnOf(s, right), to = right ? "droite" : "gauche";
    return [
      { label: m.sides, value: `Gauche ${n.leftHits}/${n.leftTotal}, droite ${n.rightHits}/${n.rightTotal}` },
      { label: m.chipped, value: n.fpChipLeft + n.fpChipRight === 0 ? "Aucun" : `Morceau en moins à gauche : ${n.fpChipLeft}, à droite : ${n.fpChipRight}${again ? `, ${touchedAgain(n.fpChipLeft + n.fpChipRight, again)}` : ""}` },
      { label: m.order, value: n.bestR === null ? "Trop court pour le dire" : `Ordre ${n.bestR.toFixed(2).replace(".", ",")}, ${n.crossings} ${count(n.crossings, "croisement", "croisements")}, ${back} ${count(back, "retour", "retours")}` },
      { label: m.head, value: deg > 0 ? `Jusqu’à ${deg}° vers la ${to}` : `Jamais vers la ${to}` },
    ];
  },
  extras: {
    bisect: "Milieu des lignes", slips: "Peut-être par accident", rests: "Pauses", hand: "Main hors de vue", felt: "Ressenti",
    dev: (p) => (p === null ? "Aucune ligne marquée" : Math.round(Math.abs(p)) === 0 ? "Bien au milieu" : `${Math.round(Math.abs(p))} % vers la ${p > 0 ? "droite" : "gauche"}`),
    slipN: (n) => `${n} ${count(n, "objet cassé touché", "objets cassés touchés")} juste après son voisin`,
    restN: (n, sec) => `${n} ${count(n, "pause", "pauses")}, ${sec} s`,
    handN: (n, sec) => `${n} fois. La séance a attendu ${sec} s.`,
  },
};

export const play: PlayText = {
  table: "La table. Les flèches gauche et droite tournent la vue, haut et bas choisissent une lampe, Entrée l’allume, et P met en pause.",
  whole: "Entier", done: "Trouvé", broken: (s) => `Cassé à ${side(s, "gauche", "droite")}`,
  h: { lamps: "Trouvez les lampes entières.", flowers: "Trouvez les fleurs entières.", cups: "Trouvez les tasses entières.", apples: "Trouvez les pommes entières.", biscuits: "Trouvez les galettes entières." },
  lede: "Allumez toutes les lampes entières et laissez les cassées. Regardez des deux côtés de la table.", ledeOther: "Touchez tout ce qui est entier et laissez le reste. Regardez des deux côtés de la table.",
  onTable: "Sur la table", sideH: "Quel côté est oublié ?", sideB: "Vous ne savez pas ? Laissez sur Gauche.", left: "Gauche", right: "Droite",
  sideOther: (s) => `Ces derniers temps, il y a eu plus d’oublis à ${s === "R" ? "droite" : "gauche"} qu’à ${s === "R" ? "gauche" : "droite"}. Est-ce ce côté qui est oublié ? Alors choisissez-le ici. Si c’est venu d’un coup, ou s’il y a autre chose de nouveau, appelez tout de suite le numéro d’urgence de votre pays : cela peut être un AVC.`,
  start: "Commencer", starting: "La table se prépare…", sound: (s) => `Mettez le son si vous pouvez. Si ça bloque, une cloche sonne à ${side(s, "gauche", "droite")}.`,
  care: "Après un AVC ? Demandez d’abord au thérapeute, et au médecin si vous avez déjà eu une crise d’épilepsie ou un malaise. Que quelqu’un reste avec vous.", careLink: "À lire d’abord (en anglais)", settings: "Réglages",
  chosen: (level, s) => `Votre thérapeute a choisi cette séance : niveau ${level.toLowerCase()}, avec un indice après ${s} secondes.`, eased: "À cause de la fatigue ou des vertiges, cette séance est plus facile que celle que votre thérapeute a choisie.", usual: "Faire plutôt la séance habituelle",
  ask: "Un seul de ces objets est entier. Touchez-le.", no: "Là, il manque un morceau. Essayez-en un autre.", yes: "C’est ça. Maintenant, trouvez-les tous.", skip: "Passer",
  first: "Allumez toutes les lampes entières. Faites glisser pour regarder autour.", firstOther: "Touchez tout ce qui est entier. Faites glisser pour regarder autour.",
  lookL: "Regarder à gauche", lookR: "Regarder à droite", pause: "Pause", paused: "En pause", pausedB: "Prenez votre temps. La séance vous attend.", leave: "Laissez les cassées.", leaveOther: "Laissez le reste.", on: "Continuer", end: "Terminer", finish: "S’arrêter ici",
  ended: "Cette séance est terminée. Bravo.",
  rest: "Vous vous entraînez depuis une dizaine de minutes. Une petite pause fait du bien.",
  bell: (s) => `Une cloche sonne à ${side(s, "gauche", "droite")}.`, bellAhead: "Une cloche sonne droit devant.", light: (s) => `Une lumière vient de la ${side(s, "gauche", "droite")}.`,
  head: {
    turn: "Tourner avec la tête", about: "La table suit votre visage. La caméra sert à cela, et l’image ne quitte jamais cet appareil.",
    starting: "La caméra démarre…", finding: "Regardez l’écran bien en face.", on: "Tournez la tête. La table vous suit.",
    lost: "Aucun visage en vue. Asseyez-vous face à l’écran, ou utilisez les flèches.",
    denied: "La caméra est bloquée pour cette page. Autorisez-la dans la barre d’adresse du navigateur, ou utilisez les flèches.",
    missing: "Il n’y a pas de caméra ici. Les flèches marchent tout aussi bien.", failed: "La caméra n’a pas démarré. Les flèches marchent tout aussi bien.",
    dark: "Avec cette lumière, la caméra ne voit pas votre visage. Asseyez-vous face à la lampe ou à la fenêtre, ou utilisez les flèches.",
    asked: "La caméra a besoin de votre accord. Réactivez-la et appuyez sur Autoriser, ou utilisez les flèches.",
    busy: "Une autre application utilise la caméra. Fermez-la, puis réactivez ceci, ou utilisez les flèches.",
    inside: "La caméra ne marche pas dans cette application. Ouvrez cette page dans Chrome ou Safari, ou utilisez les flèches.",
    first: "Allumez toutes les lampes entières. Tournez la tête pour regarder autour.", firstOther: "Touchez tout ce qui est entier. Tournez la tête pour regarder autour.",
  },
  follow: {
    table: "Des objets traversent la table en flottant. Quand l’un d’eux brille, appuyez sur Entrée. P met en pause.",
    first: "D’abord, un échauffement.", rule: "Suivez des yeux celui qui brille, et touchez-le.", go: "Bien. Maintenant, regardez où il va.", done: "L’échauffement est terminé.",
    stop: "Arrêter", off: "L’échauffement est maintenant désactivé. Demandez au thérapeute avant de le réactiver.",
  },
  feelH: "Comment vous sentez-vous ?", fine: "Bien", tired: "Je fatigue", dizzy: "La tête me tourne",
  fineB: "Très bien.", tiredB: "Merci de l’avoir dit. Reposez-vous maintenant. La prochaine séance restera au même niveau.",
  dizzyB: "Arrêtez pour aujourd’hui. Asseyez-vous ou allongez-vous jusqu’à ce que ça passe. Si c’est soudain ou très fort, ou s’il y a aussi une faiblesse, un engourdissement, du mal à parler ou un visage qui s’affaisse, appelez tout de suite le numéro d’urgence de votre pays. Ce sont peut-être les signes d’un AVC.",
  result: (l, lt, r, rt) => `Vous en avez trouvé ${l} sur ${lt} à gauche et ${r} sur ${rt} à droite.`, all: "Vous avez tout trouvé, des deux côtés.", none: "Merci pour cet entraînement.",
  oneSide: (s, n) => `Vous en avez trouvé ${n} à ${side(s, "gauche", "droite")}. La ${side(s, "droite", "gauche")} attend encore.`,
  petals: "Un pétale pour chaque objet trouvé.", dashed: "Ceux en pointillé attendent encore.",
  hear: "Lisez-le-moi", hush: "Arrêter la lecture", aloud: "Lire à voix haute", heard: (s, n, of) => `À ${side(s, "gauche", "droite")}, ${n} sur ${of}.`, well: "Bravo.",
  see: "Voir comment ça s’est passé", simple: (n, all) => (n === 0 ? "Merci pour l’entraînement d’aujourd’hui." : all ? `Vous avez trouvé les ${n}. Bravo.` : `Vous en avez trouvé ${n} aujourd’hui. Bravo.`),
  more: "La prochaine fois, il y en aura davantage à trouver.", fewer: "La prochaine fois, il y en aura moins à trouver.",
  seeH: "Où vous avez regardé", seeLine: "La ligne, c’est votre recherche, dans l’ordre.", seeMissed: "Les cercles montrent ce qui attend encore.", replay: "Revoir", again: "Une autre séance", therapist: "Montrer à un thérapeute", numbers: "Tous les chiffres",
  private: "Rien n’a quitté ce navigateur.",
  share: "Envoyer la fleur", shareLine: (n) => (n ? `La fleur ${de(n)}, après la séance du jour.` : "La fleur de la séance du jour."), shared: "Enregistrée en image.",
  check: {
    h: "C’est l’heure du contrôle.", lede: "Allumez toutes les lampes entières, comme d’habitude. Cette fois, aucune cloche ne sonne. Appuyez sur Terminé quand vous pensez les avoir toutes trouvées.",
    beside: "Vous accompagnez quelqu’un ? Laissez la personne faire celui-ci sans aide, pour pouvoir le comparer au précédent.",
    start: "Commencer le contrôle", asked: "Votre thérapeute a demandé ce contrôle.", usual: "Faire plutôt la séance habituelle",
    first: "Allumez toutes les lampes entières. Appuyez sur Terminé quand vous avez fini.", done: "Terminé",
    before: (day, l, lt, r, rt) => `Le contrôle du ${day} : ${l} sur ${lt} à gauche, ${r} sur ${rt} à droite.`,
    chance: "Un petit changement peut être dû au hasard.", alone: "Le prochain contrôle pourra être comparé à celui-ci. Deux semaines, c’est un bon intervalle.",
  },
  saveH: "Garder cette fleur", saveRound: "Garder cette séance", saveB: "Enregistrez-la sur une page privée pour la famille, sans compte. La fleur de demain ira à côté.", saveName: "Qui a fait la séance ?", keep: "Enregistrer", saveNameEx: "Par exemple : Papa", save: "Enregistrer et créer notre page", saving: "Enregistrement…",
  saveTo: (n) => `L’enregistrer sur la page ${de(n)}`, saved: (n) => `Elle est sur la page ${de(n)}.`, kept: (n) => (n ? `Gardé sur cet appareil pour l’instant. Ce sera sur la page ${de(n)} quand la connexion reviendra.` : "Gardé sur cet appareil pour l’instant. Ce sera sur la page de la famille quand la connexion reviendra."), open: "Ouvrir la page", saveFail: "Rien n’a été enregistré. Vérifiez votre connexion et réessayez.",
  shut: "La page de cet appareil ne s’est pas ouverte. Réessayez dans un instant. Ou enregistrez ceci sur une nouvelle page : cet appareil oubliera alors l’ancienne.", retry: "Réessayer",
  only: "Seulement sur cet appareil", onlyB: "Créez une page sur cet appareil et nulle part ailleurs. Rien n’est envoyé, personne ne peut l’ouvrir ailleurs et, si les données de ce navigateur sont effacées, elle est perdue.", onlySafari: "Safari l’efface aussi après sept jours sans visite. La page explique comment la garder.", onlyNo: "Ce navigateur ne garde rien. Ouvrez Purna dans une fenêtre ordinaire, ou désactivez « Seulement sur cet appareil ».",
  goes: "Elle part sur le serveur de Purna, peut-être dans un autre pays. Seulement si la personne qui a fait la séance est d’accord.", goesMore: "Confidentialité",
  unsaved: (n) => (n === 1 ? "Une séance n’est pas encore enregistrée." : `${n} séances ne sont pas encore enregistrées.`),
  minutes: (n) => `${n} ${count(n, "minute", "minutes")} aujourd’hui. Purna en propose une dizaine, presque tous les jours.`, minutesSet: (n, minutes, days) => `${n} ${count(n, "minute", "minutes")} aujourd’hui. Votre thérapeute en propose environ ${minutes}, ${often(days)}.`, firstDay: "Pour un premier jour, une séance suffit.", enough: "C’est assez pour aujourd’hui",
  next: { h: "À quand la prochaine ?", at: "Demain à", other: "Un autre jour", google: "Google Agenda s’ouvre, déjà rempli. Google reçoit l’heure, jamais un nom ni un résultat." },
  goAlong: "Si vous continuez, les prochaines séances y seront enregistrées aussi.",
  whose: (n) => `C’est la séance ${de(n)} ?`, trying: "Non, c’était juste un essai", leftOut: (n) => `Elle n’ira pas sur la page ${de(n)}.`,
  slip: "J’ai appuyé au mauvais endroit",
};

/** Suivre une séance en direct. */
export const along: AlongText = {
  open: "Laisser quelqu’un suivre en direct", h: "Suivre en direct", lede: (host) => `Sur un autre téléphone ou ordinateur, ouvrez ${host}/along et tapez ces lettres.`,
  making: "Votre code arrive…", failed: "Le code n’est pas arrivé. Il faut internet pour cela.", retry: "Réessayer", over: "Plus personne ne peut suivre. Partagez de nouveau pour avoir d’autres lettres.",
  letters: (s) => `Vos lettres : ${s}`, scan: "Ou scannez ceci.", copy: "Copier le lien", copied: "Copié", stop: "Arrêter le partage",
  plain: "Avec ces lettres, on voit la table et où vous regardez. On peut mettre la séance en pause et la terminer. Rien n’est gardé.",
  watching: (n) => (n === 0 ? "Personne ne suit pour l’instant." : n === 1 ? "1 personne suit la séance." : `${n} personnes suivent la séance.`),
  sign: (n) => `${n} en direct`,
  did: { pause: "La personne qui suit a appuyé sur Pause.", go: "La personne qui suit a appuyé sur Continuer.", finish: "La personne qui suit a terminé la séance." },
  enterH: "Suivez une séance en direct", enterB: "Demandez ses six lettres à la personne qui s’entraîne.", beside: "Vous n’êtes pas dans la même pièce ? Assurez-vous que quelqu’un est à ses côtés.", field: "Les six lettres", watch: "Suivre",
  short: "Il faut les six lettres. Demandez-lui de regarder des deux côtés.",
  is: {
    opening: "Ouverture…", away: "Sa connexion s’est coupée. La séance continue quand même.", lost: "Pas de connexion ici. Nouvel essai…",
    unknown: "Personne ne partage de séance avec ces lettres. Vérifiez-les, ou demandez-en d’autres.", full: "Cinq personnes suivent déjà.", often: "Il vient d’y avoir beaucoup d’essais depuis votre connexion internet. Attendez une minute, puis réessayez.", over: "C’est terminé. Rien n’a été gardé.",
  },
  another: "Taper d’autres lettres",
  now: { ready: "Préparation", learn: "Apprend la règle", round: "Cherche", paused: "En pause", feel: "Dit comment c’était", flower: "Regarde la fleur", rest: "Repos de deux minutes" },
  readyB: "La table s’affiche ici dès que la séance commence.",
  found: (n, of) => `${n} sur ${of}`,
  unlooked: { left: "Le bout gauche n’a pas encore été regardé.", right: "Le bout droit n’a pas encore été regardé.", both: "Aucun des deux bouts n’a encore été regardé.", none: "Toute la table a été regardée." },
  bell: (s) => (s === "C" ? "La cloche a sonné, droit devant." : `La cloche a sonné, à ${side(s, "gauche", "droite")}.`), light: (s) => `Une lumière s’est allumée, à ${side(s, "gauche", "droite")}.`, broken: "Un objet cassé a été touché.",
  bright: "Clair : sous ses yeux", dark: "Sombre : pas encore regardé", ring: "Cercle : encore à trouver",
  check: "Cette séance sert à mesurer, et la cloche ne sonne pas. Laissez la personne finir sans aide.",
  well: "La personne a-t-elle l’air d’aller bien ? Beaucoup de gens ne le disent pas quand ils se sentent mal. Si elle est pâle, transpire, ou se frotte les yeux ou le cou, on arrête pour aujourd’hui, et quelqu’un reste avec elle. Si cela ne passe pas en quelques minutes, ou si elle a mal à la poitrine ou semble confuse, la personne à ses côtés doit appeler le numéro d’urgence.",
};

/** A sitting in a headset. */
export const xr: XrText = {
  onTable: "Sur votre propre table.", inRoom: "À une table, dans une pièce calme.",
  light: "Allumez chaque lampe entière et laissez les cassées.", lightOther: "Choisissez chaque objet entier et laissez les abîmés.",
  start: "Commencer dans le casque", opening: "Le casque s’ouvre…",
  awayH: "Purna pour les casques", awayB: "Ouvrez cette page dans le navigateur de votre casque : purna.byharsh.cv/xr. Il n’y a rien à installer.",
  awayWorn: "Le navigateur de ce casque ne peut pas l’ouvrir. Mettez le casque à jour, ou ouvrez cette page dans un autre de ses navigateurs. Vous pouvez aussi jouer sur cet écran.", screen: "Jouer sur cet écran", devices: "Quels casques, et quand ?", send: "L’envoyer à un Meta Quest",
  testing: "Nous testons encore cette version. Elle marche dans des casques simulés, et attend son premier essai sur un vrai.",
  closed: "Le casque s’est fermé avant le début de la séance. Appuyez sur Commencer pour réessayer.", cut: "Ce contrôle n’a pas été terminé, il ne compte donc pas. Appuyez sur Commencer pour réessayer.", failed: "Le casque ne s’est pas ouvert. Vérifiez que cette page est ouverte dans le navigateur du casque, puis réessayez.",
  blocked: "Le casque ne s’est pas ouvert. Si quelqu’un a appuyé sur Bloquer, autorisez cette page dans les réglages du navigateur, puis appuyez encore sur Commencer.", refused: "Le casque a demandé une autorisation et ne l’a pas eue. Appuyez encore sur Commencer, puis choisissez Autoriser.", tryRoom: "Commencer plutôt dans la pièce virtuelle", viewer: "Commencer dans un casque en carton",
  set: "Où est votre table ?", setPinch: "Regardez-la, puis pincez.", setPull: "Regardez-la, puis appuyez sur la gâchette.", setOutline: "Pincez quand le contour est dessus.", setOutlinePull: "Appuyez sur la gâchette quand le contour est dessus.",
  setHold: "Regardez-la sans bouger.", setRaise: "Levez une main et pincez. Ou regardez-la sans bouger.", startHold: "Regardez « Commencer » sans bouger.", startRaise: "Levez une main et pincez « Commencer ». Ou regardez-le sans bouger.",
  setDown: "Baissez d’abord la tête vers votre table.", move: "Déplacer la table",
  below: "La table est plus bas. Regardez vers le bas, ou redressez-vous un peu.",
  choose: "Que met-on sur la table ?", theirs: "Votre thérapeute a choisi cette séance.", go: "Commencer", miss: "Côté oublié",
  whole: "Trouvez les entières.", broken: "Laissez les cassées.", ok: "C’est compris",
  tryPinch: "À vous : pincez celle qui est entière.", tryPull: "À vous : visez celle qui est entière et appuyez sur la gâchette.", tryHold: "À vous : regardez celle qui est entière sans bouger.",
  pinch: "Pincez-les une à une. Laissez les cassées.", pinchOther: "Pincez-les une à une. Laissez les cassées.",
  pull: "Visez chacune et appuyez sur la gâchette.", pullOther: "Visez chacune et appuyez sur la gâchette.",
  hold: "Regardez chacune sans bouger.", holdOther: "Regardez chacune sans bouger.", end: "Terminer",
  good: "Bien", stop: "Retirez le casque et adossez-vous.", stopB: "D’abord, reposez-vous.", rise: "Restez deux minutes sur votre chaise.", riseB: "Puis levez-vous doucement.",
  enough: "Terminé", thanks: "Merci de l’avoir dit. Reposez-vous maintenant.", rest: "Dix minutes déjà. C’est l’heure d’une pause.", raise: "Levez la main pour que le casque la voie.",
  phone: {
    seek: "Bougez le téléphone doucement d’un côté à l’autre.", seekB: "Si la pièce est sombre, allumez une lumière.",
    away: "Ce téléphone ne peut pas poser les lampes sur votre propre table. La même séance marche sur son écran.",
    other: "Ce navigateur ne peut pas ouvrir la caméra. Ouvrez cette page dans Chrome, ou jouez sur cet écran.",
    tryPinch: "À vous : touchez celle qui est entière.",
    start: "Commencer avec la caméra", opening: "La caméra s’ouvre…", testing: "Nous testons encore cette version. Elle marche dans un simulateur, et attend son premier essai sur un vrai téléphone.",
    setPinch: "Visez-la avec le téléphone, puis touchez.", pinch: "Touchez-les une à une. Laissez les cassées.", pinchOther: "Touchez-les une à une. Laissez les cassées.",
    stop: "Posez le téléphone et adossez-vous.",
    closed: "La caméra s’est fermée avant le début de la séance. Appuyez sur Commencer pour réessayer.", failed: "La caméra ne s’est pas ouverte. Vérifiez que cette page a le droit de l’utiliser, puis réessayez.",
    blocked: "La caméra ne s’est pas ouverte. Si quelqu’un a appuyé sur Bloquer, autorisez-la dans les réglages du navigateur, puis appuyez encore sur Commencer.", refused: "La caméra n’a pas été autorisée. Appuyez à nouveau sur Commencer, et choisissez Autoriser.",
  },
  dark: "L’image a disparu un instant. La séance a attendu.", lost: "L’image a été perdue au milieu d’une séance, qui n’est donc pas comptée. Vous pouvez recommencer.",
  notYet: "Aucune personne qui a une négligence spatiale ne devrait encore porter de casque avec Purna. Si vous l’essayez, demandez à quelqu’un de rester avec vous.",
  inside: "En ce moment, dans le casque", count: (f, w) => `${f} ${count(f, "trouvé", "trouvés")} sur ${w}`, also: (n) => (n === 1 ? "La séance d’avant est enregistrée aussi." : `Les ${n} séances d’avant sont enregistrées aussi.`),
};

/** The test of the headset itself. */
export const xrTest: XrTestText = {
  words: {
    see: "Arrivez-vous à lire ceci ?", seeB: "Et aussi cette ligne plus petite ?", yes: "Oui", notWell: "Pas bien", no: "Non", reach: "Allumez ces trois lampes.", reachB: "L’une est tout à gauche, une autre tout à droite.", skip: "Continuer sans",
    stand: "Sont-elles posées sur la table ?", hear: "De quel côté était la cloche ?", none: "Aucun", well: "Comment vous sentez-vous ?", over: "Retirez le casque. La suite est sur la page.",
  },
  link: "Tester d’abord ce casque", linkB: "Cela prend deux minutes, et rien n’est envoyé.",
  h: "Testez ce casque.", lede: "Deux minutes, cinq petites étapes. Le test vérifie ce qu’il faut à une séance : des mots lisibles, des boutons qui répondent, les deux bouts de la table, le son du bon côté et une image stable.", start: "Commencer le test", usual: "Faire plutôt une séance",
  readyH: "Purna marche sur ce casque.", soH: "Purna marche ici, avec quelques points à savoir.", notH: "Pas encore prêt sur ce casque.",
  lines: {
    opened: { yes: "Il s’ouvre.", so: "Il s’ouvre, en laissant de côté quelques options." },
    read: { yes: "Les mots sont lisibles.", no: "Les mots se lisent mal. Nettoyez les verres, montez ou descendez un peu le casque, puis refaites le test." },
    press: { yes: "On peut appuyer.", so: "On appuie en regardant sans bouger.", no: "Rien n’a pu être pressé." },
    reach: { yes: "Toutes les lampes sont accessibles, d’un bout à l’autre de la table.", so: "Toutes les lampes sont accessibles, mais la tête a à peine tourné.", no: "Certaines lampes n’ont pas pu être atteintes." },
    stand: { yes: "Les lampes sont posées sur la table.", no: "Les lampes ne sont pas posées sur la table. Recommencez, en regardant le milieu de la table quand vous appuyez." },
    surface: { yes: "Il trouve la table tout seul.", so: "Il ne trouve pas la table tout seul : le contour va où vous regardez." },
    sound: { yes: "La cloche s’entend, et du bon côté.", no: "La cloche n’a pas été entendue du bon côté. Vérifiez le volume, et que les deux haut-parleurs sont bien sur les oreilles." },
    pace: { yes: "L’image est stable.", so: "L’image est presque toujours stable.", no: "L’image saccade, et cela peut donner la nausée. Fermez tout le reste dans le casque et refaites le test." },
    track: { yes: "Il n’a jamais perdu la position de la tête.", so: "Il a perdu la position de la tête un instant.", no: "Il perd sans cesse la position de la tête. Mettez plus de lumière et dégagez ses caméras." },
    well: { yes: "C’était agréable.", no: "Ce n’était pas agréable. Ne l’utilisez pas encore pour vous entraîner." },
  }, skip: "Le test s’est arrêté plus tôt : certaines parties n’ont pas été vérifiées.",
  send: "Nous envoyer le rapport", sent: "Envoyé. Merci.", unsent: "L’envoi n’a pas marché. Copiez-le ou envoyez-le par e-mail.", copy: "Le copier", copied: "Copié", mail: "L’envoyer par e-mail", play: "Faire une séance", again: "Refaire le test", details: "Tout ce qui a été mesuré", foot: "Il ne contient ni nom ni séance, et ne part d’ici que si vous l’envoyez.",
};
