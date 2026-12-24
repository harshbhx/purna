// Portuguese: the family's page, the lines made from a round's numbers, and a round itself.
import type { Grammar } from "../i18n";
import type { AlongText } from "../along-text";
import type { PlayText } from "../play-text";
import type { XrTestText } from "../xr-test-text";
import type { XrText } from "../xr-text";
import type { Dict } from "./en";
import { plural, repeats, side, turnOf } from "./say";

/** "quatro": for days (dois dias), and for rounds and questions (duas rodadas). */
const DAYS = ["nenhum", "um", "dois", "três", "quatro", "cinco", "seis", "sete"];
const ROUNDS = ["nenhuma", "uma", "duas", ...DAYS.slice(3)];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** So many days a week. */
const often = (days: number) => (days === 7 ? "todos os dias" : days === 1 ? "um dia por semana" : `${days} dias por semana`);

export const family: Dict = {
  // Found and missed, wherever a round is shown
  left: "Esquerda", right: "Direita",
  ofN: (a, b) => `${a} de ${b}`,
  allFound: "Encontrou tudo, dos dois lados.",
  found: (l, lt, r, rt) => `Encontrou ${l} de ${lt} à esquerda e ${r} de ${rt} à direita.`,
  felt: (c) => (c === "fine" ? "Sentiu-se bem" : c === "tired" ? "Sentiu cansaço" : "Sentiu tontura"),
  measures: { sides: "Esquerda e direita", chipped: "Coisas quebradas que tocou", order: "Ordem da busca", head: "Virou para olhar" },
  notDiagnosis: "É o resultado de uma prática, não um diagnóstico. Compartilhe com o seu terapeuta.",
  replayAria: (lit, mL, mR, cL, cR) => `A mesa vista de cima. Encontrou ${lit}, e os números dizem em que ordem. Sem encontrar: ${mL} à esquerda, ${mR} à direita. Coisas quebradas que tocou: ${cL} com o pedaço faltando à esquerda, ${cR} com o pedaço faltando à direita.`,
  replayLeft: "← Esquerda", replayRight: "Direita →", replaySeat: "a pessoa senta aqui",
  attentionAria: (leftPct) => ` A luz quente sobre a mesa mostra para onde a cabeça estava virada: ${leftPct}% do tempo, para a metade esquerda.`,
  noSessions: "Ainda não há rodadas",
  trendAria: (n, l0, l1, r0, r1) => `Em ${n} ${plural(n, "rodada", "rodadas")}, o que foi encontrado à esquerda passou de ${l0} para ${l1}; à direita, de ${r0} para ${r1}.`,

  // The family's page: its frame
  yourPage: "Sua página",
  tabs: { today: "Hoje", rounds: "Rodadas", therapist: "Terapeuta", family: "Família" },
  start: "Começar uma rodada",
  practiceOf: (name) => `A prática de ${name}`,
  example: "Exemplo", exampleName: "Papai",
  exampleB: "Este pai é inventado, e as rodadas dele também. Para começar a sua própria página, faça uma rodada e toque em Salvar.",
  exampleLeave: "Tenho um código",
  away: { h: "Não conseguimos falar com o Purna agora", b: "Sua página está segura. Confira sua conexão e tente de novo.", again: "Tentar de novo" },
  signedOut: "Você saiu neste aparelho. Para voltar, use o seu link de convite. Se o aparelho não é seu, apague também o histórico do navegador: o seu link ainda pode estar lá.",
  deleted: "Tudo foi apagado. Para começar de novo, faça uma rodada e toque em Salvar.",
  keyGone: "Este link da família não vale mais. Peça à família um novo link de convite, ou faça uma rodada e toque em Salvar para começar outra página.",
  copyThis: "Copie isto:", copied: "Copiado",
  close: "Fechar",
  invite: {
    h: (name) => `Este aparelho já tem a página de ${name}`, hSome: "Este aparelho já tem uma página", hGone: "A página deste aparelho não abre mais",
    b: (name) => `O link que você abriu é da página de ${name}.`, bSame: (name) => `O link que você abriu é de outra página, que também se chama ${name}.`,
    stay: (name) => `Ficar com a página de ${name}`, stayHere: "Ficar com a que está aqui", notNow: "Agora não", open: (name) => `Abrir a página de ${name}`, other: "Abrir a outra página",
    forgets: "Se você abrir a outra página, este aparelho esquece a que ele tem. Para voltar a ela, você vai precisar do convite dela.",
    keeps: "Se você abrir a outra página, esta continua no aparelho. Para ver esta de novo, saia da outra.",
    deadH: "Esse link não funciona mais", deadB: "Peça um novo. Nada mudou neste aparelho.",
  },
  shut: {
    h: "Sua página não abriu", b: "A chave guardada neste aparelho não abriu a página. Pode ser um erro nosso, então nada foi apagado aqui. Tente de novo daqui a alguns minutos.",
    gone: "Alguém da família apagou a página? Então deixe este aparelho esquecer dela, junto com o que ainda está aqui para enviar.", forget: "Esquecer esta página",
  },
  unkept: (family, show) => `Este navegador não vai lembrar desta página. Antes de fechá-la, toque em “${family}”, depois em “${show}”, e mande o convite para você.`,

  // Today
  week: {
    h: "Esta semana",
    days: (n) => (n >= 7 ? "Prática todos os dias da semana." : `${Up(DAYS[n])} ${plural(n, "dia", "dias")} de prática nesta semana.`),
    first: "A primeira pétala já brilha.", fresh: "Uma semana nova.", none: "Nenhuma rodada ainda nesta semana.", never: "A primeira rodada vai aparecer aqui.",
    each: "Cada dia com uma rodada acende uma pétala. Descansar também vale.",
    before: (n) => `A semana passada teve ${DAYS[n]} ${plural(n, "dia", "dias")} de prática. Descansar também vale.`,
    few: "Uma rodada já basta para recomeçar, num dia bom para vocês dois.",
    neverB: "Faça uma, toque em Salvar, e a flor dela aparece nesta página.",
    aria: (lit, today) => `${lit ? `Dias com uma rodada nesta semana: ${lit}.` : "Nenhuma rodada ainda nesta semana."} Hoje é ${today}.`,
  },
  planSet: (level, delay) => `O terapeuta escolheu a próxima rodada: nível ${level.toLowerCase()}, com uma dica depois de ${delay} s.`,
  planStands: (level, delay) => `A escolha do terapeuta para todas as rodadas: nível ${level.toLowerCase()}, com uma dica depois de ${delay} s.`,
  planEased: "Uma rodada deu cansaço ou tontura. Por isso, durante um dia, as rodadas são mais fáceis do que a que o terapeuta escolheu.",
  planAside: "Uma rodada deu tontura. Por isso, o Purna escolhe as próximas, até o terapeuta escolher de novo. Conte a ele o que houve.",
  amount: (minutes, days) => `O terapeuta sugere uns ${minutes} minutos, ${often(days)}.`,
  petals: "Uma pétala para cada coisa encontrada.", dashed: "As tracejadas são o que escapou.",
  latest: "A última rodada", firstRound: "A primeira rodada", see: "Ver esta rodada",
  dizzy: "Se houver tontura, é melhor parar por hoje. Se ela se repetir, conte ao terapeuta.",
  noticed: {
    h: { today: "O que você notou hoje?", yesterday: "O que você notou ontem?" },
    when: { today: "Hoje", yesterday: "Ontem", label: "Que dia" },
    b: "Toque no que você viu. O Purna não manda mensagem para ninguém. O terapeuta só vê isso quando abre a sua página, então, se for importante, ligue para ele.", bNobody: "Toque no que você viu. O Purna não manda mensagem para ninguém. Quando você compartilhar esta página, o terapeuta só vai ver isso ao abrir, então, se for importante, ligue para ele.",
    own: "São anotações suas, não uma prova.", pillsB: "Não dobre a próxima dose. Ligue hoje para o farmacêutico ou o médico.",
    kinds: { plate: "Deixou comida de um lado", bumped: "Esbarrou em algo ou derrubou", person: "Não notou alguém ou algo daquele lado", dressing: "Esqueceu uma manga, ou metade do rosto", reading: "Pulou palavras ao ler", pills: "Deixou comprimidos sem tomar", none: "Nada" },
    none: { today: "Hoje, nada", yesterday: "Ontem, nada" },
    said: { saving: "Salvando…", saved: "Salvo.", kept: "Por enquanto, fica neste aparelho. Vai ser enviado quando a conexão voltar.", refused: "Não foi salvo, então tudo continua como estava. Tente de novo.", example: "Isto é um exemplo, então nada é salvo." },
    lately: "Nas últimas duas semanas", days: (n) => `${n} ${plural(n, "dia", "dias")}`,
  },
  tip: { h: "Uma coisa pequena para hoje", another: "Outra ideia" },
  steps: {
    h: "Primeiros passos", done: (n, of) => `Você já fez ${n} de ${of}`, hide: "Esconder esta lista", ticked: "feito",
    round: "A primeira rodada está salva", roundB: "A flor dela está nesta página.", roundYet: "Faça uma rodada e salve", roundYetB: "A flor dela vai aparecer nesta página.",
    share: "Compartilhe com o terapeuta", shareB: "Um link, e ninguém precisa criar conta.",
    invite: "Convide a família", inviteB: "Irmãos, irmãs, quem dá uma mão.",
    print: "Imprima a folha da geladeira", printB: "O que ajuda, numa página só, para quem vier visitar. Está em inglês.",
    remind: "Crie um lembrete", remindB: "Na hora boa para você, no seu próprio calendário.",
    home: "Ponha o Purna na tela de início", homeB: "Um toque e sua página abre, como qualquer app.", homeSafari: "O Safari esquece esta página depois de uma semana sem visita. Um app ali, não.",
  },
  newNote: "Um recado do terapeuta", allNotes: "Todos os recados",

  check: {
    h: "A checagem", b: "O mesmo tipo de mesa todas as vezes, e sem sino, para poder comparar uma com a próxima. Fique ao lado da pessoa, mas não ajude nesta.", start: "Começar uma checagem",
    first: "Um bom momento para a primeira é depois de algumas rodadas de prática.", from: (day) => `A próxima vale a pena a partir de ${day}.`, due: "Está na hora da próxima.",
    key: "Cada ponto é uma lamparina inteira, da ponta esquerda da mesa até a ponta direita. As que brilham foram encontradas.",
    chance: "Uma mudança pequena pode ser acaso. Ninguém sabe ainda quanto uma checagem varia por si só.",
    latest: "A última checagem", planned: "O terapeuta pediu uma checagem.", today: "Também é um bom momento para uma checagem.",
  },
  // Rounds
  rounds: {
    h: "Rodadas", since: (n, when) => (n === 1 ? "Uma rodada até agora." : `${n} rodadas desde ${when}.`),
    newest: (n, of, tab) => `Estas são as ${n} rodadas mais recentes de ${of}. Para ter todas, baixe a página em “${tab}”.`,
    gardenH: "Cada rodada é uma flor", gardenB: "As mais antigas primeiro. Abra uma para ver a busca.",
    next: "Próxima rodada", earlier: (n) => `Ver ${n} ${plural(n, "rodada anterior", "rodadas anteriores")}`,
    of4: (n) => `${n} de 4 rodadas antes de comparar`,
    of4B: "Uma única rodada pode ir bem ou mal por acaso. A partir da quarta, esta página diz se o lado que escapa está mudando.",
    change: {
      all: (s) => `Encontra tudo à ${side(s, "esquerda", "direita")}, da primeira rodada à última.`,
      same: (s) => `Ainda não há uma mudança clara à ${side(s, "esquerda", "direita")}.`,
      more: (s) => `Encontra mais à ${side(s, "esquerda", "direita")} do que no começo.`,
      less: (s) => `Encontra menos à ${side(s, "esquerda", "direita")} do que no começo.`,
      alone: (s) => `Encontra mais à ${side(s, "esquerda", "direita")} sem dicas.`,
    },
    counts: (a, aOf, b, bOf, k) => `${a} de ${aOf} nas primeiras ${ROUNDS[k]} rodadas, ${b} de ${bOf} nas últimas ${ROUNDS[k]}.`,
    alone: (a, aOf, b, bOf, k) => `Sem dicas: ${a} de ${aOf} nas primeiras ${ROUNDS[k]} rodadas, ${b} de ${bOf} nas últimas ${ROUNDS[k]}.`,
    why: {
      all: () => "Quando tudo vai bem assim, não dá para ver mudança, e isso também não quer dizer que passou. Uma rua ou uma cozinha movimentada exige muito mais do que uma mesa tranquila. Se já dá para dirigir ou ficar sem ninguém por perto, quem decide ainda é o médico.",
      same: (name) => `As rodadas de ${name} sobem e descem sozinhas, por isso o Purna espera até ficar claro. Aqui só se olha para o lado que escapa. Se de repente escaparem coisas do outro lado também, ligue agora para o número de emergência da sua região.`,
      more: (name) => `É mais do que os altos e baixos normais de ${name}. Ainda não diz nada sobre o dia a dia.`,
      less: (name) => `É mais do que os altos e baixos normais de ${name}. Conte ao médico ou ao terapeuta ainda esta semana, mesmo que pareça cansaço. Se começou de repente, ou se há qualquer outra coisa nova, ligue agora para o número de emergência da sua região: pode ser um AVC.`,
    },
    mixed: "Só são comparadas rodadas feitas do mesmo jeito.", mixedAt: (level) => `Aqui, as do nível ${level.toLowerCase()}.`, turned: "Aqui só contam as rodadas deste lado.",
    chart: "O que foi encontrado em cada rodada", missed: (s) => `${side(s, "Esquerda", "Direita")}, o lado que escapa`,
    all: "Tudo", half: "½", none: "Nada",
    band: (name) => `Os altos e baixos normais de ${name}`,
    table: "Ver os números", noTable: "Esconder os números", day: "Dia",
  },
  round: {
    searchH: "A busca", legend: "A linha é a busca, na ordem. Os círculos tracejados são o que escapou.", again: "Ver de novo",
    getting: "Carregando a busca…", failed: "Não conseguimos carregar esta busca.", gone: "Alguém da família apagou esta rodada.",
    wentH: "Como foi", what: "O que significa cada coisa",
    send: "Enviar a flor", line: (name) => `A flor de ${name}, de uma rodada de prática.`, notTest: "Uma rodada de prática, não uma prova.", sent: "Salva como imagem.",
    details: "Detalhes para o terapeuta", earlier: "Rodada anterior", later: "Rodada seguinte",
    drop: "Apagar esta rodada", dropB: "Ela some para todos que veem esta página, e para o terapeuta também. Não dá para desfazer.", dropNo: "Não deu para apagar. Confira sua conexão e tente de novo.",
  },

  // The therapist
  therapist: {
    h: "Inclua o terapeuta",
    b: "Com um link, o terapeuta vê todas as rodadas, o que escapou e o que você notou. Não precisa de conta.",
    make: "Criar um link", making: "Criando…", works: "Você pode desativar quando quiser.",
    howLong: "Por quanto tempo deve funcionar?", spans: ["Uma semana", "Um mês", "Três meses"], longer: "Mais um mês", endedH: "Links que pararam de funcionar", endedOn: (when) => `Parou em ${when}`, again: "Fazer funcionar de novo",
    later: (until) => `Agora funciona até ${until}. O terapeuta pode usar o link que já tem.`,
    ready: "Seu link está pronto", readyB: (until) => `Deixe o terapeuta escanear isto na consulta, ou mande o link. Funciona até ${until}.`,
    qr: "Um código QR que abre o link do terapeuta", copy: "Copiar o link", whatsapp: "WhatsApp", email: "E-mail", more: "WhatsApp e outros", paste: "Copiado. Agora cole no WhatsApp.",
    line: (name, until) => `Aqui estão as rodadas de prática de ${name} com o Purna. O link funciona até ${until}.`, subject: (name) => `A prática de ${name} com o Purna`,
    linksH: "Links que funcionam agora", until: (when) => `Funciona até ${when}`, show: "Mostrar", stop: "Desativar", another: "Criar outro",
    stopped: "Desativado. Esse link não funciona mais.", elsewhere: "Criado em outro aparelho",
    exampleB: "Na sua própria página, você cria um link aqui e manda, ou deixa escanear na consulta.", exampleSee: "Ver o que o terapeuta vê",
    notesH: "Recados do terapeuta", notesNone: "Quando o terapeuta escrever um recado no seu link, ele aparece aqui.",
    askH: "Boas perguntas para a próxima consulta", askB: "Marque as que você quer fazer e copie.",
    ask: [
      "É negligência espacial (heminegligência), um problema no campo visual ou os dois?",
      "De que lado é melhor colocar as coisas, e quando?",
      "Com que frequência devemos praticar, e por quanto tempo?",
      "É seguro andar, cozinhar ou tomar os remédios sem ninguém por perto?",
      "Quando os testes vão ser repetidos?",
    ],
    askCopy: (n) => (n === 0 || n === 5 ? "Copiar as cinco" : `Copiar ${ROUNDS[n]} ${plural(n, "pergunta", "perguntas")}`),
  },

  // The family
  family: {
    h: "Inclua a família",
    b: "Irmãos, irmãs, filhos, quem ajuda a cuidar. Quem tem o convite vê tudo o que está aqui e pode acrescentar mais, então mande só para pessoas de confiança.",
    show: "Mostrar o convite", title: "Convidar a família", titleB: "É só abrir o link ou escanear o código, e esta página abre também no celular da pessoa.",
    qr: "Um código QR que abre esta página em outro celular", copy: "Copiar o convite", line: (name) => `Esta é a página onde acompanhamos a prática de ${name}.`,
    remindH: "Um lembrete do seu jeito", remindB: "Escolha os dias e a hora. Ele fica no seu próprio calendário e, com um toque, abre uma rodada. O Purna nunca manda mensagens.",
    days: "Dias", time: "Hora", add: "Adicionar ao meu calendário", pick: "Escolha pelo menos um dia.", added: "Seu arquivo de calendário está pronto. Abra para adicionar o lembrete.",
    homeH: "Purna na sua tela de início", homeB: "Sua página e uma rodada, a um toque. A rodada também funciona sem internet.", homeAdd: "Adicionar", homeIos: "No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.",
    homeKeeps: "O Safari esquece esta página depois de sete dias sem visita. O app na sua tela de início a guarda.", homeOwn: "O Safari apaga esta página depois de sete dias sem visita, com todas as rodadas. Um app na tela de início guarda as próprias páginas. Então baixe uma cópia desta, adicione o Purna à tela de início e abra a cópia ali.",
    event: "Uma rodada com o Purna", eventB: "Uns dez minutos de prática para o lado que escapa, depois de um descanso.",
    dataH: "Tudo aqui é seu", dataB: "Baixe a página inteira em um arquivo. Ele é criado neste aparelho.",
    csv: "Planilha (CSV)", json: "Todos os detalhes (JSON)", getting: (n, of) => `Carregando a rodada ${n} de ${of}…`, got: "Baixado.",
    deviceH: "Esta página", since: (name, when) => `Para ${name}, desde ${when}`, look: "Claro ou escuro", language: "Idioma",
    exampleB: "Na sua própria página, é aqui que você convida a família, baixa tudo e apaga quando quiser.",
    diary: { head: ["Data", "Hora", "O quê", "Nível", "Encontradas à esquerda", "Total à esquerda", "Encontradas à direita", "Total à direita", "Dicas", "Como se sentiu", "Em palavras"], round: "Rodada", noticed: "O que você notou", note: "Recado do terapeuta" },
  },
  signOut: "Sair neste aparelho",
  signOutLoses: (n) => (n === 1 ? "Uma rodada ainda não está na página. Ao sair, ela é apagada deste aparelho." : `${n} rodadas ainda não estão na página. Ao sair, elas são apagadas deste aparelho.`),
  importLogger: "Adicionar uma rodada à mão", importTitle: "Adicionar uma rodada à mão",
  importHelp: "Para quem está testando os óculos. Se uma rodada não pôde ser enviada, copie a linha que começa com PURNA_SESSION no Lens Studio Logger e cole aqui.",
  sessionLine: "Linha da sessão", importBtn: "Importar", imported: "Importada", alreadyHere: "Já estava aqui. Nada mudou.",
  notASession: "Isso não parece uma sessão do Purna. Copie a linha inteira que começa com PURNA_SESSION.",
  // A page that's kept on this device and nowhere else
  own: {
    h: "Esta página está só neste aparelho", b: "Nada desta página é enviado, a não ser que você deixe alguém acompanhar uma rodada. Ninguém consegue abri-la em outro lugar e, se os dados deste navegador forem apagados, ela se perde. Por isso, guarde uma cópia de vez em quando.", copy: "Guardar uma cópia",
    therapistH: "O terapeuta pode ler aqui mesmo", therapistB: "Entregue este aparelho a ele. Ele vê todas as rodadas, o que ficou sem encontrar e o que você notou, e pode deixar um recado ou escolher a próxima rodada.", therapist: "Abrir a página do terapeuta",
    deleteHelp: "Apaga deste aparelho todas as rodadas, os recados e o que você notou. Ninguém mais tem isso, a não ser que você tenha guardado uma cópia. Não dá para desfazer.",
    fromFile: "Veio do arquivo que foi aberto aqui.", fileAsk: "Se isso surpreender você, pergunte antes ao terapeuta.",
  },
  deleteAll: "Apagar tudo", deleteTitle: "Apagar tudo?",
  deleteHelp: "Apaga todas as rodadas, os recados, os links e o que você notou, para a família inteira. Também desvincula os óculos ou o headset. Não dá para desfazer.",
  typeToConfirm: (name) => `Digite “${name}” para confirmar`, cancel: "Cancelar",
};

