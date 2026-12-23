// The words of a test of the headset itself (/xr?test): five small steps in there, and what they came to on the page.
import type { XrTestWords } from "@/components/purna/xr/stage";
import type { Lang } from "./lang";
import type { Finding, Verdict } from "./xr-report";

export interface XrTestText {
  words: XrTestWords;
  /** The way to it, from the page that starts a round. */
  link: string; linkB: string;
  h: string; lede: string; start: string; usual: string;
  /** What it came to: ready, ready with something to know, or not. */
  readyH: string; soH: string; notH: string;
  lines: Record<Finding, Partial<Record<Verdict, string>>>; /** Someone stopped before the end. */ skip: string;
  /** One press sends it (POST /headsets); the two after it are for a headset without the internet, or someone who'd rather. */
  send: string; sent: string; unsent: string; copy: string; copied: string; mail: string; play: string; again: string; details: string; foot: string;
}

const en: XrTestText = {
  words: {
    see: "Can you read this?", seeB: "And this smaller line too?", yes: "Yes", notWell: "Not well", no: "No", reach: "Light these three lamps.", reachB: "One is far to the left, one far to the right.", skip: "Go on without",
    stand: "Do they stand on the table?", hear: "Which side was the bell?", none: "Neither", well: "How do you feel?", over: "Take it off. The rest is on the page.",
  },
  link: "Test this headset first", linkB: "It takes two minutes, and nothing is sent.",
  h: "Test this headset.", lede: "Two minutes, five small steps. It checks what a round needs: words you can read, pressing, both ends of the table, sound from the correct side, and a steady picture.", start: "Start the test", usual: "Play a round instead",
  readyH: "Purna works on this headset.", soH: "Purna works here, with a few things to know.", notH: "Not ready on this headset yet.",
  lines: {
    opened: { yes: "It opens.", so: "It opens, once some extras are left out." },
    read: { yes: "The words can be read.", no: "The words can’t be read well. Clean the lenses, move the headset up or down a little, and test again." },
    press: { yes: "Pressing works.", so: "Pressing works by looking and holding still.", no: "Nothing could be pressed." },
    reach: { yes: "Every lamp can be reached, from one end of the table to the other.", so: "Every lamp can be reached, though the head hardly turned.", no: "Not every lamp could be reached." },
    stand: { yes: "The lamps stand on the table.", no: "The lamps don’t stand on the table. Start again, and look at the middle of it as you press." },
    surface: { yes: "It finds the table by itself.", so: "It doesn’t find the table by itself: the outline goes where you look." },
    sound: { yes: "The bell can be heard, from the correct side.", no: "The bell wasn’t heard from the correct side. Check the volume, and that both speakers sit over the ears." },
    pace: { yes: "The picture is steady.", so: "The picture is nearly always steady.", no: "The picture stutters, and that can make someone feel sick. Close everything else on the headset and test again." },
    track: { yes: "It never lost track of the head.", so: "It lost track of the head for a moment.", no: "It keeps losing track of the head. Turn on more light, and keep hands and hair away from its cameras." },
    well: { yes: "It felt good.", no: "It didn’t feel good. Don’t practise with it yet." },
  }, skip: "The test ended early, so some parts weren’t looked at.",
  send: "Send us the report", sent: "Sent. Thank you.", unsent: "It didn’t go. Copy it or email it instead.", copy: "Copy it", copied: "Copied", mail: "Email it", play: "Play a round", again: "Test again", details: "Everything it measured", foot: "There are no names and no rounds in it, and it only goes anywhere if you send it.",
};
const other: Record<Exclude<Lang, "en">, XrTestText> = {
  es: {
    words: {
      see: "¿Puedes leer esto?", seeB: "¿Y también esta línea más pequeña?", yes: "Sí", notWell: "No muy bien", no: "No", reach: "Enciende estas tres lámparas.", reachB: "Una está muy a la izquierda y otra muy a la derecha.", skip: "Seguir sin eso",
      stand: "¿Están apoyadas en la mesa?", hear: "¿De qué lado sonó la campana?", none: "De ninguno", well: "¿Cómo te sientes?", over: "Quítate el visor. Lo demás está en la página.",
    },
    link: "Primero, probar este visor", linkB: "Son dos minutos y no se envía nada.",
    h: "Prueba este visor.", lede: "Dos minutos, cinco pasos cortos. Comprueba lo que necesita una ronda: palabras que se lean, pulsar, los dos extremos de la mesa, el sonido del lado correcto y una imagen estable.", start: "Empezar la prueba", usual: "Mejor, jugar una ronda",
    readyH: "Purna funciona en este visor.", soH: "Purna funciona aquí, con algunas cosas que saber.", notH: "Todavía no está listo en este visor.",
    lines: {
      opened: { yes: "Se abre.", so: "Se abre, dejando fuera algunos extras." },
      read: { yes: "Las palabras se leen.", no: "Las palabras no se leen bien. Limpia las lentes, sube o baja un poco el visor y prueba otra vez." },
      press: { yes: "Se puede pulsar.", so: "Se pulsa mirando sin moverse.", no: "No se pudo pulsar nada." },
      reach: { yes: "Se llega a todas las lámparas, de un extremo de la mesa al otro.", so: "Se llega a todas las lámparas, aunque la cabeza casi no giró.", no: "No se llegó a todas las lámparas." },
      stand: { yes: "Las lámparas están apoyadas en la mesa.", no: "Las lámparas no están apoyadas en la mesa. Empieza otra vez y mira al centro de la mesa al pulsar." },
      surface: { yes: "Encuentra la mesa por sí solo.", so: "No encuentra la mesa por sí solo: el contorno va adonde miras." },
      sound: { yes: "La campana se oye, y del lado correcto.", no: "La campana no se oyó del lado correcto. Revisa el volumen y que los dos altavoces queden sobre las orejas." },
      pace: { yes: "La imagen es estable.", so: "La imagen es estable casi siempre.", no: "La imagen va a saltos, y eso puede marear. Cierra todo lo demás en el visor y prueba otra vez." },
      track: { yes: "Nunca perdió la posición de la cabeza.", so: "Perdió la posición de la cabeza un momento.", no: "Pierde una y otra vez la posición de la cabeza. Enciende más luz y deja libres sus cámaras." },
      well: { yes: "Sentó bien.", no: "No sentó bien. No practiques con él todavía." },
    }, skip: "La prueba terminó antes, así que faltan algunas partes por comprobar.",
    send: "Enviarnos el informe", sent: "Enviado. Gracias.", unsent: "No se pudo enviar. Cópialo o mándalo por correo.", copy: "Copiarlo", copied: "Copiado", mail: "Mandarlo por correo", play: "Jugar una ronda", again: "Probar otra vez", details: "Todo lo que midió", foot: "No lleva nombres ni rondas, y solo sale de aquí si tú lo envías.",
  },
  fr: {
    words: {
      see: "Arrivez-vous à lire ceci ?", seeB: "Et aussi cette ligne plus petite ?", yes: "Oui", notWell: "Pas bien", no: "Non", reach: "Allumez ces trois lampes.", reachB: "L’une est tout à gauche, une autre tout à droite.", skip: "Continuer sans",
      stand: "Sont-elles posées sur la table ?", hear: "De quel côté était la cloche ?", none: "Aucun", well: "Comment vous sentez-vous ?", over: "Retirez le casque. La suite est sur la page.",
    },
    link: "Tester d’abord ce casque", linkB: "Cela prend deux minutes, et rien n’est envoyé.",
    h: "Testez ce casque.", lede: "Deux minutes, cinq petites étapes. Le test vérifie ce qu’il faut à une séance : des mots lisibles, des boutons qui répondent, les deux bouts de la table, le son du bon côté et une image stable.", start: "Commencer le test", usual: "Plutôt jouer une séance",
    readyH: "Purna marche sur ce casque.", soH: "Purna marche ici, avec quelques points à savoir.", notH: "Pas encore prêt sur ce casque.",
    lines: {
      opened: { yes: "Il s’ouvre.", so: "Il s’ouvre, en laissant de côté quelques options." },
      read: { yes: "Les mots sont lisibles.", no: "Les mots se lisent mal. Nettoyez les verres, montez ou descendez un peu le casque, puis refaites le test." },
      press: { yes: "On peut appuyer.", so: "On appuie en regardant sans bouger.", no: "Rien n’a pu être pressé." },
      reach: { yes: "Toutes les lampes sont accessibles, d’un bout à l’autre de la table.", so: "Toutes les lampes sont accessibles, mais la tête a à peine tourné.", no: "Toutes les lampes n’ont pas pu être atteintes." },
      stand: { yes: "Les lampes sont posées sur la table.", no: "Les lampes ne sont pas posées sur la table. Recommencez, en regardant le milieu de la table quand vous appuyez." },
      surface: { yes: "Il trouve la table tout seul.", so: "Il ne trouve pas la table tout seul : le contour va où vous regardez." },
      sound: { yes: "La cloche s’entend, et du bon côté.", no: "La cloche n’a pas été entendue du bon côté. Vérifiez le volume, et que les deux haut-parleurs sont bien sur les oreilles." },
      pace: { yes: "L’image est stable.", so: "L’image est presque toujours stable.", no: "L’image saccade, et cela peut donner la nausée. Fermez tout le reste dans le casque et refaites le test." },
      track: { yes: "Il n’a jamais perdu la position de la tête.", so: "Il a perdu la position de la tête un instant.", no: "Il perd sans cesse la position de la tête. Mettez plus de lumière et dégagez ses caméras." },
      well: { yes: "C’était agréable.", no: "Ce n’était pas agréable. Ne l’utilisez pas encore pour vous entraîner." },
    }, skip: "Le test s’est arrêté plus tôt : certaines parties n’ont pas été vérifiées.",
    send: "Nous envoyer le rapport", sent: "Envoyé. Merci.", unsent: "L’envoi n’a pas marché. Copiez-le ou envoyez-le par e-mail.", copy: "Le copier", copied: "Copié", mail: "L’envoyer par e-mail", play: "Jouer une séance", again: "Refaire le test", details: "Tout ce qui a été mesuré", foot: "Il ne contient ni nom ni séance, et ne part d’ici que si vous l’envoyez.",
  },
  pt: {
    words: {
      see: "Dá para ler isto?", seeB: "E esta linha menor também?", yes: "Sim", notWell: "Não muito bem", no: "Não", reach: "Acenda estas três lamparinas.", reachB: "Uma está bem à esquerda, outra bem à direita.", skip: "Seguir sem isso",
      stand: "Elas estão apoiadas na mesa?", hear: "De que lado foi o sino?", none: "Nenhum", well: "Como você se sente?", over: "Tire o headset. O resto está na página.",
    },
    link: "Testar primeiro este headset", linkB: "Leva dois minutos, e nada é enviado.",
    h: "Teste este headset.", lede: "Dois minutos, cinco passos curtos. O teste confere o que uma rodada precisa: palavras que dão para ler, apertar, as duas pontas da mesa, som do lado certo e uma imagem estável.", start: "Começar o teste", usual: "Jogar uma rodada em vez disso",
    readyH: "A Purna funciona neste headset.", soH: "A Purna funciona aqui, com algumas coisas a saber.", notH: "Ainda não está pronto neste headset.",
    lines: {
      opened: { yes: "Ele abre.", so: "Ele abre, deixando alguns extras de fora." },
      read: { yes: "Dá para ler as palavras.", no: "Não dá para ler bem as palavras. Limpe as lentes, suba ou desça um pouco o headset e teste de novo." },
      press: { yes: "Dá para apertar.", so: "Dá para apertar olhando sem se mexer.", no: "Nada pôde ser apertado." },
      reach: { yes: "Dá para alcançar todas as lamparinas, de uma ponta da mesa à outra.", so: "Dá para alcançar todas as lamparinas, mas a cabeça quase não virou.", no: "Nem todas as lamparinas puderam ser alcançadas." },
      stand: { yes: "As lamparinas estão apoiadas na mesa.", no: "As lamparinas não estão apoiadas na mesa. Comece de novo e olhe para o meio da mesa ao apertar." },
      surface: { yes: "Ele encontra a mesa sozinho.", so: "Ele não encontra a mesa sozinho: o contorno vai para onde você olha." },
      sound: { yes: "Dá para ouvir o sino, e do lado certo.", no: "O sino não foi ouvido do lado certo. Confira o volume e se os dois alto-falantes estão sobre as orelhas." },
      pace: { yes: "A imagem é estável.", so: "A imagem é estável quase sempre.", no: "A imagem trava, e isso pode dar enjoo. Feche todo o resto no headset e teste de novo." },
      track: { yes: "Ele nunca perdeu a posição da cabeça.", so: "Ele perdeu a posição da cabeça por um momento.", no: "Ele vive perdendo a posição da cabeça. Acenda mais luz e deixe as câmeras livres." },
      well: { yes: "Foi confortável.", no: "Não foi confortável. Não pratique com ele ainda." },
    }, skip: "O teste terminou antes, então algumas partes ficaram sem conferir.",
    send: "Enviar o relatório para nós", sent: "Enviado. Obrigado.", unsent: "Não foi possível enviar. Copie ou mande por e-mail.", copy: "Copiar", copied: "Copiado", mail: "Mandar por e-mail", play: "Jogar uma rodada", again: "Testar de novo", details: "Tudo o que foi medido", foot: "Não há nomes nem rodadas nele, e ele só sai daqui se você enviar.",
  },
  hi: {
    words: {
      see: "क्या यह पढ़ा जा रहा है?", seeB: "और यह छोटी लाइन भी?", yes: "हाँ", notWell: "ठीक से नहीं", no: "नहीं", reach: "ये तीन दीये जलाइए।", reachB: "एक बिलकुल बाईं तरफ़ है, एक बिलकुल दाईं तरफ़।", skip: "इसके बिना आगे",
      stand: "क्या वे मेज़ पर रखे हैं?", hear: "घंटी किस तरफ़ से आई?", none: "कहीं से नहीं", well: "कैसा लग रहा है?", over: "हेडसेट उतार दीजिए। बाक़ी सब पेज पर है।",
    },
    link: "पहले इस हेडसेट की जाँच करें", linkB: "दो मिनट लगते हैं, और कुछ भी भेजा नहीं जाता।",
    h: "इस हेडसेट की जाँच कीजिए।", lede: "दो मिनट, पाँच छोटे क़दम। इसमें देखा जाता है कि राउंड के लिए सब ठीक है: शब्द पढ़े जाते हैं, दबाना चलता है, मेज़ के दोनों सिरे पहुँच में हैं, आवाज़ सही तरफ़ से आती है और तस्वीर टिकी रहती है।", start: "जाँच शुरू करें", usual: "इसकी जगह राउंड खेलें",
    readyH: "Purna इस हेडसेट पर चलता है।", soH: "Purna यहाँ चलता है, बस कुछ बातें जान लीजिए।", notH: "इस हेडसेट पर अभी तैयार नहीं।",
    lines: {
      opened: { yes: "यह खुलता है।", so: "यह खुलता है, कुछ अतिरिक्त चीज़ें छोड़कर।" },
      read: { yes: "शब्द पढ़े जाते हैं।", no: "शब्द ठीक से नहीं पढ़े जाते। लेंस साफ़ कीजिए, हेडसेट थोड़ा ऊपर या नीचे कीजिए, फिर जाँच दोहराइए।" },
      press: { yes: "दबाना चलता है।", so: "देखकर स्थिर रहने से दबता है।", no: "कुछ भी दबाया नहीं जा सका।" },
      reach: { yes: "मेज़ के एक सिरे से दूसरे तक हर दीये तक पहुँचा जा सकता है।", so: "हर दीये तक पहुँचा जा सकता है, पर सिर लगभग नहीं घूमा।", no: "हर दीये तक नहीं पहुँचा जा सका।" },
      stand: { yes: "दीये मेज़ पर रखे दिखते हैं।", no: "दीये मेज़ पर रखे नहीं दिखते। दोबारा शुरू कीजिए और दबाते समय मेज़ के बीच में देखिए।" },
      surface: { yes: "यह मेज़ ख़ुद ढूँढ लेता है।", so: "यह मेज़ ख़ुद नहीं ढूँढता: घेरा वहीं जाता है जहाँ आप देखते हैं।" },
      sound: { yes: "घंटी सुनाई देती है, सही तरफ़ से।", no: "घंटी सही तरफ़ से सुनाई नहीं दी। आवाज़ देखिए, और यह भी कि दोनों स्पीकर कानों पर हैं।" },
      pace: { yes: "तस्वीर टिकी रहती है।", so: "तस्वीर लगभग हमेशा टिकी रहती है।", no: "तस्वीर अटकती है, और इससे चक्कर आ सकता है। हेडसेट में बाक़ी सब बंद करके जाँच दोहराइए।" },
      track: { yes: "सिर की जगह कभी नहीं खोई।", so: "एक पल के लिए सिर की जगह खो गई।", no: "यह सिर की जगह बार-बार खो देता है। रोशनी बढ़ाइए और इसके कैमरे खुले रखिए।" },
      well: { yes: "अच्छा लगा।", no: "अच्छा नहीं लगा। अभी इससे अभ्यास मत कीजिए।" },
    }, skip: "जाँच पहले ही ख़त्म हो गई, इसलिए कुछ चीज़ें देखी नहीं गईं।",
    send: "हमें रिपोर्ट भेजें", sent: "भेज दी गई। शुक्रिया।", unsent: "रिपोर्ट नहीं गई। इसे कॉपी कीजिए या ईमेल से भेजिए।", copy: "कॉपी करें", copied: "कॉपी हो गई", mail: "ईमेल से भेजें", play: "राउंड खेलें", again: "फिर से जाँचें", details: "जो कुछ मापा गया", foot: "इसमें न कोई नाम है, न कोई राउंड, और यह तभी कहीं जाती है जब आप भेजें।",
  },
};
export const XR_TEST: Record<Lang, XrTestText> = { en, ...other };
