// Spanish: the family's page, the lines made from a round's numbers, and a round itself.
import type { Grammar } from "../i18n";
import type { AlongText } from "../along-text";
import type { PlayText } from "../play-text";
import type { XrTestText } from "../xr-test-text";
import type { XrText } from "../xr-text";
import type { Dict } from "./en";
import { plural, repeats, side, turnOf } from "./say";

/** "cuatro", for a number of days, rounds or questions. */
const DAYS = ["ningún", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete"];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** So many days a week. */
const often = (days: number) => (days === 7 ? "todos los días" : days === 1 ? "un día a la semana" : `${days} días a la semana`);

export const family: Dict = {
  // Found and missed, wherever a round is shown
  left: "Izquierda", right: "Derecha",
  ofN: (a, b) => `${a} de ${b}`,
  allFound: "Lo encontró todo, a los dos lados.",
  found: (l, lt, r, rt) => `Encontró ${l} de ${lt} a la izquierda y ${r} de ${rt} a la derecha.`,
  felt: (c) => (c === "fine" ? "Se sintió bien" : c === "tired" ? "Sintió cansancio" : "Sintió mareo"),
  measures: { sides: "Izquierda y derecha", chipped: "Cosas rotas que tocó", order: "Orden de búsqueda", head: "Giró para mirar" },
  notDiagnosis: "Es el resultado de una práctica, no un diagnóstico. Compártelo con tu terapeuta.",
  replayAria: (lit, mL, mR, cL, cR) => `La mesa vista desde arriba. Encontró ${lit}, y los números dicen en qué orden. Sin encontrar: ${mL} a la izquierda, ${mR} a la derecha. Cosas rotas que tocó: ${cL} con el hueco a la izquierda, ${cR} con el hueco a la derecha.`,
  replayLeft: "← Izquierda", replayRight: "Derecha →", replaySeat: "aquí se sienta",
  attentionAria: (leftPct) => ` La luz cálida sobre la mesa muestra hacia dónde tenía la cabeza: el ${leftPct}\u00a0% del tiempo, hacia la mitad izquierda.`,
  noSessions: "Todavía no hay rondas",
  trendAria: (n, l0, l1, r0, r1) => `En ${n} ${plural(n, "ronda", "rondas")}, lo encontrado a la izquierda pasó del ${l0} al ${l1}; a la derecha, del ${r0} al ${r1}.`,

  // The family's page: its frame
  yourPage: "Tu página",
  tabs: { today: "Hoy", rounds: "Rondas", therapist: "Terapeuta", family: "Familia" },
  start: "Empezar una ronda",
  practiceOf: (name) => `La práctica de ${name}`,
  example: "Ejemplo", exampleName: "Papá",
  exampleB: "Este papá es inventado, y sus rondas también. Para empezar tu propia página, haz una ronda y pulsa Guardar.",
  exampleLeave: "Tengo un código",
  away: { h: "Ahora mismo no podemos conectar con Purna", b: "Tu página está a salvo. Revisa tu conexión y vuelve a intentarlo.", again: "Volver a intentar" },
  signedOut: "Sesión cerrada en este dispositivo. Para volver, usa tu enlace de invitación. Si el dispositivo no es tuyo, borra también el historial del navegador: tu enlace puede seguir ahí.",
  deleted: "Todo está borrado. Para empezar de nuevo, haz una ronda y pulsa Guardar.",
  keyGone: "Este enlace de la familia ya no es válido. Pide a tu familia un enlace de invitación nuevo, o haz una ronda y pulsa Guardar para empezar otra página.",
  copyThis: "Copia esto:", copied: "Copiado",
  close: "Cerrar",
  invite: {
    h: (name) => `Este dispositivo ya tiene la página de ${name}`, hSome: "Este dispositivo ya tiene una página", hGone: "La página de este dispositivo ya no se abre",
    b: (name) => `El enlace que has abierto es de la página de ${name}.`, bSame: (name) => `El enlace que has abierto es de otra página que también se llama ${name}.`,
    stay: (name) => `Quedarme con la página de ${name}`, stayHere: "Quedarme con la que hay aquí", notNow: "Ahora no", open: (name) => `Abrir la página de ${name}`, other: "Abrir la otra página",
    forgets: "Si abres la otra página, este dispositivo olvida la que tiene. Para volver a ella, necesitas su invitación.",
    keeps: "Si abres la otra página, esta se queda en el dispositivo. Para volver a verla, cierra sesión en la otra.",
    deadH: "Ese enlace ya no funciona", deadB: "Pide uno nuevo. En este dispositivo no ha cambiado nada.",
  },
  shut: {
    h: "Tu página no se ha abierto", b: "La clave guardada en este dispositivo no la ha abierto. Puede ser un error nuestro, así que aquí no se ha borrado nada. Vuelve a intentarlo dentro de unos minutos.",
    gone: "¿Alguien de la familia ha borrado la página? Entonces deja que este dispositivo la olvide, junto con lo que aún quede aquí por enviar.", forget: "Olvidar esta página",
  },
  unkept: (family, show) => `Este navegador no recordará esta página. Antes de cerrarla, pulsa “${family}”, luego “${show}”, y envíate la invitación.`,

  // Today
  week: {
    h: "Esta semana",
    days: (n) => (n >= 7 ? "Práctica todos los días de la semana." : `${Up(DAYS[n])} ${plural(n, "día", "días")} de práctica esta semana.`),
    first: "El primer pétalo ya brilla.", fresh: "Una semana nueva.", none: "Esta semana aún no hay rondas.", never: "Aquí irá la primera ronda.",
    each: "Cada día con una ronda enciende un pétalo. Descansar también está bien.",
    before: (n) => `La semana pasada hubo ${DAYS[n]} ${plural(n, "día", "días")} de práctica. Descansar también está bien.`,
    few: "Con una ronda basta para volver a empezar, el día que les venga bien a los dos.",
    neverB: "Haz una, pulsa Guardar, y su flor aparecerá en esta página.",
    aria: (lit, today) => `${lit ? `Días con una ronda esta semana: ${lit}.` : "Esta semana aún no hay rondas."} Hoy es ${today}.`,
  },
  planSet: (level, delay) => `Su terapeuta eligió la próxima ronda: nivel ${level.toLowerCase()}, con una pista a los ${delay} s.`,
  planStands: (level, delay) => `Lo que eligió su terapeuta para todas las rondas: nivel ${level.toLowerCase()}, con una pista a los ${delay} s.`,
  planEased: "En una ronda hubo cansancio o mareo. Por eso, durante un día, las rondas son más fáciles que la que eligió su terapeuta.",
  planAside: "En una ronda hubo mareo, así que Purna elige las siguientes hasta que su terapeuta vuelva a elegir. Cuéntaselo.",
  amount: (minutes, days) => `Su terapeuta propone unos ${minutes} minutos, ${often(days)}.`,
  petals: "Un pétalo por cada cosa encontrada.", dashed: "Los de línea discontinua son lo que se le escapó.",
  latest: "La última ronda", firstRound: "La primera ronda", see: "Ver esta ronda",
  dizzy: "Si hay mareo, es mejor dejarlo por hoy. Si se repite, díselo a su terapeuta.",
  noticed: {
    h: { today: "¿Qué has notado hoy?", yesterday: "¿Qué notaste ayer?" },
    when: { today: "Hoy", yesterday: "Ayer", label: "Qué día" },
    b: "Toca lo que hayas visto. Purna no envía mensajes a nadie. Su terapeuta solo lo ve cuando abre tu página, así que, si es importante, llama por teléfono.", bNobody: "Toca lo que hayas visto. Purna no envía mensajes a nadie. Cuando compartas esta página, su terapeuta solo lo verá al abrirla, así que, si es importante, llama por teléfono.",
    own: "Son notas tuyas, no un examen.", pillsB: "No dobles la próxima dosis. Llama hoy a la farmacia o al médico.",
    kinds: { plate: "Dejó comida en un lado", bumped: "Chocó con algo o lo tiró", person: "No notó a alguien o algo en ese lado", dressing: "Una manga sin poner, o media cara sin lavar", reading: "Se saltó palabras al leer", pills: "Dejó pastillas sin tomar", none: "Nada" },
    none: { today: "Hoy, nada", yesterday: "Ayer, nada" },
    said: { saving: "Guardando…", saved: "Guardado.", kept: "Por ahora se queda en este dispositivo. Se enviará cuando vuelvas a tener conexión.", refused: "No se guardó, así que todo sigue como estaba. Inténtalo de nuevo.", example: "Esto es un ejemplo, así que no se guarda." },
    lately: "En las últimas dos semanas", days: (n) => `${n} ${plural(n, "día", "días")}`,
  },
  tip: { h: "Algo pequeño para hoy", another: "Otra idea" },
  steps: {
    h: "Primeros pasos", done: (n, of) => `Llevas ${n} de ${of}`, hide: "Ocultar esta lista", ticked: "hecho",
    round: "La primera ronda está guardada", roundB: "Su flor está en esta página.", roundYet: "Haz una ronda y guárdala", roundYetB: "Su flor aparecerá en esta página.",
    share: "Comparte con su terapeuta", shareB: "Un enlace, y no tiene que crear ninguna cuenta.",
    invite: "Invita a la familia", inviteB: "Hermanos, hermanas, quien eche una mano.",
    print: "Imprime la hoja de la nevera", printB: "Lo que ayuda, en una página, para quien venga de visita. Está en inglés.",
    remind: "Pon un recordatorio", remindB: "A la hora que te venga bien, en tu propio calendario.",
    home: "Pon Purna en la pantalla de inicio", homeB: "Un toque y abres tu página, como cualquier otra app.", homeSafari: "Safari olvida esta página tras una semana sin abrirla. Una app ahí, no.",
  },
  newNote: "Una nota de su terapeuta", allNotes: "Todas las notas",

  check: {
    h: "La revisión", b: "La misma clase de mesa cada vez, y sin campana, para poder comparar una con la siguiente. Quédate a su lado, pero no ayudes en esta.", start: "Empezar una revisión",
    first: "Un buen momento para la primera es después de unas cuantas rondas de práctica.", from: (day) => `La próxima merece la pena a partir del ${day}.`, due: "Ya toca la siguiente.",
    key: "Cada punto es una lámpara entera, de la punta izquierda de la mesa a la punta derecha. Las que brillan se encontraron.",
    chance: "Un cambio pequeño puede ser casualidad. Nadie sabe todavía cuánto varía una revisión por sí sola.",
    latest: "La última revisión", planned: "Su terapeuta pidió que la próxima ronda sea una revisión.", today: "También es buen momento para una revisión.",
  },
  // Rounds
  rounds: {
    h: "Rondas", since: (n, when) => (n === 1 ? "Una ronda por ahora." : `${n} rondas desde el ${when}.`),
    newest: (n, of, tab) => `Estas son las ${n} rondas más recientes de ${of}. Para tenerlas todas, descarga la página en “${tab}”.`,
    gardenH: "Cada ronda es una flor", gardenB: "Las más antiguas, primero. Abre una para ver la búsqueda.",
    next: "Próxima ronda", earlier: (n) => `Ver ${n} ${plural(n, "ronda anterior", "rondas anteriores")}`,
    of4: (n) => `${n} de 4 rondas antes de comparar`,
    of4B: "Una sola ronda puede salir bien o mal por casualidad. A partir de la cuarta, esta página dice si el lado que se le escapa está cambiando.",
    change: {
      all: (s) => `Lo encuentra todo a la ${side(s, "izquierda", "derecha")}, de la primera ronda a la última.`,
      same: (s) => `Todavía no hay un cambio claro a la ${side(s, "izquierda", "derecha")}.`,
      more: (s) => `Encuentra más a la ${side(s, "izquierda", "derecha")} que al principio.`,
      less: (s) => `Encuentra menos a la ${side(s, "izquierda", "derecha")} que al principio.`,
      alone: (s) => `Encuentra más a la ${side(s, "izquierda", "derecha")} sin pistas.`,
    },
    counts: (a, aOf, b, bOf, k) => `${a} de ${aOf} en las primeras ${DAYS[k]} rondas, ${b} de ${bOf} en las últimas ${DAYS[k]}.`,
    alone: (a, aOf, b, bOf, k) => `Sin pistas: ${a} de ${aOf} en las primeras ${DAYS[k]} rondas, ${b} de ${bOf} en las últimas ${DAYS[k]}.`,
    why: {
      all: () => "Cuando todo sale tan bien, no se puede ver un cambio, y tampoco significa que ya haya pasado. Una calle o una cocina con mucho movimiento piden mucho más que una mesa tranquila. Si puede conducir o quedarse a solas, lo sigue decidiendo el médico.",
      same: (name) => `Las rondas de ${name} suben y bajan por sí solas, así que Purna espera hasta que esté claro. Aquí solo se mira el lado que se le escapa. Si de repente se le escapan cosas también en el otro lado, llama ya al número de emergencias de tu país.`,
      more: (name) => `Es más que los altibajos normales de ${name}. Todavía no dice nada de su vida diaria.`,
      less: (name) => `Es más que los altibajos normales de ${name}. Díselo esta semana a su médico o a su terapeuta, aunque parezca cansancio. Si empezó de repente, o hay cualquier otra cosa nueva, llama ya al número de emergencias de tu país: puede ser un ictus.`,
    },
    mixed: "Solo se comparan rondas hechas de la misma manera.", mixedAt: (level) => `Aquí, las de nivel ${level.toLowerCase()}.`, turned: "Aquí solo cuentan las rondas de este lado.",
    chart: "Lo que encontró en cada ronda", missed: (s) => `${side(s, "Izquierda", "Derecha")}, el lado que se le escapa`,
    all: "Todo", half: "Mitad", none: "Nada",
    band: (name) => `Los altibajos normales de ${name}`,
    table: "Ver los números", noTable: "Ocultar los números", day: "Día",
  },
  round: {
    searchH: "La búsqueda", legend: "La línea es la búsqueda, en orden. Los círculos discontinuos son lo que se le escapó.", again: "Verla otra vez",
    getting: "Cargando la búsqueda…", failed: "No pudimos cargar esta búsqueda.", gone: "Alguien de la familia ha borrado esta ronda.",
    wentH: "Cómo fue", what: "Qué significa cada cosa",
    send: "Enviar la flor", line: (name) => `La flor de ${name}, de una ronda de práctica.`, notTest: "Una ronda de práctica, no un examen.", sent: "Guardada como imagen.",
    details: "Detalles para su terapeuta", earlier: "Ronda anterior", later: "Ronda siguiente",
    drop: "Borrar esta ronda", dropB: "Se borra para todos los que ven esta página, también para el terapeuta. No se puede deshacer.", dropNo: "No se pudo borrar. Revisa tu conexión e inténtalo de nuevo.",
  },

  // The therapist
  therapist: {
    h: "Incluye a su terapeuta",
    b: "Con un enlace, su terapeuta ve todas las rondas, lo que quedó sin encontrar y lo que tú notaste. No necesita una cuenta.",
    make: "Crear un enlace", making: "Creándolo…", works: "Puedes desactivarlo cuando quieras.",
    howLong: "¿Cuánto tiempo debe funcionar?", spans: ["Una semana", "Un mes", "Tres meses"], longer: "Un mes más", endedH: "Enlaces que ya no funcionan", endedOn: (when) => `Dejó de funcionar el ${when}`, again: "Que vuelva a funcionar",
    later: (until) => `Ahora funciona hasta el ${until}. Su terapeuta puede usar el enlace que ya tiene.`,
    ready: "Tu enlace está listo", readyB: (until) => `Que lo escanee en la consulta, o envíale el enlace. Funciona hasta el ${until}.`,
    qr: "Un código QR que abre el enlace para su terapeuta", copy: "Copiar el enlace", whatsapp: "WhatsApp", email: "Correo", more: "WhatsApp y más", paste: "Copiado. Ahora pégalo en WhatsApp.",
    line: (name, until) => `Aquí están las rondas de práctica de ${name} con Purna. El enlace funciona hasta el ${until}.`, subject: (name) => `La práctica de ${name} con Purna`,
    linksH: "Enlaces que funcionan ahora", until: (when) => `Funciona hasta el ${when}`, show: "Mostrar", stop: "Desactivar", another: "Crear otro",
    stopped: "Desactivado. Ese enlace ya no funciona.", elsewhere: "Creado en otro dispositivo",
    exampleB: "En tu propia página, aquí creas un enlace y lo envías, o dejas que lo escaneen en la consulta.", exampleSee: "Ver lo que ve su terapeuta",
    notesH: "Notas de su terapeuta", notesNone: "Cuando su terapeuta escriba una nota en tu enlace, aparecerá aquí.",
    askH: "Buenas preguntas para la próxima cita", askB: "Marca las que quieras hacer y cópialas.",
    ask: [
      "¿Es negligencia espacial (heminegligencia), un problema del campo visual o las dos cosas?",
      "¿En qué lado conviene poner las cosas, y cuándo?",
      "¿Cada cuánto conviene practicar, y durante cuánto tiempo?",
      "¿Es seguro que camine, cocine o tome las pastillas a solas?",
      "¿Cuándo le repetirán las pruebas?",
    ],
    askCopy: (n) => (n === 0 || n === 5 ? "Copiar las cinco" : n === 1 ? "Copiar una pregunta" : `Copiar ${DAYS[n]} preguntas`),
  },

  // The family
  family: {
    h: "Incluye a la familia",
    b: "Hermanos, hermanas, hijos, quien ayude a cuidar. Con la invitación se ve todo lo que hay aquí y se puede añadir más, así que envíala solo a gente de confianza.",
    show: "Mostrar la invitación", title: "Invitar a la familia", titleB: "Al abrir el enlace o escanear el código, esta página se abre también en su teléfono.",
    qr: "Un código QR que abre esta página en otro teléfono", copy: "Copiar la invitación", line: (name) => `Esta es la página donde seguimos la práctica de ${name}.`,
    remindH: "Un recordatorio a tu medida", remindB: "Elige los días y la hora. Queda en tu propio calendario y, al tocarlo, abre una ronda. Purna nunca te envía mensajes.",
    days: "Días", time: "Hora", add: "Añadir a mi calendario", pick: "Elige al menos un día.", added: "Tu archivo de calendario está listo. Ábrelo para añadir el recordatorio.",
    homeH: "Purna en tu pantalla de inicio", homeB: "Tu página y una ronda, a un toque. La ronda también funciona sin internet.", homeAdd: "Añadir", homeIos: "En Safari, toca Compartir y luego «Añadir a pantalla de inicio».",
    homeKeeps: "Safari olvida esta página tras siete días sin abrirla. La app de tu pantalla de inicio la conserva.", homeOwn: "Safari borra esta página tras siete días sin abrirla, con todas sus rondas. Una app en la pantalla de inicio guarda sus propias páginas. Así que descarga una copia de esta, añade Purna a la pantalla de inicio y abre allí la copia.",
    event: "Una ronda con Purna", eventB: "Unos diez minutos de práctica para el lado que se le escapa, cuando haya descansado.",
    dataH: "Todo lo que hay aquí es tuyo", dataB: "Descarga la página entera en un archivo. Se crea en este dispositivo.",
    csv: "Hoja de cálculo (CSV)", json: "Todos los detalles (JSON)", getting: (n, of) => `Cargando la ronda ${n} de ${of}…`, got: "Descargado.",
    deviceH: "Esta página", since: (name, when) => `Para ${name}, desde el ${when}`, look: "Claro u oscuro", language: "Idioma",
    exampleB: "En tu propia página, desde aquí invitas a la familia, lo descargas todo y lo borras cuando quieras.",
    diary: { head: ["Fecha", "Hora", "Qué", "Nivel", "Encontradas a la izquierda", "Total a la izquierda", "Encontradas a la derecha", "Total a la derecha", "Pistas", "Cómo se sintió", "En palabras"], round: "Ronda", noticed: "Lo que notaste", note: "Nota de su terapeuta" },
  },
  signOut: "Cerrar sesión en este dispositivo",
  signOutLoses: (n) => (n === 1 ? "Hay una ronda que aún no está en la página. Al cerrar sesión, se borra de este dispositivo." : `Hay ${n} rondas que aún no están en la página. Al cerrar sesión, se borran de este dispositivo.`),
  importLogger: "Añadir una ronda a mano", importTitle: "Añadir una ronda a mano",
  importHelp: "Para quienes prueban las gafas. Si una ronda no se pudo enviar, copia la línea que empieza por PURNA_SESSION en el Lens Studio Logger y pégala aquí.",
  sessionLine: "Línea de la sesión", importBtn: "Importar", imported: "Importada", alreadyHere: "Ya estaba aquí. No cambió nada.",
  notASession: "Eso no parece una sesión de Purna. Copia la línea completa que empieza por PURNA_SESSION.",
  // A page that's kept on this device and nowhere else
  own: {
    h: "Esta página está solo en este dispositivo", b: "Nada de esta página se envía, salvo que dejes que alguien siga una ronda en directo. Nadie puede abrirla en otro lugar y, si se borran los datos de este navegador, se pierde. Por eso, guarda una copia de vez en cuando.", copy: "Guardar una copia",
    therapistH: "Su terapeuta puede leerla aquí mismo", therapistB: "Déjale este dispositivo. Verá todas las rondas, lo que se quedó sin encontrar y lo que has notado, y podrá escribirte una nota o elegir la próxima ronda.", therapist: "Abrir la página del terapeuta",
    deleteHelp: "Borra de este dispositivo todas las rondas, las notas y lo que has notado. Nadie más las tiene, salvo que hayas guardado una copia. No se puede deshacer.",
    fromFile: "Viene del archivo que se abrió aquí.", fileAsk: "Si te sorprende, pregunta antes a su terapeuta.",
  },
  deleteAll: "Borrar todo", deleteTitle: "¿Borrar todo?",
  deleteHelp: "Borra todas las rondas, las notas, los enlaces y lo que has notado, para toda la familia. También desvincula las gafas o el visor. No se puede deshacer.",
  typeToConfirm: (name) => `Escribe “${name}” para confirmar`, cancel: "Cancelar",
};

const times = (n: number) => (n === 1 ? "una vez" : n === 2 ? "dos veces" : `${n} veces`);
/** Broken ones, pressed again. */
const touchedAgain = (broken: number, n: number) => `y ${plural(broken, "la", "las")} volvió a tocar ${times(n)}`;

export const grammar: Grammar = {
  preset: { easy: "Fácil", standard: "Normal", hard: "Difícil", dense: "Denso", challenge: "Reto" },
  lines: (s, right) => {
    const n = s.near, { back: found, again } = repeats(s), deg = turnOf(s, right), where = right ? "derecha" : "izquierda", gap = (k: number, at: string) => (k ? [`${k} con el hueco a la ${at}`] : []);
    const broken = [...gap(n.fpChipLeft, "izquierda"), ...gap(n.fpChipRight, "derecha"), ...(again ? [touchedAgain(n.fpChipLeft + n.fpChipRight, again)] : [])];
    const crossed = n.crossings ? `Se cruzó ${times(n.crossings)}` : "", back = found ? `${crossed ? "volvió" : "Volvió"} a ${found} que ya había encontrado` : "";
    return [
      { label: "Izquierda y derecha", value: `${n.leftHits} de ${n.leftTotal} a la izquierda, ${n.rightHits} de ${n.rightTotal} a la derecha` },
      { label: "Cosas rotas que tocó", value: broken.length ? broken.join(", ") : "Ninguna" },
      { label: "El recorrido", value: n.bestR === null ? "Muy corto para saberlo" : [crossed, back].filter(Boolean).join(" y ") || "No se cruzó nunca" },
      { label: "Giró para mirar", value: deg > 0 ? `Hasta ${deg}° a la ${where}` : `No giró a la ${where}` },
    ];
  },
  rows: (s, right) => {
    const n = s.near, { back, again } = repeats(s), m = family.measures, chips = n.fpChipLeft + n.fpChipRight, where = right ? "derecha" : "izquierda";
    return [
      { label: m.sides, value: `Izquierda ${n.leftHits}/${n.leftTotal}, derecha ${n.rightHits}/${n.rightTotal}` },
      { label: m.chipped, value: chips === 0 ? "Ninguna" : `Hueco a la izquierda: ${n.fpChipLeft}, hueco a la derecha: ${n.fpChipRight}${again ? `, ${touchedAgain(chips, again)}` : ""}` },
      { label: m.order, value: n.bestR === null ? "Muy pocas para saberlo" : `Orden ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "cruce", "cruces")}, ${back} ${plural(back, "repetida", "repetidas")}` },
      { label: m.head, value: turnOf(s, right) > 0 ? `Hasta ${turnOf(s, right)}° a la ${where}` : `No giró a la ${where}` },
    ];
  },
  extras: {
    bisect: "Mitad de las líneas", slips: "Posibles toques sin querer", rests: "Pausas", hand: "Mano que no se veía", felt: "Cómo se sintió",
    dev: (p) => (p === null ? "Ninguna línea marcada" : Math.round(Math.abs(p)) === 0 ? "En el centro" : `${Math.round(Math.abs(p))}\u00a0% a la ${p > 0 ? "derecha" : "izquierda"}`),
    slipN: (n) => `${n} ${plural(n, "cosa rota tocada", "cosas rotas tocadas")} justo después de la de al lado`,
    restN: (n, sec) => `${n} ${plural(n, "pausa", "pausas")}, ${sec} s`,
    handN: (n, sec) => `${n} ${plural(n, "vez", "veces")}. La ronda esperó ${sec} s.`,
  },
};

export const play: PlayText = {
  table: "La mesa. Con las flechas izquierda y derecha miras alrededor, con arriba y abajo eliges una lámpara, Enter la enciende y P hace una pausa.",
  whole: "Entera", done: "Encontrada", broken: (s) => `Le falta un trozo a la ${side(s, "izquierda", "derecha")}`,
  h: { lamps: "Encuentra las lámparas enteras.", flowers: "Encuentra las margaritas enteras.", cups: "Encuentra las tazas enteras.", apples: "Encuentra las manzanas enteras.", biscuits: "Encuentra las galletas enteras." },
  lede: "Enciende todas las lámparas enteras y deja las rotas. Mira a los dos lados de la mesa.", ledeOther: "Toca todas las enteras y deja las demás. Mira a los dos lados de la mesa.",
  onTable: "En la mesa", sideH: "¿Qué lado se pasa por alto?", sideB: "¿No lo sabes? Déjalo en Izquierda.", left: "Izquierda", right: "Derecha",
  sideOther: (s) => `Últimamente se ha pasado por alto más a la ${s === "R" ? "derecha" : "izquierda"} que a la ${s === "R" ? "izquierda" : "derecha"}. ¿Es ese el lado que se pasa por alto? Entonces elígelo aquí. Si empezó de repente, o hay cualquier otra cosa nueva, llama ya al número de emergencias de tu país: puede ser un ictus.`,
  start: "Empezar", starting: "Preparando la mesa…", sound: (s) => `Activa el sonido si puedes. Si te atascas, suena una campana desde la ${side(s, "izquierda", "derecha")}.`,
  care: "¿Practicas tras un ictus o derrame cerebral? Pregunta antes a tu terapeuta, y al médico si has tenido alguna convulsión o desmayo. Pídele a alguien que se quede contigo.", careLink: "Lee esto antes (en inglés)", settings: "Ajustes",
  chosen: (level, s) => `Tu terapeuta eligió esta ronda: nivel ${level.toLowerCase()}, con una pista a los ${s} segundos.`, eased: "Has sentido cansancio o mareo, así que esta ronda es más fácil que la que eligió tu terapeuta.", usual: "Hacer la ronda de siempre",
  ask: "Una de estas está entera. Tócala.", no: "A esa le falta un trozo. Prueba con otra.", yes: "Eso es. Ahora encuéntralas todas.", skip: "Saltar",
  first: "Enciende todas las lámparas enteras. Arrastra para mirar alrededor.", firstOther: "Toca todas las enteras. Arrastra para mirar alrededor.",
  lookL: "Mirar a la izquierda", lookR: "Mirar a la derecha", pause: "Pausa", paused: "En pausa", pausedB: "Tómate tu tiempo. La ronda te espera.", leave: "Deja las rotas.", leaveOther: "Deja las demás.", on: "Seguir", end: "Terminar", finish: "Terminar aquí",
  ended: "Aquí termina esta ronda. Muy bien.",
  rest: "Llevas unos diez minutos practicando. Un descanso corto ayuda.",
  bell: (s) => `Suena una campana desde la ${side(s, "izquierda", "derecha")}.`, bellAhead: "Suena una campana justo enfrente.", light: (s) => `Llega luz desde la ${side(s, "izquierda", "derecha")}.`,
  head: {
    turn: "Girar con la cabeza", about: "La mesa sigue tu cara. Usa la cámara, y la imagen nunca sale de este dispositivo.",
    starting: "Encendiendo la cámara…", finding: "Mira de frente a la pantalla.", on: "Gira la cabeza. La mesa te sigue.",
    lost: "No se ve ninguna cara. Siéntate frente a la pantalla, o usa las flechas.",
    denied: "La cámara está bloqueada en esta página. Permítela en la barra de direcciones del navegador, o usa las flechas.",
    missing: "Aquí no hay ninguna cámara. Con las flechas funciona igual de bien.", failed: "La cámara no se encendió. Con las flechas funciona igual de bien.",
    dark: "Con esta luz la cámara no te ve la cara. Siéntate de cara a la lámpara o a la ventana, o usa las flechas.",
    asked: "La cámara necesita tu permiso. Actívalo otra vez y pulsa Permitir, o usa las flechas.",
    busy: "Otra aplicación está usando la cámara. Ciérrala y actívalo otra vez, o usa las flechas.",
    inside: "La cámara no funciona dentro de esta aplicación. Abre esta página en Chrome o Safari, o usa las flechas.",
    first: "Enciende todas las lámparas enteras. Gira la cabeza para mirar alrededor.", firstOther: "Toca todas las enteras. Gira la cabeza para mirar alrededor.",
  },
  follow: {
    table: "Las cosas cruzan la mesa flotando. Cuando una brille, pulsa Enter. P hace una pausa.",
    first: "Primero, un calentamiento.", rule: "Sigue con la mirada la que brilla, y tócala.", go: "Bien. Ahora mira adónde va.", done: "El calentamiento ha terminado.",
    stop: "Parar", off: "El calentamiento queda desactivado. Pregunten al terapeuta antes de volver a activarlo.",
  },
  feelH: "¿Cómo te has sentido en esta ronda?", fine: "Bien", tired: "Con cansancio", dizzy: "Con mareo",
  fineB: "Muy bien.", tiredB: "Gracias por decirlo. Ahora descansa. La próxima ronda será del mismo nivel.",
  dizzyB: "Déjalo por hoy, y siéntate o recuéstate hasta que se pase. Si el mareo es repentino o fuerte, o viene con debilidad, adormecimiento, la cara torcida o problemas para hablar, llama ya al número de emergencias de tu país. Pueden ser señales de un ictus o derrame cerebral.",
  result: (l, lt, r, rt) => `Has encontrado ${l} de ${lt} a la izquierda y ${r} de ${rt} a la derecha.`, all: "Lo has encontrado todo, a los dos lados.", none: "Gracias por practicar.",
  oneSide: (s, n) => `Has encontrado ${n} a la ${side(s, "izquierda", "derecha")}. La ${side(s, "derecha", "izquierda")} todavía espera.`,
  petals: "Un pétalo por cada cosa encontrada.", dashed: "Los de línea discontinua todavía esperan.",
  hear: "Léemelo", hush: "Dejar de leer", aloud: "Leer en voz alta", heard: (s, n, of) => `A la ${side(s, "izquierda", "derecha")}, ${n} de ${of}.`, well: "Muy bien.",
  see: "Ver cómo fue", simple: (n, all) => (n === 0 ? "Gracias por practicar hoy." : all ? `Has encontrado las ${n}. Muy bien.` : `Hoy has encontrado ${n}. Muy bien.`),
  more: "La próxima vez habrá más por encontrar.", fewer: "La próxima vez habrá menos por encontrar.",
  seeH: "Dónde miraste", seeLine: "La línea es tu búsqueda, en orden.", seeMissed: "Los círculos son lo que todavía espera.", replay: "Verla otra vez", again: "Otra ronda", therapist: "Mostrar a un terapeuta", numbers: "Todos los números",
  private: "Nada ha salido de este navegador.",
  share: "Enviar la flor", shareLine: (n) => (n ? `La flor de ${n}, de la ronda de hoy.` : "La flor de la ronda de hoy."), shared: "Guardada como imagen.",
  check: {
    h: "Es hora de una revisión.", lede: "Enciende todas las lámparas enteras, como siempre. Esta vez no suena ninguna campana. Pulsa Listo cuando creas que las has encontrado todas.",
    beside: "¿Acompañas a alguien? Deja que haga esta sin ayuda, para poder compararla con la anterior.",
    start: "Empezar la revisión", asked: "Tu terapeuta pidió esta revisión.", usual: "Hacer la ronda de siempre",
    first: "Enciende todas las lámparas enteras. Pulsa Listo cuando termines.", done: "Listo",
    before: (day, l, lt, r, rt) => `La revisión del ${day}: ${l} de ${lt} a la izquierda y ${r} de ${rt} a la derecha.`,
    chance: "Un cambio pequeño puede ser casualidad.", alone: "La próxima revisión se podrá comparar con esta. Dos semanas es un buen intervalo.",
  },
  saveH: "Guarda esta flor", saveRound: "Guarda esta ronda", saveB: "Guárdala en una página privada para la familia, sin cuenta. La flor de mañana irá a su lado.", saveName: "¿Quién hizo la ronda?", keep: "Guardar", saveNameEx: "Por ejemplo, Papá", save: "Guardar y crear nuestra página", saving: "Guardando…",
  saveTo: (n) => `Guardar en la página de ${n}`, saved: (n) => `Ya está en la página de ${n}.`, kept: (n) => (n ? `Por ahora se queda en este dispositivo. Irá a la página de ${n} cuando vuelvas a tener conexión.` : "Por ahora se queda en este dispositivo. Irá a la página de la familia cuando vuelvas a tener conexión."), open: "Abrir la página", saveFail: "No se guardó. Revisa tu conexión e inténtalo de nuevo.",
  shut: "La página de este dispositivo no se ha abierto. Vuelve a intentarlo en un momento. O guarda esto en una página nueva: entonces este dispositivo olvidará la anterior.", retry: "Volver a intentar",
  only: "Solo en este dispositivo", onlyB: "Crea una página solo en este dispositivo. No se envía nada, nadie puede abrirla en otro lugar y, si se borran los datos de este navegador, se pierde.", onlySafari: "Safari también la borra tras siete días sin abrirla. En la página te decimos cómo conservarla.", onlyNo: "Este navegador no guarda nada. Abre Purna en una ventana normal o desactiva «Solo en este dispositivo».",
  goes: "Va al servidor de Purna, quizá en otro país. Guárdala solo si quien hizo la ronda está de acuerdo.", goesMore: "Privacidad",
  unsaved: (n) => (n === 1 ? "Hay una ronda sin guardar." : `Hay ${n} rondas sin guardar.`),
  minutes: (n) => `${n} ${plural(n, "minuto", "minutos")} hoy. Purna propone unos diez, la mayoría de los días.`, minutesSet: (n, minutes, days) => `${n} ${plural(n, "minuto", "minutos")} hoy. Tu terapeuta propone unos ${minutes}, ${often(days)}.`, firstDay: "Para un primer día, con una ronda basta.", enough: "Por hoy es suficiente",
  next: { h: "¿Cuándo es la próxima?", at: "Mañana a las", other: "Otro día", google: "Se abre Google Calendar, ya relleno. Google recibe la hora, nunca un nombre ni un resultado." },
  goAlong: "Si continúas, las próximas rondas también se guardan ahí.",
  whose: (n) => `¿Esta ronda es de ${n}?`, trying: "No, solo estaba probando", leftOut: (n) => `No se guarda en la página de ${n}.`,
  slip: "Me equivoqué de botón",
};

/** Seguir una ronda en directo. */
export const along: AlongText = {
  open: "Que alguien lo siga en directo", h: "Seguir en directo", lede: (host) => `En otro teléfono o dispositivo, abre ${host}/along y escribe estas letras.`,
  making: "Pidiendo tus letras…", failed: "Las letras no han llegado. Esta parte necesita internet.", retry: "Probar otra vez", over: "Ya nadie puede mirar. Compártelo otra vez para tener letras nuevas.",
  letters: (s) => `Tus letras: ${s}`, scan: "O escanea esto.", copy: "Copiar el enlace", copied: "Copiado", stop: "Dejar de compartir",
  plain: "Quien tenga estas letras ve la mesa y hacia dónde miras. Puede pausar la ronda y terminarla. No se guarda nada.",
  watching: (n) => (n === 0 ? "Todavía no mira nadie." : n === 1 ? "1 persona está mirando." : `${n} personas están mirando.`),
  sign: (n) => `${n} mirando`,
  did: { pause: "Quien está mirando ha pulsado Pausa.", go: "Quien está mirando ha pulsado Seguir.", finish: "Quien está mirando ha terminado la ronda." },
  enterH: "Mira una ronda mientras ocurre", enterB: "Pide sus seis letras a quien hace la ronda.", beside: "¿No estás en la misma habitación? Asegúrate de que alguien esté a su lado.", field: "Las seis letras", watch: "Mirar",
  short: "Hacen falta las seis letras. Pídele que mire a los dos lados.",
  is: {
    opening: "Abriendo…", away: "Se ha cortado su conexión. La ronda continúa de todos modos.", lost: "Aquí no hay conexión. Probando otra vez…",
    unknown: "Nadie comparte una ronda con estas letras. Revísalas o pide otras.", full: "Ya hay cinco personas mirando.", often: "Ahora mismo ha habido muchos intentos desde tu conexión a internet. Espera un minuto y prueba otra vez.", over: "Aquí termina. No se ha guardado nada.",
  },
  another: "Escribir otras letras",
  now: { ready: "Preparándose", learn: "Aprendiendo qué hay que buscar", round: "Buscando", paused: "En pausa", feel: "Diciendo cómo se ha sentido", flower: "Mirando la flor", rest: "Descansando dos minutos" },
  readyB: "La mesa aparece aquí cuando empieza la ronda.",
  found: (n, of) => `${n} de ${of}`,
  unlooked: { left: "Todavía no ha mirado el extremo izquierdo.", right: "Todavía no ha mirado el extremo derecho.", both: "Todavía no ha mirado ninguno de los dos extremos.", none: "Ya ha mirado toda la mesa." },
  bell: (s) => (s === "C" ? "Sonó la campana, justo delante." : `Sonó la campana, a la ${side(s, "izquierda", "derecha")}.`), light: (s) => `Se encendió una luz, a la ${side(s, "izquierda", "derecha")}.`, broken: "Ha tocado una rota.",
  bright: "Claro: lo que tiene delante", dark: "Oscuro: lo que aún no ha mirado", ring: "Aro: aún por encontrar",
  check: "Esta ronda sirve para medir y no tiene campana. Deja que la termine sin ayuda.",
  well: "¿Te parece que la persona está bien? Mucha gente no dice que se encuentra mal. Si está pálida, suda, o se frota los ojos o el cuello, es mejor dejarlo por hoy, y que alguien se quede a su lado. Si no se le pasa en unos minutos, le duele el pecho o parece confundida, quien esté con ella debe llamar al número de emergencias.",
};

/** A sitting in a headset. */
export const xr: XrText = {
  onTable: "En tu propia mesa.", inRoom: "En una mesa, en una sala tranquila.",
  light: "Enciende cada lámpara entera y deja las rotas.", lightOther: "Elige cada objeto entero y deja los rotos.",
  start: "Empezar en el visor", opening: "Abriendo el visor…",
  awayH: "Purna para visores", awayB: "Abre esta página en el navegador de tu visor: purna.byharsh.cv/xr. No hay nada que instalar.",
  awayWorn: "El navegador de este visor no puede abrirlo. Actualiza el visor, o abre esta página en otro de sus navegadores. También puedes jugar en esta pantalla.", screen: "Jugar en esta pantalla", devices: "¿Qué visores, y cuándo?", send: "Enviarla a un Meta Quest",
  testing: "Todavía estamos probando esta versión. Funciona en visores simulados, y le falta la primera prueba en uno real.",
  closed: "El visor se cerró antes de empezar la ronda. Pulsa Empezar para probar otra vez.", cut: "Esa revisión quedó a medias, así que no cuenta. Pulsa Empezar para probar otra vez.", failed: "El visor no se abrió. Comprueba que esta página esté abierta en el navegador del propio visor y prueba otra vez.",
  blocked: "El visor no se abrió. Si alguien pulsó Bloquear, da permiso a esta página en los ajustes del navegador y pulsa Empezar otra vez.", refused: "El visor pidió permiso y no lo obtuvo. Pulsa Empezar otra vez y elige Permitir.", tryRoom: "Empezar en la sala virtual", viewer: "Empezar en un visor de cartón",
  set: "¿Dónde está tu mesa?", setPinch: "Mírala y pellizca.", setPull: "Mírala y aprieta el gatillo.", setOutline: "Pellizca cuando el contorno esté sobre ella.", setOutlinePull: "Aprieta el gatillo cuando el contorno esté sobre ella.",
  setHold: "Mírala sin moverte.", setRaise: "Levanta una mano y pellizca. O mírala sin moverte.", startHold: "Mira «Empezar» sin moverte.", startRaise: "Levanta una mano y pellizca «Empezar». O míralo sin moverte.",
  setDown: "Primero, mira hacia abajo, a tu mesa.", move: "Mover la mesa",
  below: "La mesa está más abajo. Mira hacia abajo o incorpórate un poco.",
  choose: "¿Qué ponemos hoy en la mesa?", theirs: "Tu terapeuta eligió esta ronda.", go: "Empezar", miss: "Se le escapa",
  whole: "Busca las enteras.", broken: "Deja las rotas.", ok: "Entendido",
  tryPinch: "Prueba: pellizca la que está entera.", tryPull: "Prueba: apunta a la que está entera y aprieta el gatillo.", tryHold: "Prueba: mira la que está entera sin moverte.",
  pinch: "Pellizca cada una. Deja las rotas.", pinchOther: "Pellizca cada una. Deja las rotas.",
  pull: "Apunta a cada una y aprieta el gatillo.", pullOther: "Apunta a cada una y aprieta el gatillo.",
  hold: "Mira cada una sin moverte.", holdOther: "Mira cada una sin moverte.", end: "Terminar",
  good: "Bien", stop: "Quítate el visor y apóyate en el respaldo.", stopB: "Primero, descansa.", rise: "Quédate en la silla dos minutos.", riseB: "Después, levántate despacio.",
  enough: "Listo", thanks: "Gracias por decirlo. Ahora descansa.", rest: "Ya van diez minutos. Hora de descansar.", raise: "Levanta la mano para que el visor la vea.",
  phone: {
    seek: "Mueve el teléfono despacio de un lado a otro.", seekB: "Si la habitación está oscura, enciende una luz.",
    away: "Este teléfono no puede poner las lámparas en tu propia mesa. La misma ronda funciona en su pantalla.",
    other: "Este navegador no puede abrir la cámara. Abre esta página en Chrome, o juega en esta pantalla.",
    tryPinch: "Prueba: toca la que está entera.",
    start: "Empezar con la cámara", opening: "Abriendo la cámara…", testing: "Todavía estamos probando esta versión. Funciona en un simulador, y le falta la primera prueba en un teléfono real.",
    setPinch: "Apunta con el teléfono y toca.", pinch: "Toca cada una. Deja las rotas.", pinchOther: "Toca cada una. Deja las rotas.",
    stop: "Deja el teléfono y apóyate en el respaldo.",
    closed: "La cámara se cerró antes de empezar la ronda. Pulsa Empezar para probar otra vez.", failed: "La cámara no se abrió. Comprueba que esta página tenga permiso para usarla y prueba otra vez.",
    blocked: "La cámara no se abrió. Si alguien pulsó Bloquear, dale permiso en los ajustes del navegador y pulsa Empezar otra vez.", refused: "No se permitió usar la cámara. Pulsa Empezar otra vez y elige Permitir.",
  },
  dark: "La imagen se fue un momento. La ronda esperó.", lost: "Se perdió la imagen en mitad de una ronda, así que esa no cuenta. Puedes empezar otra vez.",
  notYet: "Nadie con negligencia debería ponerse todavía un visor con Purna. Si lo estás probando, que alguien se siente contigo.",
  inside: "Ahora, en el visor", count: (f, w) => `${f} de ${w} encontrados`, also: (n) => (n === 1 ? "También se guarda la ronda anterior." : `También se guardan las ${n} rondas anteriores.`),
};

/** The test of the headset itself. */
export const xrTest: XrTestText = {
  words: {
    see: "¿Puedes leer esto?", seeB: "¿Y también esta línea más pequeña?", yes: "Sí", notWell: "No muy bien", no: "No", reach: "Enciende estas tres lámparas.", reachB: "Una está muy a la izquierda y otra muy a la derecha.", skip: "Seguir sin eso",
    stand: "¿Están apoyadas en la mesa?", hear: "¿De qué lado sonó la campana?", none: "De ninguno", well: "¿Cómo te sientes?", over: "Quítate el visor. Lo demás está en la página.",
  },
  link: "Primero, probar este visor", linkB: "Son dos minutos y no se envía nada.",
  h: "Prueba este visor.", lede: "Dos minutos, cinco pasos cortos. Comprueba lo que necesita una ronda: palabras que se lean, pulsar, los dos extremos de la mesa, el sonido del lado correcto y una imagen estable.", start: "Empezar la prueba", usual: "Mejor hacer una ronda",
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
};
