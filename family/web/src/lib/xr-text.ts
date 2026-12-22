// The words of a round in a headset (/xr): on the page before it, and on the card that floats in the headset during it.
// Everything a round says that isn't about headsets comes from lib/play-text.
import type { Lang } from "./lang";

export interface XrText {
  lede: string; ledeOther: string; start: string; opening: string;
  /** For a visitor without a headset. */
  awayH: string; awayB: string; screen: string; devices: string;
  testing: string; closed: string; failed: string;
  /** In the headset: placing the table (in the evening room it's there already), then finding. */
  set: string; setPinch: string; setHold: string; setOutline: string; ready: string; readyHold: string;
  find: string; findOther: string; pinch: string; pinchOther: string; hold: string; holdOther: string;
  pausedB: string; done: string; doneB: string; end: string;
  /** On the page meanwhile, for whoever is watching. */
  inside: string; count: (found: number, whole: number) => string;
}

export const XR: Record<Lang, XrText> = {
  en: {
    lede: "On your own table. Pinch every whole lamp to light it, and leave the broken ones.", ledeOther: "On your own table. Pinch every whole one, and leave the broken ones.",
    start: "Start in the headset", opening: "Opening the headset…",
    awayH: "Purna for headsets", awayB: "Open this page in your headset’s own browser: purna.byharsh.cv/xr. There’s nothing to install.", screen: "Play on this screen", devices: "Which headsets, and when?",
    testing: "We’re still testing this version. It works in a simulated Meta Quest 3, and hasn’t been tried on a real one yet.",
    closed: "The headset closed before the table was set. Press Start to try again.", failed: "The headset didn’t open. Check that this page is open in the headset’s own browser, then try again.",
    set: "Where should the table go?", setPinch: "Look at your table, then pinch.", setHold: "Look at your table and hold still.", setOutline: "Pinch when the outline is where you want it.", ready: "Pinch to start.", readyHold: "Look at the table and hold still to start.",
    find: "Light every whole lamp", findOther: "Find every whole one", pinch: "Pinch the whole ones. Leave the broken ones.", pinchOther: "Pinch the whole ones. Leave the rest.",
    hold: "Look at a whole lamp and hold still. Leave the broken ones.", holdOther: "Look at a whole one and hold still. Leave the rest.",
    pausedB: "Close the menu to carry on.", done: "Well done", doneB: "Your search comes next.", end: "Finish",
    inside: "In the headset now", count: (f, w) => `${f} of ${w} found`,
  },
  es: {
    lede: "En tu propia mesa. Pellizca cada lámpara entera para encenderla y deja las rotas.", ledeOther: "En tu propia mesa. Pellizca cada objeto entero y deja los rotos.",
    start: "Empezar en el visor", opening: "Abriendo el visor…",
    awayH: "Purna para visores", awayB: "Abre esta página en el navegador de tu visor: purna.byharsh.cv/xr. No hay nada que instalar.", screen: "Jugar en esta pantalla", devices: "¿Qué visores, y cuándo?",
    testing: "Todavía estamos probando esta versión. Funciona en un Meta Quest 3 simulado y aún no se ha probado en uno real.",
    closed: "El visor se cerró antes de colocar la mesa. Pulsa Empezar para probar otra vez.", failed: "El visor no se abrió. Comprueba que esta página esté abierta en el navegador del propio visor y prueba otra vez.",
    set: "¿Dónde ponemos la mesa?", setPinch: "Mira tu mesa y pellizca.", setHold: "Mira tu mesa sin moverte.", setOutline: "Pellizca cuando el contorno esté donde quieres.", ready: "Pellizca para empezar.", readyHold: "Mira la mesa sin moverte para empezar.",
    find: "Enciende todas las lámparas enteras", findOther: "Encuentra todos los enteros", pinch: "Pellizca las enteras. Deja las rotas.", pinchOther: "Pellizca los enteros. Deja los demás.",
    hold: "Mira una lámpara entera sin moverte. Deja las rotas.", holdOther: "Mira uno entero sin moverte. Deja los demás.",
    pausedB: "Cierra el menú para seguir.", done: "Muy bien", doneB: "Ahora verás tu búsqueda.", end: "Terminar",
    inside: "Ahora, en el visor", count: (f, w) => `${f} de ${w} encontrados`,
  },
  fr: {
    lede: "Sur votre propre table. Pincez chaque lampe entière pour l’allumer et laissez les cassées.", ledeOther: "Sur votre propre table. Pincez chaque objet entier et laissez les abîmés.",
    start: "Commencer dans le casque", opening: "Le casque s’ouvre…",
    awayH: "Purna pour les casques", awayB: "Ouvrez cette page dans le navigateur de votre casque : purna.byharsh.cv/xr. Il n’y a rien à installer.", screen: "Jouer sur cet écran", devices: "Quels casques, et quand ?",
    testing: "Nous testons encore cette version. Elle marche dans un Meta Quest 3 simulé et n’a pas encore été essayée sur un vrai.",
    closed: "Le casque s’est fermé avant que la table soit posée. Appuyez sur Commencer pour réessayer.", failed: "Le casque ne s’est pas ouvert. Vérifiez que cette page est ouverte dans le navigateur du casque, puis réessayez.",
    set: "Où poser la table ?", setPinch: "Regardez votre table, puis pincez.", setHold: "Regardez votre table sans bouger.", setOutline: "Pincez quand le contour est au bon endroit.", ready: "Pincez pour commencer.", readyHold: "Regardez la table sans bouger pour commencer.",
    find: "Allumez toutes les lampes entières", findOther: "Trouvez tous les objets entiers", pinch: "Pincez les entières. Laissez les cassées.", pinchOther: "Pincez les entiers. Laissez les autres.",
    hold: "Regardez une lampe entière sans bouger. Laissez les cassées.", holdOther: "Regardez un objet entier sans bouger. Laissez les autres.",
    pausedB: "Fermez le menu pour continuer.", done: "Bravo", doneB: "Votre recherche arrive.", end: "Terminer",
    inside: "En ce moment, dans le casque", count: (f, w) => `${f} trouvés sur ${w}`,
  },
  pt: {
    lede: "Na sua própria mesa. Pince cada lamparina inteira para acendê-la e deixe as quebradas.", ledeOther: "Na sua própria mesa. Pince cada objeto inteiro e deixe os quebrados.",
    start: "Começar no headset", opening: "Abrindo o headset…",
    awayH: "Purna para headsets", awayB: "Abra esta página no navegador do seu headset: purna.byharsh.cv/xr. Não há nada para instalar.", screen: "Jogar nesta tela", devices: "Quais headsets, e quando?",
    testing: "Ainda estamos testando esta versão. Ela funciona em um Meta Quest 3 simulado e ainda não foi testada em um real.",
    closed: "O headset fechou antes de a mesa ser colocada. Toque em Começar para tentar de novo.", failed: "O headset não abriu. Confira se esta página está aberta no navegador do próprio headset e tente de novo.",
    set: "Onde fica a mesa?", setPinch: "Olhe para a sua mesa e pince.", setHold: "Olhe para a sua mesa sem se mexer.", setOutline: "Pince quando o contorno estiver onde você quer.", ready: "Pince para começar.", readyHold: "Olhe para a mesa sem se mexer para começar.",
    find: "Acenda todas as lamparinas inteiras", findOther: "Encontre todos os inteiros", pinch: "Pince as inteiras. Deixe as quebradas.", pinchOther: "Pince os inteiros. Deixe os outros.",
    hold: "Olhe para uma lamparina inteira sem se mexer. Deixe as quebradas.", holdOther: "Olhe para um inteiro sem se mexer. Deixe os outros.",
    pausedB: "Feche o menu para continuar.", done: "Muito bem", doneB: "Agora, a sua busca.", end: "Terminar",
    inside: "Agora, no headset", count: (f, w) => `${f} de ${w} encontrados`,
  },
  hi: {
    lede: "आपकी अपनी मेज़ पर। हर साबुत दीये को चुटकी से जलाइए और टूटे हुए छोड़ दीजिए।", ledeOther: "आपकी अपनी मेज़ पर। हर साबुत वाले को चुटकी से चुनिए और टूटे हुए छोड़ दीजिए।",
    start: "हेडसेट में शुरू करें", opening: "हेडसेट खुल रहा है…",
    awayH: "हेडसेट के लिए Purna", awayB: "यह पेज अपने हेडसेट के ब्राउज़र में खोलिए: purna.byharsh.cv/xr। कुछ इंस्टॉल नहीं करना है।", screen: "इसी स्क्रीन पर खेलें", devices: "कौन से हेडसेट, और कब?",
    testing: "इस रूप की जाँच अभी चल रही है। यह सिम्युलेटर वाले Meta Quest 3 में चलता है, असली पर अभी आज़माया नहीं गया है।",
    closed: "मेज़ रखने से पहले ही हेडसेट बंद हो गया। दोबारा कोशिश के लिए शुरू करें दबाइए।", failed: "हेडसेट नहीं खुला। देखिए कि यह पेज हेडसेट के अपने ब्राउज़र में खुला है, फिर दोबारा कोशिश कीजिए।",
    set: "मेज़ कहाँ रखें?", setPinch: "अपनी मेज़ को देखिए, फिर चुटकी बनाइए।", setHold: "अपनी मेज़ को देखिए और स्थिर रहिए।", setOutline: "जब घेरा सही जगह पर हो, तब चुटकी बनाइए।", ready: "शुरू करने के लिए चुटकी बनाइए।", readyHold: "शुरू करने के लिए मेज़ को देखिए और स्थिर रहिए।",
    find: "हर साबुत दीया जलाइए", findOther: "सारे साबुत वाले ढूँढिए", pinch: "साबुत दीयों पर चुटकी बनाइए। टूटे हुए छोड़ दीजिए।", pinchOther: "साबुत वालों पर चुटकी बनाइए। बाक़ी छोड़ दीजिए।",
    hold: "साबुत दीये को देखिए और स्थिर रहिए। टूटे हुए छोड़ दीजिए।", holdOther: "साबुत वाले को देखिए और स्थिर रहिए। बाक़ी छोड़ दीजिए।",
    pausedB: "आगे बढ़ने के लिए मेन्यू बंद कीजिए।", done: "बहुत अच्छा", doneB: "अब आपकी खोज दिखेगी।", end: "ख़त्म करें",
    inside: "अभी हेडसेट में", count: (f, w) => `${w} में से ${f} मिले`,
  },
};