const times = (n: number) => (n === 1 ? "uma vez" : n === 2 ? "duas vezes" : `${n} vezes`);
/** Broken ones, pressed again. */
const touchedAgain = (n: number) => `e tocou de novo ${times(n)}`;

export const grammar: Grammar = {
  preset: { easy: "Fácil", standard: "Normal", hard: "Difícil", dense: "Denso", challenge: "Desafio" },
  lines: (s, right) => {
    const n = s.near, { back: found, again } = repeats(s), deg = turnOf(s, right), where = right ? "direita" : "esquerda", gap = (k: number, at: string) => (k ? [`${k} com o pedaço faltando à ${at}`] : []);
    const broken = [...gap(n.fpChipLeft, "esquerda"), ...gap(n.fpChipRight, "direita"), ...(again ? [touchedAgain(again)] : [])];
    const crossed = n.crossings ? `Cruzou o próprio caminho ${times(n.crossings)}` : "", back = found ? `${crossed ? "voltou" : "Voltou"} a ${found} que já tinha encontrado` : "";
    return [
      { label: "Esquerda e direita", value: `${n.leftHits} de ${n.leftTotal} à esquerda, ${n.rightHits} de ${n.rightTotal} à direita` },
      { label: "Coisas quebradas que tocou", value: broken.length ? broken.join(", ") : "Nenhuma" },
      { label: "O caminho", value: n.bestR === null ? "Curto demais para saber" : [crossed, back].filter(Boolean).join(" e ") || "Nunca cruzou o próprio caminho" },
      { label: "Virou para olhar", value: deg > 0 ? `Até ${deg}° para a ${where}` : `Não virou para a ${where}` },
    ];
  },
  rows: (s, right) => {
    const n = s.near, { back, again } = repeats(s), m = family.measures, chips = n.fpChipLeft + n.fpChipRight, where = right ? "direita" : "esquerda";
    return [
      { label: m.sides, value: `Esquerda ${n.leftHits}/${n.leftTotal}, direita ${n.rightHits}/${n.rightTotal}` },
      { label: m.chipped, value: chips === 0 ? "Nenhuma" : `Pedaço faltando à esquerda: ${n.fpChipLeft}, à direita: ${n.fpChipRight}${again ? `, ${touchedAgain(again)}` : ""}` },
      { label: m.order, value: n.bestR === null ? "Poucas demais para saber" : `Ordem ${n.bestR.toFixed(2)}, ${n.crossings} ${plural(n.crossings, "cruzamento", "cruzamentos")}, ${back} ${plural(back, "repetida", "repetidas")}` },
      { label: m.head, value: turnOf(s, right) > 0 ? `Até ${turnOf(s, right)}° para a ${where}` : `Não virou para a ${where}` },
    ];
  },
  extras: {
    bisect: "Meio das linhas", slips: "Possíveis toques sem querer", rests: "Pausas", hand: "Mão fora de vista", felt: "Como se sentiu",
    dev: (p) => (p === null ? "Nenhuma linha marcada" : Math.round(Math.abs(p)) === 0 ? "No centro" : `${Math.round(Math.abs(p))}% para a ${p > 0 ? "direita" : "esquerda"}`),
    slipN: (n) => `${n} ${plural(n, "coisa quebrada tocada", "coisas quebradas tocadas")} logo depois da vizinha`,
    restN: (n, sec) => `${n} ${plural(n, "pausa", "pausas")}, ${sec} s`,
    handN: (n, sec) => `${n} ${plural(n, "vez", "vezes")}. A rodada esperou ${sec} s.`,
  },
};

