// French: the family's page, the lines made from a round's numbers, and a round itself.
import type { Grammar } from "../i18n";
import type { PlayText } from "../play-text";
import type { Dict } from "./en";
import { plural, side, turnOf } from "./say";

export const family: Partial<Dict> = {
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
};

export const grammar: Grammar = {
  preset: { easy: "Facile", standard: "Normal", hard: "Difficile" },
  lines: (s, right) => grammar.rows(s, right),
  rows: (s, right) => {
    const n = s.near, m = family.measures!, chips = n.fpChipLeft + n.fpChipRight;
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
};

export const play: Partial<PlayText> = {
  table: "La table. Les flèches gauche et droite regardent autour, haut et bas choisissent une lampe, Entrée l’allume et P met en pause.",
  whole: "Entier", done: "Fait", broken: (s) => `Cassé à ${side(s, "gauche", "droite")}`,
  h: { lamps: "Trouvez les lampes entières.", flowers: "Trouvez les objets entiers.", cups: "Trouvez les objets entiers.", apples: "Trouvez les objets entiers.", biscuits: "Trouvez les objets entiers." },
  lede: "Allumez toutes les lampes entières et laissez les cassées. Regardez des deux côtés de la table.", ledeOther: "Touchez tous les objets entiers et laissez les abîmés. Regardez des deux côtés de la table.",
  start: "Commencer", starting: "La table se prépare…", sound: (s) => `Mettez le son si vous pouvez. Si vous êtes bloqué, une cloche sonne depuis la ${side(s, "gauche", "droite")}.`,
  care: "Vous vous entraînez après un AVC ? Demandez à quelqu’un de rester avec vous.", careLink: "À lire d’abord (en anglais)", settings: "Réglages",
  chosen: (level, s) => `Votre thérapeute a choisi cette partie : ${level}, avec un indice après ${s} secondes.`, usual: "Jouer la partie habituelle",
  ask: "L’une d’elles est entière. Touchez-la.", no: "Il manque un morceau à celle-là. Essayez-en une autre.", yes: "C’est ça. Maintenant, trouvez-les toutes.", skip: "Passer",
  first: "Allumez toutes les lampes entières. Faites glisser pour regarder autour.", firstOther: "Touchez tous les objets entiers. Faites glisser pour regarder autour.",
  lookL: "Regarder à gauche", lookR: "Regarder à droite", pause: "Pause", paused: "En pause", pausedB: "Prenez votre temps. Il n’y a pas de compte à rebours.", on: "Continuer", finish: "Terminer ici",
  rest: "Vous vous entraînez depuis une dizaine de minutes. Une courte pause aide.",
  bell: (s) => `Une cloche sonne depuis la ${side(s, "gauche", "droite")}.`, bellAhead: "Une cloche sonne droit devant.", light: (s) => `La lumière vient de la ${side(s, "gauche", "droite")}.`,
  head: {
    turn: "Tourner avec la tête", about: "La table suit votre visage. Elle utilise la caméra, et l’image ne quitte jamais cet appareil.",
    starting: "La caméra démarre…", finding: "Regardez l’écran bien en face.", on: "Tournez la tête. La table vous suit.",
    lost: "Aucun visage en vue. Asseyez-vous face à l’écran ou utilisez les flèches.",
    denied: "La caméra est bloquée pour cette page. Autorisez-la dans la barre d’adresse du navigateur ou utilisez les flèches.",
    missing: "Il n’y a pas de caméra ici. Les flèches marchent tout aussi bien.", failed: "La caméra n’a pas démarré. Les flèches marchent tout aussi bien.",
    first: "Allumez toutes les lampes entières. Tournez la tête pour regarder autour.", firstOther: "Touchez tous les objets entiers. Tournez la tête pour regarder autour.",
  },
  feelH: "Comment vous sentez-vous ?", fine: "Bien", tired: "Fatigué", dizzy: "Étourdi",
  fineB: "Très bien.", tiredB: "Merci de l’avoir dit. Reposez-vous. La prochaine partie reste au même niveau.",
  dizzyB: "Arrêtez pour aujourd’hui et restez assis ou allongé jusqu’à ce que ça passe. Si c’est soudain ou violent, ou accompagné de faiblesse, d’engourdissement, de difficulté à parler ou d’un visage qui tombe, appelez tout de suite votre numéro d’urgence local. Ce peuvent être les signes d’un AVC.",
  result: (l, lt, r, rt) => `Vous en avez trouvé ${l} sur ${lt} à gauche et ${r} sur ${rt} à droite.`, all: "Vous avez tout trouvé, des deux côtés.", none: "Merci de vous être entraîné.",
  see: "Voir le résultat", simple: (n, all) => (n === 0 ? "Merci de vous être entraîné aujourd’hui." : all ? `Vous avez trouvé les ${n}. Bravo.` : `Vous en avez trouvé ${n} aujourd’hui. Bravo.`),
  more: "La prochaine fois, il y en aura plus à trouver.", fewer: "La prochaine fois, il y en aura moins à trouver.",
  seeLine: "La ligne, c’est votre recherche, dans l’ordre.", seeMissed: "Les anneaux montrent ce qui attend encore.", replay: "Revoir", again: "Rejouer", therapist: "Montrer à un thérapeute (en anglais)", numbers: "Tous les chiffres",
  private: "Rien n’a quitté ce navigateur.",
  saveH: "Gardez-le pour votre famille", saveB: "Créez une page privée où votre famille peut suivre chaque partie, sur n’importe quel téléphone. Sans compte.", saveName: "Comment vous appellent-ils ?", saveNamePh: "Papa", save: "Créer notre page", saving: "Enregistrement…",
  saveTo: (n) => `Enregistrer sur la page de ${n}`, saved: (n) => `Enregistré sur la page de ${n}.`, open: "Ouvrir la page", saveFail: "Rien n’a été enregistré. Vérifiez votre connexion et réessayez.",
};
