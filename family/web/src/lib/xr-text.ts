// The words of a sitting in a headset (/xr): on the page before it, and on the shelf at the far edge of the table during it.
// Few and big, because they're read from a metre away, sometimes by someone who finds reading hard. Everything a round says
// that isn't about headsets comes from lib/play-text.
import type { Lang } from "./lang";

export interface XrText {
  lede: string; ledeOther: string; start: string; opening: string;
  /** For a visitor without a headset. */
  awayH: string; awayB: string; screen: string; devices: string; /** Opens this page in their Quest, from a laptop or a phone. */ send: string;
  testing: string; closed: string; /** Closed in the middle of a check: it isn't kept. */ cut: string; failed: string;
  /** It asked for permission and was told no; and the way out when their own room won't open but a virtual one would. */ refused: string; tryRoom: string; /** On an Android phone without AR: its one other way in. */ viewer: string;
  /** Finding the table: a title and what to do. `setOutline` is for a headset that can't tell where a table is. */
  set: string; setPinch: string; setHold: string; setOutline: string;
  /** Offered with Start, to anyone who hasn't pressed it for a while. */ startHold: string;
  /** Choosing: what's on it, and the side they miss. `theirs`: when a therapist has chosen the round. */
  choose: string; theirs: string; go: string; miss: string;
  /** The rule, shown once: a whole one and a broken one, side by side. */
  whole: string; broken: string; ok: string;
  /** Under "Find the whole lamps.": how to pick one. */
  pinch: string; pinchOther: string; hold: string; holdOther: string; end: string;
  /** How it felt: the best of the three answers (the others are /play's), and what to do after "Dizzy". */
  good: string; stop: string; stopB: string;
  /** Beside the flower: the last button, and a word for someone who's tired or has practised for a while. */
  enough: string; thanks: string; rest: string;
  /** The ones that change when it's an Android phone in the hand, held up to the table: its camera opens, and people tap. */
  phone: { lede: string; ledeOther: string; start: string; opening: string; testing: string; setPinch: string; pinch: string; pinchOther: string; stop: string; closed: string; failed: string };
  /** On the page meanwhile, for whoever is watching; and by its Save button, when there was more than one round. */
  inside: string; count: (found: number, whole: number) => string; also: (before: number) => string;
}