export const play: PlayText = {
  table: "A mesa. Com as setas esquerda e direita você olha em volta, com as de cima e de baixo escolhe uma lamparina, Enter acende e P pausa.",
  whole: "Inteiro", done: "Encontrado", broken: (s) => `Falta um pedaço à ${side(s, "esquerda", "direita")}`,
  h: { lamps: "Encontre as lamparinas inteiras.", flowers: "Encontre as margaridas inteiras.", cups: "Encontre as xícaras inteiras.", apples: "Encontre as maçãs inteiras.", biscuits: "Encontre as bolachas inteiras." },
  lede: "Acenda todas as lamparinas inteiras e deixe as quebradas. Olhe dos dois lados da mesa.", ledeOther: "Toque em tudo que está inteiro e deixe o resto. Olhe dos dois lados da mesa.",
  onTable: "Na mesa", sideH: "Que lado passa despercebido?", sideB: "Não sabe? Deixe em Esquerda.", left: "Esquerda", right: "Direita",
  sideOther: (s) => `Ultimamente, mais coisas passaram despercebidas à ${s === "R" ? "direita" : "esquerda"} do que à ${s === "R" ? "esquerda" : "direita"}. É esse o lado que passa despercebido? Então escolha-o aqui. Se começou de repente, ou se há qualquer outra coisa nova, ligue agora para o número de emergência da sua região: pode ser um AVC.`,
  start: "Começar", starting: "Preparando a mesa…", sound: (s) => `Ligue o som, se puder. Se você travar, um sino toca do lado ${side(s, "esquerdo", "direito")}.`,
  care: "Vai praticar depois de um AVC? Pergunte antes ao terapeuta, e ao médico se já teve convulsão ou desmaio. Peça para alguém ficar com você.", careLink: "Leia isto antes (em inglês)", settings: "Ajustes",
  chosen: (level, s) => `Seu terapeuta escolheu esta rodada: nível ${level.toLowerCase()}, com uma dica depois de ${s} segundos.`, eased: "Você sentiu cansaço ou tontura, então esta rodada é mais fácil do que a que seu terapeuta escolheu.", usual: "Fazer a rodada de sempre",
  ask: "Uma destas peças está inteira. Toque nela.", no: "Falta um pedaço nessa. Tente outra.", yes: "Isso mesmo. Agora encontre todas.", skip: "Pular",
  first: "Acenda todas as lamparinas inteiras. Arraste para olhar em volta.", firstOther: "Toque em tudo que está inteiro. Arraste para olhar em volta.",
  lookL: "Olhar para a esquerda", lookR: "Olhar para a direita", pause: "Pausar", paused: "Em pausa", pausedB: "Vá com calma. A rodada espera por você.", leave: "Deixe as quebradas.", leaveOther: "Deixe o resto.", on: "Continuar", end: "Terminar", finish: "Terminar aqui",
  ended: "Esta rodada terminou. Muito bem.",
  rest: "Você já está praticando há uns dez minutos. Um descanso curto ajuda.",
  bell: (s) => `Um sino toca do lado ${side(s, "esquerdo", "direito")}.`, bellAhead: "Um sino toca bem à frente.", light: (s) => `A luz vem do lado ${side(s, "esquerdo", "direito")}.`,
  head: {
    turn: "Virar com a cabeça", about: "A mesa segue o seu rosto. Ela usa a câmera, e a imagem nunca sai deste aparelho.",
    starting: "Ligando a câmera…", finding: "Olhe de frente para a tela.", on: "Vire a cabeça. A mesa acompanha.",
    lost: "Nenhum rosto à vista. Sente-se em frente à tela, ou use as setas.",
    denied: "A câmera está bloqueada nesta página. Permita na barra de endereço do navegador, ou use as setas.",
    missing: "Não há câmera aqui. Com as setas funciona do mesmo jeito.", failed: "A câmera não ligou. Com as setas funciona do mesmo jeito.",
    dark: "Com esta luz a câmera não vê o seu rosto. Sente-se de frente para a lâmpada ou a janela, ou use as setas.",
    asked: "A câmera precisa da sua permissão. Ligue de novo e toque em Permitir, ou use as setas.",
    busy: "Outro aplicativo está usando a câmera. Feche-o e ligue de novo, ou use as setas.",
    inside: "A câmera não funciona dentro deste aplicativo. Abra esta página no Chrome ou no Safari, ou use as setas.",
    first: "Acenda todas as lamparinas inteiras. Vire a cabeça para olhar em volta.", firstOther: "Toque em tudo que está inteiro. Vire a cabeça para olhar em volta.",
  },
  follow: {
    table: "As peças atravessam a mesa flutuando. Quando uma brilhar, aperte Enter. P pausa.",
    first: "Primeiro, um aquecimento.", rule: "Siga com os olhos a que brilha, e toque nela.", go: "Muito bem. Agora veja para onde ela vai.", done: "O aquecimento terminou.",
    stop: "Parar", off: "O aquecimento foi desligado. Falem com o terapeuta antes de ligar de novo.",
  },
  feelH: "Como você se sentiu?", fine: "Bem", tired: "Com cansaço", dizzy: "Com tontura",
  fineB: "Que bom.", tiredB: "Que bom que você avisou. Agora descanse. A próxima rodada continua no mesmo nível.",
  dizzyB: "Pare por hoje, e sente-se ou deite-se até passar. Se a tontura veio de repente, está forte ou vem com fraqueza, dormência, boca torta ou dificuldade para falar, ligue agora para o número de emergência da sua região. Podem ser sinais de um AVC, ou derrame.",
  result: (l, lt, r, rt) => `Você encontrou ${l} de ${lt} à esquerda e ${r} de ${rt} à direita.`, all: "Você encontrou tudo, dos dois lados.", none: "Que bom que você praticou.",
  oneSide: (s, n) => `Você encontrou ${n} à ${side(s, "esquerda", "direita")}. A ${side(s, "direita", "esquerda")} ainda espera.`,
  petals: "Uma pétala para cada coisa encontrada.", dashed: "As tracejadas ainda esperam.",
  hear: "Leia para mim", hush: "Parar a leitura", aloud: "Ler em voz alta", heard: (s, n, of) => `À ${side(s, "esquerda", "direita")}, ${n} de ${of}.`, well: "Muito bem.",
  see: "Ver como foi", simple: (n, all) => (n === 0 ? "Obrigado por praticar hoje." : all ? `Você encontrou tudo, ${n} de ${n}. Muito bem.` : `Você encontrou ${n} hoje. Muito bem.`),
  more: "Na próxima vez, vai ter mais para encontrar.", fewer: "Na próxima vez, vai ter menos para encontrar.",
  seeH: "Para onde você olhou", seeLine: "A linha é a sua busca, na ordem.", seeMissed: "Os círculos são o que ainda espera.", replay: "Ver de novo", again: "Outra rodada", therapist: "Mostrar a um terapeuta", numbers: "Todos os números",
  private: "Nada saiu deste navegador.",
  share: "Enviar a flor", shareLine: (n) => (n ? `A flor de ${n}, da rodada de hoje.` : "A flor da rodada de hoje."), shared: "Salva como imagem.",
  check: {
    h: "Hora de uma checagem.", lede: "Acenda todas as lamparinas inteiras, como sempre. Desta vez, nenhum sino toca. Toque em Pronto quando achar que encontrou todas.",
    beside: "Está acompanhando alguém? Deixe a pessoa fazer esta sem ajuda, para poder comparar com a anterior.",
    start: "Começar a checagem", asked: "Seu terapeuta pediu esta checagem.", usual: "Fazer a rodada de sempre",
    first: "Acenda todas as lamparinas inteiras. Toque em Pronto quando terminar.", done: "Pronto",
    before: (day, l, lt, r, rt) => `A checagem de ${day}: ${l} de ${lt} à esquerda e ${r} de ${rt} à direita.`,
    chance: "Uma mudança pequena pode ser acaso.", alone: "A próxima checagem poderá ser comparada com esta. Duas semanas é um bom intervalo.",
  },
  saveH: "Guarde esta flor", saveRound: "Guarde esta rodada", saveB: "Salve em uma página privada para a família, sem conta. A flor de amanhã fica ao lado.", saveName: "Quem fez a rodada?", keep: "Salvar", saveNameEx: "Por exemplo, Pai", save: "Salvar e criar nossa página", saving: "Salvando…",
  saveTo: (n) => `Salvar na página de ${n}`, saved: (n) => `Já está na página de ${n}.`, kept: (n) => (n ? `Por enquanto, fica neste aparelho. Vai para a página de ${n} quando a conexão voltar.` : "Por enquanto, fica neste aparelho. Vai para a página da família quando a conexão voltar."), open: "Abrir a página", saveFail: "Não foi salvo. Confira sua conexão e tente de novo.",
  shut: "A página deste aparelho não abriu. Tente de novo daqui a pouco. Ou salve isto em uma página nova: aí este aparelho esquece a antiga.", retry: "Tentar de novo",
  only: "Só neste aparelho", onlyB: "Crie uma página só neste aparelho. Nada é enviado, ninguém consegue abri-la em outro lugar e, se os dados deste navegador forem apagados, ela se perde.", onlySafari: "O Safari também a apaga depois de sete dias sem visita. A página explica como guardá-la.", onlyNo: "Este navegador não guarda nada. Abra o Purna em uma janela comum ou desative “Só neste aparelho”.",
  goes: "Vai para o servidor do Purna, que pode ficar em outro país. Salve só se quem fez a rodada concordar.", goesMore: "Privacidade",
  unsaved: (n) => (n === 1 ? "Uma rodada ainda não foi salva." : `${n} rodadas ainda não foram salvas.`),
  minutes: (n) => `${n} ${plural(n, "minuto", "minutos")} hoje. O Purna sugere uns dez, na maioria dos dias.`, minutesSet: (n, minutes, days) => `${n} ${plural(n, "minuto", "minutos")} hoje. Seu terapeuta sugere uns ${minutes}, ${often(days)}.`, firstDay: "Para um primeiro dia, uma rodada basta.", enough: "Por hoje está bom",
  next: { h: "Quando é a próxima?", at: "Amanhã às", other: "Outro dia", google: "O Google Agenda abre já preenchido. O Google recebe o horário, nunca um nome nem um resultado." },
  goAlong: "Se você continuar, as próximas rodadas também são salvas lá.",
  whose: (n) => `Esta rodada é de ${n}?`, trying: "Não, eu só estava testando", leftOut: (n) => `Ela não vai para a página de ${n}.`,
  slip: "Apertei o botão errado",
};

