// The words of a round (/play), in the visitor's language. Short on purpose: people who play may tire quickly, or find
// reading hard after a stroke. The settings are for therapists and stay in English, like the therapist's page.
import type { Lang } from "./lang";
import type { Side, Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { SessionJson } from "./types";

export interface PlayText {
  /** The table, for a screen reader. */
  table: string; whole: string; done: string; broken: (s: Side) => string;
  /** What to look for, for each thing that can stand on the table. */
  h: Record<Theme, string>; lede: string; ledeOther: string;
  /** The dock that changes what's on the table, and the side the round is about. */
  onTable: string; sideH: string; left: string; right: string;
  start: string; starting: string; sound: (s: Side) => string; care: string; careLink: string; settings: string;
  /** Before a round the therapist chose, and the way back to the usual one. */
  chosen: (level: string, seconds: number) => string; usual: string;
  ask: string; no: string; yes: string; skip: string;
  first: string; firstOther: string; lookL: string; lookR: string; pause: string; paused: string; pausedB: string; on: string; finish: string; rest: string;
  bell: (s: Side) => string; bellAhead: string; light: (s: Side) => string;
  /** Turning the view with the head, through the camera: the switch, what it does, and what's happening. `first`: the round's
   *  opening line when the head turns the view. */
  head: { turn: string; about: string; starting: string; finding: string; on: string; lost: string; denied: string; missing: string; failed: string; first: string; firstOther: string };
  feelH: string; fine: string; tired: string; dizzy: string; fineB: string; tiredB: string; dizzyB: string;
  see: string;
  result: (l: number, lt: number, r: number, rt: number) => string; all: string; none: string; simple: (n: number, all: boolean) => string;
  more: string; fewer: string;
  /** The search drawn on the table: its heading, and what the marks on it mean. */
  seeH: string; seeLine: string; seeMissed: string; replay: string; again: string; therapist: string; numbers: string; private: string;
  /** Sending the flower as a picture: the button, the line that goes with it, and what happened. */
  share: string; shareLine: (name: string | null) => string; shared: string;
  saveH: string; saveB: string; saveName: string; saveNamePh: string; save: string; saving: string; saveTo: (name: string) => string; saved: (name: string) => string; open: string; saveFail: string;
}

/** The one plain sentence a round comes to. */
export function sentenceOf(t: PlayText, s: SessionJson): string {
  const n = s.near, found = n.leftHits + n.rightHits, whole = n.leftTotal + n.rightTotal;
  if (s.settings.feedback === "simple") return t.simple(found, found === whole);
  return found === whole ? t.all : found === 0 ? t.none : t.result(n.leftHits, n.leftTotal, n.rightHits, n.rightTotal);
}

const side = <T,>(s: Side, left: T, right: T) => (s === "R" ? right : left);

const en: PlayText = {
    table: "The table. The left and right arrow keys look around, up and down pick a lamp, Enter lights it, and P pauses.",
    whole: "Whole", done: "Done", broken: (s) => `Broken on the ${side(s, "left", "right")}`,
    h: { lamps: "Find the whole lamps.", flowers: "Find the whole daisies.", cups: "Find the whole cups.", apples: "Find the whole apples.", biscuits: "Find the whole biscuits." },
    lede: "Light every whole lamp and leave the broken ones. Look on both sides of the table.", ledeOther: "Tap every whole one and leave the rest. Look on both sides of the table.",
    onTable: "On the table", sideH: "The side they miss", left: "Left", right: "Right",
    start: "Start", starting: "Getting the table ready…", sound: (s) => `Turn the sound on if you can. If you’re stuck, a bell rings from the ${side(s, "left", "right")}.`,
    care: "Practising after a stroke? Have someone sit with you.", careLink: "Read this first", settings: "Settings",
    chosen: (level, s) => `Your therapist chose this round: ${level}, with a hint after ${s} seconds.`, usual: "Play the usual round instead",
    ask: "One of these is whole. Tap it.", no: "That one has a piece missing. Try another one.", yes: "That’s it. Now find them all.", skip: "Skip",
    first: "Light every whole lamp. Drag to look around.", firstOther: "Tap every whole one. Drag to look around.",
    lookL: "Look left", lookR: "Look right", pause: "Pause", paused: "Paused", pausedB: "Take your time. Nothing counts down.", on: "Carry on", finish: "Finish here",
    rest: "You’ve been practising for about ten minutes. A short rest helps.",
    bell: (s) => `A bell rings from the ${side(s, "left", "right")}.`, bellAhead: "A bell rings from straight ahead.", light: (s) => `Light comes from the ${side(s, "left", "right")}.`,
    head: {
      turn: "Turn with your head", about: "The table follows your face. It uses the camera, and the picture never leaves this device.",
      starting: "Starting the camera…", finding: "Look straight at the screen.", on: "Turn your head. The table follows.",
      lost: "No face in view. Sit in front of the screen, or use the arrows.",
      denied: "The camera is blocked for this page. Allow it in the browser’s address bar, or use the arrows.",
      missing: "There’s no camera to use here. The arrows work just as well.", failed: "The camera didn’t start. The arrows work just as well.",
      first: "Light every whole lamp. Turn your head to look around.", firstOther: "Tap every whole one. Turn your head to look around.",
    },
    feelH: "How did that feel?", fine: "Fine", tired: "Tired", dizzy: "Dizzy",
    fineB: "Good.", tiredB: "Thanks for saying. Rest now. The next round stays at the same level.",
    dizzyB: "Stop for today, and sit or lie down until it passes. If it’s sudden or severe, or comes with weakness, numbness, trouble speaking or a drooping face, call your local emergency number now. These can be signs of a stroke.",
    result: (l, lt, r, rt) => `You found ${l} of ${lt} on the left and ${r} of ${rt} on the right.`, all: "You found them all, on both sides.", none: "Thank you for practising.",
    see: "See how it went", simple: (n, all) => (n === 0 ? "Thank you for practising today." : all ? `You found all ${n}. Well done.` : `You found ${n} today. Well done.`),
    more: "Next time there are more to find.", fewer: "Next time there are fewer to find.",
    seeH: "Where you looked", seeLine: "The line is your search, in order.", seeMissed: "The rings are the ones still waiting.", replay: "Play it back", again: "Another round", therapist: "Show a therapist", numbers: "All the numbers",
    private: "Nothing has left this browser.",
    share: "Send the flower", shareLine: (n) => (n ? `${n}’s flower from today’s round.` : "The flower from today’s round."), shared: "Saved as a picture.",
    saveH: "Keep this flower", saveB: "Make a private page for the whole family. Every round is saved there, on any phone, and you don’t need an account.", saveName: "What does the family call you?", saveNamePh: "Dad", save: "Make our page", saving: "Saving…",
    saveTo: (n) => `Keep it on ${n}’s page`, saved: (n) => `It’s on ${n}’s page.`, open: "Open the page", saveFail: "That didn’t save. Check your connection and try again.",
};
const other: Record<Exclude<Lang, "en">, Partial<PlayText>> = {
  es: {
    table: "La mesa. Las flechas izquierda y derecha miran alrededor, arriba y abajo eligen una lámpara, Intro la enciende y P hace una pausa.",
    whole: "Entero", done: "Hecho", broken: (s) => `Roto por la ${side(s, "izquierda", "derecha")}`,
    h: { lamps: "Encuentra las lámparas enteras.", flowers: "Encuentra los enteros.", cups: "Encuentra los enteros.", apples: "Encuentra los enteros.", biscuits: "Encuentra los enteros." },
    lede: "Enciende todas las lámparas enteras y deja las rotas. Mira a los dos lados de la mesa.", ledeOther: "Toca todos los enteros y deja los rotos. Mira a los dos lados de la mesa.",
    start: "Empezar", starting: "Preparando la mesa…", sound: (s) => `Activa el sonido si puedes. Si te atascas, suena una campana desde la ${side(s, "izquierda", "derecha")}.`,
    care: "¿Practicas después de un ictus? Que alguien se siente contigo.", careLink: "Lee esto antes (en inglés)", settings: "Ajustes",
    chosen: (level, s) => `Tu terapeuta eligió esta ronda: ${level}, con una pista a los ${s} segundos.`, usual: "Jugar la ronda habitual",
    ask: "Una de estas está entera. Tócala.", no: "A esa le falta un trozo. Prueba con otra.", yes: "Eso es. Ahora encuéntralas todas.", skip: "Saltar",
    first: "Enciende todas las lámparas enteras. Arrastra para mirar alrededor.", firstOther: "Toca todos los enteros. Arrastra para mirar alrededor.",
    lookL: "Mirar a la izquierda", lookR: "Mirar a la derecha", pause: "Pausa", paused: "En pausa", pausedB: "Tómate tu tiempo. No hay cuenta atrás.", on: "Seguir", finish: "Terminar aquí",
    rest: "Llevas unos diez minutos practicando. Un descanso corto ayuda.",
    bell: (s) => `Suena una campana desde la ${side(s, "izquierda", "derecha")}.`, bellAhead: "Suena una campana justo enfrente.", light: (s) => `Llega luz desde la ${side(s, "izquierda", "derecha")}.`,
    head: {
      turn: "Girar con la cabeza", about: "La mesa sigue tu cara. Usa la cámara, y la imagen nunca sale de este dispositivo.",
      starting: "Encendiendo la cámara…", finding: "Mira de frente a la pantalla.", on: "Gira la cabeza. La mesa te sigue.",
      lost: "No se ve ninguna cara. Siéntate frente a la pantalla o usa las flechas.",
      denied: "La cámara está bloqueada en esta página. Permítela en la barra de direcciones del navegador o usa las flechas.",
      missing: "Aquí no hay ninguna cámara. Con las flechas funciona igual de bien.", failed: "La cámara no se encendió. Con las flechas funciona igual de bien.",
      first: "Enciende todas las lámparas enteras. Gira la cabeza para mirar alrededor.", firstOther: "Toca todos los enteros. Gira la cabeza para mirar alrededor.",
    },
    feelH: "¿Qué tal te has sentido?", fine: "Bien", tired: "Con cansancio", dizzy: "Con mareo",
    fineB: "Muy bien.", tiredB: "Gracias por decirlo. Descansa ahora. La próxima ronda sigue en el mismo nivel.",
    dizzyB: "Para por hoy y siéntate o túmbate hasta que se pase. Si es repentino o fuerte, o viene con debilidad, entumecimiento, dificultad para hablar o la cara caída, llama ya a tu número local de emergencias. Pueden ser señales de un ictus.",
    result: (l, lt, r, rt) => `Has encontrado ${l} de ${lt} a la izquierda y ${r} de ${rt} a la derecha.`, all: "Lo has encontrado todo, a los dos lados.", none: "Gracias por practicar.",
    see: "Ver cómo fue", simple: (n, all) => (n === 0 ? "Gracias por practicar hoy." : all ? `Has encontrado los ${n}. Muy bien.` : `Hoy has encontrado ${n}. Muy bien.`),
    more: "La próxima vez habrá más que encontrar.", fewer: "La próxima vez habrá menos que encontrar.",
    seeLine: "La línea es tu búsqueda, en orden.", seeMissed: "Los anillos marcan lo que aún espera.", replay: "Verlo otra vez", again: "Jugar otra vez", therapist: "Enseñárselo a un terapeuta (en inglés)", numbers: "Todos los números",
    private: "Nada ha salido de este navegador.",
    saveH: "Guárdalo para tu familia", saveB: "Crea una página privada donde tu familia pueda seguir cada ronda, en cualquier teléfono. Sin cuenta.", saveName: "¿Cómo te llaman?", saveNamePh: "Papá", save: "Crear nuestra página", saving: "Guardando…",
    saveTo: (n) => `Guardar en la página de ${n}`, saved: (n) => `Guardado en la página de ${n}.`, open: "Abrir la página", saveFail: "No se guardó. Revisa tu conexión e inténtalo de nuevo.",
  },
  fr: {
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
  },
  pt: {
    table: "A mesa. As setas esquerda e direita olham em volta, para cima e para baixo escolhem uma lamparina, Enter acende e P pausa.",
    whole: "Inteiro", done: "Feito", broken: (s) => `Quebrado à ${side(s, "esquerda", "direita")}`,
    h: { lamps: "Encontre as lamparinas inteiras.", flowers: "Encontre os inteiros.", cups: "Encontre os inteiros.", apples: "Encontre os inteiros.", biscuits: "Encontre os inteiros." },
    lede: "Acenda todas as lamparinas inteiras e deixe as quebradas. Olhe dos dois lados da mesa.", ledeOther: "Toque em todos os inteiros e deixe os quebrados. Olhe dos dois lados da mesa.",
    start: "Começar", starting: "Preparando a mesa…", sound: (s) => `Ligue o som, se puder. Se travar, um sino toca do lado ${side(s, "esquerdo", "direito")}.`,
    care: "Está praticando depois de um AVC? Peça para alguém ficar com você.", careLink: "Leia isto antes (em inglês)", settings: "Ajustes",
    chosen: (level, s) => `Seu terapeuta escolheu esta rodada: ${level}, com uma dica após ${s} segundos.`, usual: "Jogar a rodada de sempre",
    ask: "Uma destas está inteira. Toque nela.", no: "Falta um pedaço nessa. Tente outra.", yes: "Isso mesmo. Agora encontre todas.", skip: "Pular",
    first: "Acenda todas as lamparinas inteiras. Arraste para olhar em volta.", firstOther: "Toque em todos os inteiros. Arraste para olhar em volta.",
    lookL: "Olhar para a esquerda", lookR: "Olhar para a direita", pause: "Pausar", paused: "Em pausa", pausedB: "Vá com calma. Não há contagem regressiva.", on: "Continuar", finish: "Terminar aqui",
    rest: "Você está praticando há uns dez minutos. Um descanso curto ajuda.",
    bell: (s) => `Um sino toca do lado ${side(s, "esquerdo", "direito")}.`, bellAhead: "Um sino toca bem à frente.", light: (s) => `A luz vem do lado ${side(s, "esquerdo", "direito")}.`,
    head: {
      turn: "Virar com a cabeça", about: "A mesa segue o seu rosto. Ela usa a câmera, e a imagem nunca sai deste aparelho.",
      starting: "Ligando a câmera…", finding: "Olhe de frente para a tela.", on: "Vire a cabeça. A mesa acompanha.",
      lost: "Nenhum rosto à vista. Sente-se em frente à tela ou use as setas.",
      denied: "A câmera está bloqueada nesta página. Permita na barra de endereço do navegador ou use as setas.",
      missing: "Não há câmera aqui. Com as setas funciona do mesmo jeito.", failed: "A câmera não ligou. Com as setas funciona do mesmo jeito.",
      first: "Acenda todas as lamparinas inteiras. Vire a cabeça para olhar em volta.", firstOther: "Toque em todos os inteiros. Vire a cabeça para olhar em volta.",
    },
    feelH: "Como você se sentiu?", fine: "Bem", tired: "Com cansaço", dizzy: "Com tontura",
    fineB: "Que bom.", tiredB: "Obrigado por contar. Descanse agora. A próxima rodada continua no mesmo nível.",
    dizzyB: "Pare por hoje e fique sentado ou deitado até passar. Se for repentino ou forte, ou vier com fraqueza, dormência, dificuldade para falar ou rosto caído, ligue agora para o número de emergência local. Podem ser sinais de AVC.",
    result: (l, lt, r, rt) => `Você encontrou ${l} de ${lt} à esquerda e ${r} de ${rt} à direita.`, all: "Você encontrou tudo, dos dois lados.", none: "Obrigado por praticar.",
    see: "Ver como foi", simple: (n, all) => (n === 0 ? "Obrigado por praticar hoje." : all ? `Você encontrou todos os ${n}. Muito bem.` : `Você encontrou ${n} hoje. Muito bem.`),
    more: "Na próxima vez, haverá mais para encontrar.", fewer: "Na próxima vez, haverá menos para encontrar.",
    seeLine: "A linha é a sua busca, em ordem.", seeMissed: "Os anéis mostram o que ainda espera.", replay: "Ver de novo", again: "Jogar de novo", therapist: "Mostrar a um terapeuta (em inglês)", numbers: "Todos os números",
    private: "Nada saiu deste navegador.",
    saveH: "Guarde para a sua família", saveB: "Crie uma página privada onde a família acompanha cada rodada, em qualquer celular. Sem conta.", saveName: "Como chamam você?", saveNamePh: "Papai", save: "Criar nossa página", saving: "Salvando…",
    saveTo: (n) => `Salvar na página de ${n}`, saved: (n) => `Salvo na página de ${n}.`, open: "Abrir a página", saveFail: "Não foi salvo. Confira sua conexão e tente de novo.",
  },
  hi: {
    table: "मेज़। बाएँ और दाएँ तीर से इधर-उधर देखिए, ऊपर और नीचे से दीया चुनिए, Enter से जलाइए और P से रोकिए।",
    whole: "साबुत", done: "हो गया", broken: (s) => `${side(s, "बाईं", "दाईं")} ओर से टूटा`,
    h: { lamps: "साबुत दीये ढूँढिए।", flowers: "साबुत वाले ढूँढिए।", cups: "साबुत वाले ढूँढिए।", apples: "साबुत वाले ढूँढिए।", biscuits: "साबुत वाले ढूँढिए।" },
    lede: "हर साबुत दीया जलाइए और टूटे हुए छोड़ दीजिए। मेज़ के दोनों तरफ़ देखिए।", ledeOther: "हर साबुत वाले को छुइए और टूटे हुए छोड़ दीजिए। मेज़ के दोनों तरफ़ देखिए।",
    start: "शुरू करें", starting: "मेज़ तैयार हो रही है…", sound: (s) => `हो सके तो आवाज़ चालू रखिए। अटक जाएँ तो ${side(s, "बाईं", "दाईं")} ओर से घंटी बजेगी।`,
    care: "स्ट्रोक के बाद अभ्यास कर रहे हैं? किसी को अपने साथ बैठाइए।", careLink: "पहले यह पढ़िए (अंग्रेज़ी में)", settings: "सेटिंग्स",
    chosen: (level, s) => `यह राउंड आपके थेरेपिस्ट ने चुना है: ${level}, ${s} सेकंड बाद संकेत।`, usual: "रोज़ वाला राउंड खेलें",
    ask: "इनमें से एक साबुत है। उसे छुइए।", no: "उसका एक टुकड़ा टूटा हुआ है। कोई दूसरा छूकर देखिए।", yes: "बिल्कुल सही। अब सारे ढूँढिए।", skip: "छोड़ें",
    first: "हर साबुत दीया जलाइए। इधर-उधर देखने के लिए खींचिए।", firstOther: "हर साबुत वाले को छुइए। इधर-उधर देखने के लिए खींचिए।",
    lookL: "बाईं ओर देखें", lookR: "दाईं ओर देखें", pause: "रोकें", paused: "रुका हुआ है", pausedB: "आराम से। कोई समय नहीं गिना जा रहा।", on: "आगे बढ़ें", finish: "यहीं ख़त्म करें",
    rest: "आप क़रीब दस मिनट से अभ्यास कर रहे हैं। थोड़ा आराम अच्छा रहेगा।",
    bell: (s) => `${side(s, "बाईं", "दाईं")} ओर से घंटी बजी।`, bellAhead: "ठीक सामने से घंटी बजी।", light: (s) => `${side(s, "बाईं", "दाईं")} ओर से रोशनी आ रही है।`,
    head: {
      turn: "सिर घुमाकर देखिए", about: "मेज़ आपके चेहरे के साथ घूमती है। इसमें कैमरा लगता है, और तस्वीर इस डिवाइस से कभी बाहर नहीं जाती।",
      starting: "कैमरा चालू हो रहा है…", finding: "सीधे स्क्रीन की ओर देखिए।", on: "सिर घुमाइए। मेज़ साथ घूमेगी।",
      lost: "चेहरा दिखाई नहीं दे रहा। स्क्रीन के सामने बैठिए, या तीरों से देखिए।",
      denied: "इस पेज के लिए कैमरा बंद है। ब्राउज़र के एड्रेस बार में अनुमति दीजिए, या तीरों से देखिए।",
      missing: "यहाँ कोई कैमरा नहीं है। तीरों से भी उतना ही अच्छा चलता है।", failed: "कैमरा चालू नहीं हुआ। तीरों से भी उतना ही अच्छा चलता है।",
      first: "हर साबुत दीया जलाइए। इधर-उधर देखने के लिए सिर घुमाइए।", firstOther: "हर साबुत वाले को छुइए। इधर-उधर देखने के लिए सिर घुमाइए।",
    },
    feelH: "कैसा लगा?", fine: "ठीक", tired: "थकान", dizzy: "चक्कर",
    fineB: "बहुत अच्छा।", tiredB: "बताने के लिए धन्यवाद। अब आराम कीजिए। अगला राउंड इसी स्तर पर रहेगा।",
    dizzyB: "आज के लिए रुक जाइए, और ठीक होने तक बैठे या लेटे रहिए। अगर चक्कर अचानक या तेज़ है, या साथ में कमज़ोरी, सुन्नपन, बोलने में दिक़्क़त या चेहरा लटकना है, तो अभी अपने यहाँ के आपातकालीन नंबर पर फ़ोन कीजिए। ये स्ट्रोक के लक्षण हो सकते हैं।",
    result: (l, lt, r, rt) => `आपको बाईं ओर ${lt} में से ${l} और दाईं ओर ${rt} में से ${r} मिले।`, all: "आपको दोनों तरफ़ सारे मिल गए।", none: "अभ्यास करने के लिए धन्यवाद।",
    see: "नतीजा देखें", simple: (n, all) => (n === 0 ? "आज अभ्यास करने के लिए धन्यवाद।" : all ? `आपको सभी ${n} मिल गए। बहुत अच्छा।` : `आज आपको ${n} मिले। बहुत अच्छा।`),
    more: "अगली बार ढूँढने के लिए ज़्यादा होंगे।", fewer: "अगली बार ढूँढने के लिए कम होंगे।",
    seeLine: "यह रेखा आपकी खोज है, क्रम से।", seeMissed: "घेरे वे हैं जो अब भी रुके हैं।", replay: "फिर से देखें", again: "फिर से खेलें", therapist: "थेरेपिस्ट को दिखाएँ (अंग्रेज़ी में)", numbers: "सारे आँकड़े",
    private: "इस ब्राउज़र से कुछ बाहर नहीं गया है।",
    saveH: "इसे परिवार के लिए रखिए", saveB: "एक निजी पेज बनाइए, जहाँ परिवार किसी भी फ़ोन पर हर राउंड देख सके। अकाउंट की ज़रूरत नहीं।", saveName: "वे आपको क्या बुलाते हैं?", saveNamePh: "पापा", save: "हमारा पेज बनाएँ", saving: "सेव हो रहा है…",
    saveTo: (n) => `${n} के पेज पर सेव करें`, saved: (n) => `${n} के पेज पर सेव हो गया।`, open: "पेज खोलें", saveFail: "सेव नहीं हुआ। अपना इंटरनेट देखें और फिर कोशिश करें।",
  },
};

export const PLAY: Record<Lang, PlayText> = { en, es: { ...en, ...other.es }, fr: { ...en, ...other.fr }, pt: { ...en, ...other.pt }, hi: { ...en, ...other.hi } };
