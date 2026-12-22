// Portuguese: the family's page, the lines made from a round's numbers, and a round itself.
import type { Grammar } from "../i18n";
import type { PlayText } from "../play-text";
import type { Dict } from "./en";
import { plural, side, turnOf } from "./say";

export const family: Partial<Dict> = {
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
};

export const grammar: Grammar = {
  preset: { easy: "Fácil", standard: "Normal", hard: "Difícil" },
  lines: (s, right) => grammar.rows(s, right),
  rows: (s, right) => {
    const n = s.near, m = family.measures!, chips = n.fpChipLeft + n.fpChipRight;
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
};

export const play: Partial<PlayText> = {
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
};