/** Acompanhar uma rodada ao vivo. */
export const along: AlongText = {
  open: "Deixar alguém acompanhar", h: "Acompanhar ao vivo", lede: (host) => `Em outro celular ou computador, abra ${host}/along e digite estas letras.`,
  making: "Buscando suas letras…", failed: "As letras não chegaram. Esta parte precisa de internet.", retry: "Tentar de novo", over: "Ninguém mais pode acompanhar. Compartilhe de novo para ter outras letras.",
  letters: (s) => `Suas letras: ${s}`, scan: "Ou escaneie isto.", copy: "Copiar o link", copied: "Copiado", stop: "Parar de compartilhar",
  plain: "Quem tiver estas letras vê a mesa e para onde você olha. Pode pausar a rodada e terminá-la. Nada fica guardado.",
  watching: (n) => (n === 0 ? "Ninguém está acompanhando ainda." : n === 1 ? "1 pessoa está acompanhando." : `${n} pessoas estão acompanhando.`),
  sign: (n) => `${n} acompanhando`,
  did: { pause: "Quem está acompanhando tocou em Pausar.", go: "Quem está acompanhando tocou em Continuar.", finish: "Quem está acompanhando terminou a rodada." },
  enterH: "Acompanhe uma rodada ao vivo", enterB: "Peça as seis letras a quem está praticando.", beside: "Não está na mesma sala? Garanta que alguém esteja com a pessoa.", field: "As seis letras", watch: "Acompanhar",
  short: "São seis letras. Peça para olhar dos dois lados.",
  is: {
    opening: "Abrindo…", away: "A conexão de lá caiu. A rodada continua assim mesmo.", lost: "Sem conexão aqui. Tentando de novo…",
    unknown: "Ninguém está compartilhando uma rodada com estas letras. Confira, ou peça outras.", full: "Cinco pessoas já estão acompanhando.", often: "Houve muitas tentativas agora pela sua conexão de internet. Espere um minuto e tente de novo.", over: "Terminou. Nada ficou guardado.",
  },
  another: "Digitar outras letras",
  now: { ready: "Preparando", learn: "Aprendendo a regra", round: "Procurando", paused: "Em pausa", feel: "Dizendo como foi", flower: "Olhando a flor", rest: "Descansando dois minutos" },
  readyB: "A mesa aparece aqui quando a rodada começa.",
  found: (n, of) => `${n} de ${of}`,
  unlooked: { left: "A ponta esquerda ainda não foi olhada.", right: "A ponta direita ainda não foi olhada.", both: "Nenhuma das duas pontas foi olhada ainda.", none: "A mesa inteira já foi olhada." },
  bell: (s) => (s === "C" ? "O sino tocou, bem à frente." : `O sino tocou, à ${side(s, "esquerda", "direita")}.`), light: (s) => `Uma luz acendeu, à ${side(s, "esquerda", "direita")}.`, broken: "Um objeto quebrado foi tocado.",
  bright: "Claro: o que está à frente agora", dark: "Escuro: ainda não foi olhado", ring: "Círculo: ainda por encontrar",
  check: "Esta rodada serve para medir e não tem sino. Deixe a pessoa terminar sem ajuda.",
  well: "A pessoa parece bem? Muita gente não diz quando se sente mal. Se estiver pálida ou suando, ou esfregando os olhos ou o pescoço, parem por hoje, e alguém deve ficar com ela. Se não passar em alguns minutos, ou se ela tiver dor no peito ou parecer confusa, quem estiver ao lado dela deve ligar para o número de emergência.",
};

