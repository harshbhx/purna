// Spanish: the family's page, the lines made from a round's numbers, and a round itself.
import type { Grammar } from "../i18n";
import type { PlayText } from "../play-text";
import type { Dict } from "./en";
import { plural, side, turnOf } from "./say";

export const family: Partial<Dict> = {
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
};

export const grammar: Grammar = {
  preset: { easy: "Fácil", standard: "Normal", hard: "Difícil" },
  lines: (s, right) => grammar.rows(s, right),
  rows: (s, right) => {
    const n = s.near, m = family.measures!, chips = n.fpChipLeft + n.fpChipRight;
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
};

export const play: Partial<PlayText> = {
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
};