const en: XrText = {
  lede: "On your own table. Pinch every whole lamp to light it, and leave the broken ones.", ledeOther: "On your own table. Pinch every whole one, and leave the broken ones.",
  start: "Start in the headset", opening: "Opening the headset…",
  awayH: "Purna for headsets", awayB: "Open this page in your headset’s own browser: purna.byharsh.cv/xr. There’s nothing to install.", screen: "Play on this screen", devices: "Which headsets, and when?", send: "Send it to a Meta Quest",
  testing: "We’re still testing this version. It works in simulated headsets, and is waiting for its first test on a real one.",
  closed: "The headset closed before the round began. Press Start to try again.", cut: "That check wasn’t finished, so it isn’t counted. Press Start to try again.", failed: "The headset didn’t open. Check that this page is open in the headset’s own browser, then try again.", refused: "The headset asked for permission and didn’t get it. Press Start again, and choose Allow.", tryRoom: "Start in a virtual room instead", viewer: "Start in a cardboard viewer",
  set: "Where’s your table?", setPinch: "Look at it, then pinch.", setHold: "Look at it and hold still.", setOutline: "Pinch when the outline is on it.", startHold: "Look at Start and hold still.",
  choose: "What’s on the table today?", theirs: "Your therapist chose this round.", go: "Start", miss: "They miss",
  whole: "Find the whole ones.", broken: "Leave the broken ones.", ok: "Got it",
  pinch: "Pinch each one. Leave the broken ones.", pinchOther: "Pinch each one. Leave the broken ones.", hold: "Look at each one and hold still.", holdOther: "Look at each one and hold still.", end: "Finish",
  good: "Good", stop: "Take them off and sit back.", stopB: "Rest first.",
  enough: "Done", thanks: "Thanks for saying. Rest now.", rest: "That’s ten minutes. Time for a rest.",
  phone: {
    lede: "On your own table. Tap every whole lamp to light it, and leave the broken ones.", ledeOther: "On your own table. Tap every whole one, and leave the broken ones.",
    start: "Start with the camera", opening: "Opening the camera…", testing: "We’re still testing this version. It works in a simulator, and is waiting for its first test on a real phone.",
    setPinch: "Point the phone at it, then tap.", pinch: "Tap each one. Leave the broken ones.", pinchOther: "Tap each one. Leave the broken ones.",
    stop: "Put the phone down and sit back.",
    closed: "The camera closed before the round began. Press Start to try again.", failed: "The camera didn’t open. Check that this page is allowed to use it, then try again.",
  },
  inside: "In the headset now", count: (f, w) => `${f} of ${w} found`, also: (n) => (n === 1 ? "The round before it is saved too." : `The ${n} rounds before it are saved too.`),
};
const other: Record<Exclude<Lang, "en">, XrText> = {
  es: {
    lede: "En tu propia mesa. Pellizca cada lámpara entera para encenderla y deja las rotas.", ledeOther: "En tu propia mesa. Pellizca cada objeto entero y deja los rotos.",
    start: "Empezar en el visor", opening: "Abriendo el visor…",
    awayH: "Purna para visores", awayB: "Abre esta página en el navegador de tu visor: purna.byharsh.cv/xr. No hay nada que instalar.", screen: "Jugar en esta pantalla", devices: "¿Qué visores, y cuándo?", send: "Enviarla a un Meta Quest",
    testing: "Todavía estamos probando esta versión. Funciona en visores simulados, y le falta la primera prueba en uno real.",
    closed: "El visor se cerró antes de empezar la ronda. Pulsa Empezar para probar otra vez.", cut: "Esa revisión quedó a medias, así que no cuenta. Pulsa Empezar para probar otra vez.", failed: "El visor no se abrió. Comprueba que esta página esté abierta en el navegador del propio visor y prueba otra vez.", refused: "El visor pidió permiso y no lo obtuvo. Pulsa Empezar otra vez y elige Permitir.", tryRoom: "Empezar en la sala virtual", viewer: "Empezar en un visor de cartón",
    set: "¿Dónde está tu mesa?", setPinch: "Mírala y pellizca.", setHold: "Mírala sin moverte.", setOutline: "Pellizca cuando el contorno esté sobre ella.", startHold: "Mira «Empezar» sin moverte.",
    choose: "¿Qué ponemos hoy en la mesa?", theirs: "Tu terapeuta eligió esta ronda.", go: "Empezar", miss: "Se le escapa",
    whole: "Busca los enteros.", broken: "Deja los rotos.", ok: "Entendido",
    pinch: "Pellizca cada una. Deja las rotas.", pinchOther: "Pellizca cada uno. Deja los rotos.",
    hold: "Mira cada una sin moverte.", holdOther: "Mira cada uno sin moverte.", end: "Terminar",
    good: "Bien", stop: "Quítate el visor y apóyate en el respaldo.", stopB: "Primero, descansa.",
    enough: "Listo", thanks: "Gracias por decirlo. Ahora descansa.", rest: "Ya van diez minutos. Hora de descansar.",
    phone: {
      lede: "En tu propia mesa. Toca cada lámpara entera para encenderla y deja las rotas.", ledeOther: "En tu propia mesa. Toca cada objeto entero y deja los rotos.",
      start: "Empezar con la cámara", opening: "Abriendo la cámara…", testing: "Todavía estamos probando esta versión. Funciona en un simulador, y le falta la primera prueba en un teléfono real.",
      setPinch: "Apunta con el teléfono y toca.", pinch: "Toca cada una. Deja las rotas.", pinchOther: "Toca cada uno. Deja los rotos.",
      stop: "Deja el teléfono y apóyate en el respaldo.",
      closed: "La cámara se cerró antes de empezar la ronda. Pulsa Empezar para probar otra vez.", failed: "La cámara no se abrió. Comprueba que esta página tenga permiso para usarla y prueba otra vez.",
    },
    inside: "Ahora, en el visor", count: (f, w) => `${f} de ${w} encontrados`, also: (n) => (n === 1 ? "También se guarda la ronda anterior." : `También se guardan las ${n} rondas anteriores.`),
  },
  fr: {
    lede: "Sur votre propre table. Pincez chaque lampe entière pour l’allumer et laissez les cassées.", ledeOther: "Sur votre propre table. Pincez chaque objet entier et laissez les abîmés.",
    start: "Commencer dans le casque", opening: "Le casque s’ouvre…",
    awayH: "Purna pour les casques", awayB: "Ouvrez cette page dans le navigateur de votre casque : purna.byharsh.cv/xr. Il n’y a rien à installer.", screen: "Jouer sur cet écran", devices: "Quels casques, et quand ?", send: "L’envoyer à un Meta Quest",
    testing: "Nous testons encore cette version. Elle marche dans des casques simulés, et attend son premier essai sur un vrai.",
    closed: "Le casque s’est fermé avant le début de la séance. Appuyez sur Commencer pour réessayer.", cut: "Ce contrôle n’a pas été terminé, il ne compte donc pas. Appuyez sur Commencer pour réessayer.", failed: "Le casque ne s’est pas ouvert. Vérifiez que cette page est ouverte dans le navigateur du casque, puis réessayez.", refused: "Le casque a demandé une autorisation et ne l’a pas eue. Appuyez encore sur Commencer, puis choisissez Autoriser.", tryRoom: "Commencer plutôt dans la pièce virtuelle", viewer: "Commencer dans un casque en carton",
    set: "Où est votre table ?", setPinch: "Regardez-la, puis pincez.", setHold: "Regardez-la sans bouger.", setOutline: "Pincez quand le contour est dessus.", startHold: "Regardez « Commencer » sans bouger.",
    choose: "Que met-on sur la table ?", theirs: "Votre thérapeute a choisi cette séance.", go: "Commencer", miss: "Côté oublié",
    whole: "Trouvez les entiers.", broken: "Laissez les abîmés.", ok: "C’est compris",
    pinch: "Pincez-les une à une. Laissez les cassées.", pinchOther: "Pincez-les un à un. Laissez les abîmés.",
    hold: "Regardez chacune sans bouger.", holdOther: "Regardez chacun sans bouger.", end: "Terminer",
    good: "Bien", stop: "Retirez le casque et adossez-vous.", stopB: "D’abord, reposez-vous.",
    enough: "Terminé", thanks: "Merci de l’avoir dit. Reposez-vous maintenant.", rest: "Dix minutes déjà. C’est l’heure d’une pause.",
    phone: {
      lede: "Sur votre propre table. Touchez chaque lampe entière pour l’allumer et laissez les cassées.", ledeOther: "Sur votre propre table. Touchez chaque objet entier et laissez les abîmés.",
      start: "Commencer avec la caméra", opening: "La caméra s’ouvre…", testing: "Nous testons encore cette version. Elle marche dans un simulateur, et attend son premier essai sur un vrai téléphone.",
      setPinch: "Visez-la avec le téléphone, puis touchez.", pinch: "Touchez-les une à une. Laissez les cassées.", pinchOther: "Touchez-les un à un. Laissez les abîmés.",
      stop: "Posez le téléphone et adossez-vous.",
      closed: "La caméra s’est fermée avant le début de la séance. Appuyez sur Commencer pour réessayer.", failed: "La caméra ne s’est pas ouverte. Vérifiez que cette page a le droit de l’utiliser, puis réessayez.",
    },
    inside: "En ce moment, dans le casque", count: (f, w) => `${f} trouvés sur ${w}`, also: (n) => (n === 1 ? "La séance d’avant est enregistrée aussi." : `Les ${n} séances d’avant sont enregistrées aussi.`),
  },
  pt: {
    lede: "Na sua própria mesa. Pince cada lamparina inteira para acendê-la e deixe as quebradas.", ledeOther: "Na sua própria mesa. Pince cada objeto inteiro e deixe os quebrados.",
    start: "Começar no headset", opening: "Abrindo o headset…",
    awayH: "Purna para headsets", awayB: "Abra esta página no navegador do seu headset: purna.byharsh.cv/xr. Não há nada para instalar.", screen: "Jogar nesta tela", devices: "Quais headsets, e quando?", send: "Enviar para um Meta Quest",
    testing: "Ainda estamos testando esta versão. Ela funciona em headsets simulados, e falta o primeiro teste em um de verdade.",
    closed: "O headset fechou antes de a rodada começar. Toque em Começar para tentar de novo.", cut: "Essa checagem ficou pela metade, então não conta. Toque em Começar para tentar de novo.", failed: "O headset não abriu. Confira se esta página está aberta no navegador do próprio headset e tente de novo.", refused: "O headset pediu permissão e não recebeu. Toque em Começar de novo e escolha Permitir.", tryRoom: "Começar na sala virtual", viewer: "Começar em um visor de papelão",
    set: "Onde está a sua mesa?", setPinch: "Olhe para ela e pince.", setHold: "Olhe para ela sem se mexer.", setOutline: "Pince quando o contorno estiver sobre ela.", startHold: "Olhe para “Começar” sem se mexer.",
    choose: "O que vai à mesa hoje?", theirs: "Seu terapeuta escolheu esta rodada.", go: "Começar", miss: "Lado que escapa",
    whole: "Encontre os inteiros.", broken: "Deixe os quebrados.", ok: "Entendi",
    pinch: "Pince cada uma. Deixe as quebradas.", pinchOther: "Pince cada um. Deixe os quebrados.",
    hold: "Olhe para cada uma sem se mexer.", holdOther: "Olhe para cada um sem se mexer.", end: "Terminar",
    good: "Bem", stop: "Tire o headset e encoste-se.", stopB: "Primeiro, descanse.",
    enough: "Pronto", thanks: "Obrigado por contar. Agora descanse.", rest: "Já são dez minutos. Hora de descansar.",
    phone: {
      lede: "Na sua própria mesa. Toque em cada lamparina inteira para acendê-la e deixe as quebradas.", ledeOther: "Na sua própria mesa. Toque em cada objeto inteiro e deixe os quebrados.",
      start: "Começar com a câmera", opening: "Abrindo a câmera…", testing: "Ainda estamos testando esta versão. Ela funciona em um simulador, e falta o primeiro teste em um celular de verdade.",
      setPinch: "Aponte o celular para ela e toque.", pinch: "Toque em cada uma. Deixe as quebradas.", pinchOther: "Toque em cada um. Deixe os quebrados.",
      stop: "Deixe o celular de lado e encoste-se.",
      closed: "A câmera fechou antes de a rodada começar. Toque em Começar para tentar de novo.", failed: "A câmera não abriu. Confira se esta página tem permissão para usá-la e tente de novo.",
    },
    inside: "Agora, no headset", count: (f, w) => `${f} de ${w} encontrados`, also: (n) => (n === 1 ? "A rodada anterior também fica salva." : `As ${n} rodadas anteriores também ficam salvas.`),
  },
  hi: {
    lede: "आपकी अपनी मेज़ पर। हर साबुत दीये को चुटकी से जलाइए और टूटे हुए छोड़ दीजिए।", ledeOther: "आपकी अपनी मेज़ पर। हर साबुत चीज़ को चुटकी से चुनिए और टूटी हुई छोड़ दीजिए।",
    start: "हेडसेट में शुरू करें", opening: "हेडसेट खुल रहा है…",
    awayH: "हेडसेट के लिए Purna", awayB: "यह पेज अपने हेडसेट के ब्राउज़र में खोलिए: purna.byharsh.cv/xr। कुछ इंस्टॉल नहीं करना है।", screen: "इसी स्क्रीन पर खेलें", devices: "कौन से हेडसेट, और कब?", send: "इसे Meta Quest पर भेजिए",
    testing: "इस रूप की जाँच अभी चल रही है। यह सिम्युलेटर वाले हेडसेट में चलता है, असली पर पहला टेस्ट बाक़ी है।",
    closed: "राउंड शुरू होने से पहले ही हेडसेट बंद हो गया। दोबारा कोशिश के लिए शुरू करें दबाइए।", cut: "यह चेक पूरा नहीं हुआ, इसलिए इसे गिना नहीं गया। दोबारा कोशिश के लिए शुरू करें दबाइए।", failed: "हेडसेट नहीं खुला। देखिए कि यह पेज हेडसेट के अपने ब्राउज़र में खुला है, फिर दोबारा कोशिश कीजिए।", refused: "हेडसेट ने इजाज़त माँगी थी और नहीं मिली। फिर से शुरू करें दबाइए और Allow चुनिए।", tryRoom: "इसकी जगह वर्चुअल कमरे में शुरू करें", viewer: "गत्ते वाले हेडसेट में शुरू करें",
    set: "आपकी मेज़ कहाँ है?", setPinch: "उसे देखिए, फिर चुटकी बनाइए।", setHold: "उसे देखिए और स्थिर रहिए।", setOutline: "जब घेरा मेज़ पर आ जाए, तब चुटकी बनाइए।", startHold: "“शुरू करें” को देखिए और स्थिर रहिए।",
    choose: "आज मेज़ पर क्या रखें?", theirs: "यह राउंड आपके थेरेपिस्ट ने चुना है।", go: "शुरू करें", miss: "छूटती तरफ़",
    whole: "साबुत वाले ढूँढिए।", broken: "टूटे हुए छोड़ दीजिए।", ok: "समझ गए",
    pinch: "हर एक पर चुटकी बनाइए। टूटे हुए छोड़ दीजिए।", pinchOther: "हर एक पर चुटकी बनाइए। टूटे हुए छोड़ दीजिए।",
    hold: "हर एक को देखिए और स्थिर रहिए।", holdOther: "हर एक को देखिए और स्थिर रहिए।", end: "ख़त्म करें",
    good: "ठीक", stop: "हेडसेट उतारिए और टेक लगाकर बैठिए।", stopB: "पहले आराम कीजिए।",
    enough: "बस", thanks: "बताने के लिए शुक्रिया। अब आराम कीजिए।", rest: "दस मिनट हो गए। अब थोड़ा आराम।",
    phone: {
      lede: "आपकी अपनी मेज़ पर। हर साबुत दीये को छूकर जलाइए और टूटे हुए छोड़ दीजिए।", ledeOther: "आपकी अपनी मेज़ पर। हर साबुत चीज़ को छूइए और टूटी हुई छोड़ दीजिए।",
      start: "कैमरे से शुरू करें", opening: "कैमरा खुल रहा है…", testing: "इस रूप की जाँच अभी चल रही है। यह सिम्युलेटर में चलता है, असली फ़ोन पर पहला टेस्ट बाक़ी है।",
      setPinch: "फ़ोन को मेज़ की तरफ़ कीजिए, फिर छूइए।", pinch: "हर एक को छूइए। टूटे हुए छोड़ दीजिए।", pinchOther: "हर एक को छूइए। टूटे हुए छोड़ दीजिए।",
      stop: "फ़ोन रख दीजिए और टेक लगाकर बैठिए।",
      closed: "राउंड शुरू होने से पहले ही कैमरा बंद हो गया। दोबारा कोशिश के लिए शुरू करें दबाइए।", failed: "कैमरा नहीं खुला। देखिए कि इस पेज को कैमरा इस्तेमाल करने की इजाज़त है, फिर दोबारा कोशिश कीजिए।",
    },
    inside: "अभी हेडसेट में", count: (f, w) => `${w} में से ${f} मिले`, also: (n) => (n === 1 ? "इससे पहले वाला राउंड भी सेव है।" : `इससे पहले के ${n} राउंड भी सेव हैं।`),
  },
};
export const XR: Record<Lang, XrText> = { en, ...other };