/** A sitting in a headset. */
export const xr: XrText = {
  onTable: "Na sua própria mesa.", inRoom: "Em uma mesa, numa sala tranquila.",
  light: "Acenda cada lamparina inteira e deixe as quebradas.", lightOther: "Escolha cada objeto inteiro e deixe os quebrados.",
  start: "Começar no headset", opening: "Abrindo o headset…",
  awayH: "Purna para headsets", awayB: "Abra esta página no navegador do seu headset: purna.byharsh.cv/xr. Não há nada para instalar.",
  awayWorn: "O navegador deste headset não consegue abrir. Atualize o headset ou abra esta página em outro navegador dele. Você também pode jogar nesta tela.", screen: "Jogar nesta tela", devices: "Quais headsets, e quando?", send: "Enviar para um Meta Quest",
  testing: "Ainda estamos testando esta versão. Ela funciona em headsets simulados, e falta o primeiro teste em um de verdade.",
  closed: "O headset fechou antes de a rodada começar. Toque em Começar para tentar de novo.", cut: "Essa checagem ficou pela metade, então não conta. Toque em Começar para tentar de novo.", failed: "O headset não abriu. Confira se esta página está aberta no navegador do próprio headset e tente de novo.",
  blocked: "O headset não abriu. Se alguém tocou em Bloquear, dê permissão a esta página nas configurações do navegador e toque em Começar de novo.", refused: "O headset pediu permissão e não recebeu. Toque em Começar de novo e escolha Permitir.", tryRoom: "Começar na sala virtual", viewer: "Começar em um visor de papelão",
  set: "Onde está a sua mesa?", setPinch: "Olhe para ela e pince: junte o polegar e o indicador.", setPull: "Olhe para ela e aperte o gatilho.", setOutline: "Pince quando o contorno estiver sobre ela.", setOutlinePull: "Aperte o gatilho quando o contorno estiver sobre ela.",
  setHold: "Olhe para ela sem se mexer.", setRaise: "Levante a mão e pince. Ou olhe para ela sem se mexer.", startHold: "Olhe para “Começar” sem se mexer.", startRaise: "Levante a mão e pince “Começar”. Ou olhe para ele sem se mexer.",
  setDown: "Primeiro, olhe para baixo, para a sua mesa.", move: "Mover a mesa",
  below: "A mesa está mais abaixo. Olhe para baixo ou sente-se um pouco mais reto.",
  choose: "O que vai à mesa hoje?", theirs: "Seu terapeuta escolheu esta rodada.", go: "Começar", miss: "Lado que escapa",
  whole: "Encontre as inteiras.", broken: "Deixe as quebradas.", ok: "Entendi",
  tryPinch: "Experimente: pince o que está inteiro.", tryPull: "Experimente: aponte para o que está inteiro e aperte o gatilho.", tryHold: "Experimente: olhe para o que está inteiro sem se mexer.",
  pinch: "Pince cada uma. Deixe as quebradas.", pinchOther: "Pince cada uma. Deixe as quebradas.",
  pull: "Aponte para cada uma e aperte o gatilho.", pullOther: "Aponte para cada uma e aperte o gatilho.",
  hold: "Olhe para cada uma sem se mexer.", holdOther: "Olhe para cada uma sem se mexer.", end: "Terminar",
  good: "Bem", stop: "Tire o headset e encoste-se.", stopB: "Primeiro, descanse.", rise: "Fique na cadeira por dois minutos.", riseB: "Depois, levante-se devagar.",
  enough: "Pronto", thanks: "Que bom que você avisou. Agora descanse.", rest: "Já são dez minutos. Hora de descansar.", raise: "Levante a mão para que o headset a veja.",
  phone: {
    seek: "Mova o celular devagar de um lado para o outro.", seekB: "Se o cômodo estiver escuro, acenda uma luz.",
    away: "Este celular não consegue pôr as lâmpadas na sua própria mesa. A mesma rodada funciona na tela dele.",
    other: "Este navegador não consegue abrir a câmera. Abra esta página no Chrome, ou jogue nesta tela.",
    tryPinch: "Experimente: toque no que está inteiro.",
    start: "Começar com a câmera", opening: "Abrindo a câmera…", testing: "Ainda estamos testando esta versão. Ela funciona em um simulador, e falta o primeiro teste em um celular de verdade.",
    setPinch: "Aponte o celular para ela e toque.", pinch: "Toque em cada uma. Deixe as quebradas.", pinchOther: "Toque em cada uma. Deixe as quebradas.",
    stop: "Deixe o celular de lado e encoste-se.",
    closed: "A câmera fechou antes de a rodada começar. Toque em Começar para tentar de novo.", failed: "A câmera não abriu. Confira se esta página tem permissão para usá-la e tente de novo.",
    blocked: "A câmera não abriu. Se alguém tocou em Bloquear, dê permissão nas configurações do navegador e toque em Começar de novo.", refused: "A câmera não foi permitida. Toque em Começar de novo e escolha Permitir.",
  },
  dark: "A imagem sumiu por um instante. A rodada esperou.", lost: "A imagem se perdeu no meio de uma rodada, então ela não conta. Você pode começar de novo.",
  notYet: "Ninguém com negligência deve usar um headset com o Purna ainda. Se você está só testando, peça para alguém ficar com você.",
  inside: "Agora, no headset", count: (f, w) => `${f} de ${w} encontrados`, also: (n) => (n === 1 ? "A rodada anterior também fica salva." : `As ${n} rodadas anteriores também ficam salvas.`),
};

/** The test of the headset itself. */
export const xrTest: XrTestText = {
  words: {
    see: "Dá para ler isto?", seeB: "E esta linha menor também?", yes: "Sim", notWell: "Não muito bem", no: "Não", reach: "Acenda estas três lamparinas.", reachB: "Uma está bem à esquerda, outra bem à direita.", skip: "Seguir sem isso",
    stand: "Elas estão apoiadas na mesa?", hear: "De que lado foi o sino?", none: "Nenhum", well: "Como você se sente?", over: "Tire o headset. O resto está na página.",
  },
  link: "Testar primeiro este headset", linkB: "Leva dois minutos, e nada é enviado.",
  h: "Teste este headset.", lede: "Dois minutos, cinco passos curtos. O teste confere o que uma rodada precisa: palavras que dão para ler, apertar, as duas pontas da mesa, som do lado certo e uma imagem estável.", start: "Começar o teste", usual: "Jogar uma rodada em vez disso",
  readyH: "O Purna funciona neste headset.", soH: "O Purna funciona aqui, com algumas coisas a saber.", notH: "Ainda não está pronto neste headset.",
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
};
