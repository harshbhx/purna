// /install: one step to open the Lens in Lens Studio, said plainly first. The page finds the visitor's computer,
// lists exactly what will be downloaded and what will change (and what won't) before anything happens, then gives
// one command to paste. The zip can also be downloaded by hand, after the same plain warning.
import { Check, Copy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { H2, Lede, PageHead, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";

type Os = "mac" | "win" | "other";
const ZIP = "/lens.zip"; // a 302 to the GitHub release (see public/_redirects)
const CMD: Record<"mac" | "win", string> = {
  mac: "curl -fsSL https://purna.byharsh.cv/install.sh | bash",
  win: "irm https://purna.byharsh.cv/install.ps1 | iex",
};
const SCRIPT: Record<"mac" | "win", string> = { mac: "https://purna.byharsh.cv/install.sh", win: "https://purna.byharsh.cv/install.ps1" };

/** What the visitor's computer most likely is. */
export function detectOs(ua: string = typeof navigator === "undefined" ? "" : navigator.userAgent): Os {
  if (/iPhone|iPad|iPod|Android|CrOS|Linux/i.test(ua) && !/Windows/i.test(ua)) return "other";
  if (/Mac/i.test(ua)) return "mac";
  if (/Windows/i.test(ua)) return "win";
  return "other";
}

type T = {
  title: string; lede: string; detected: (os: string) => string; osName: Record<Os, string>;
  before: string; does: (os: "mac" | "win") => ReactNode[]; readScript: string;
  run: (os: "mac" | "win") => string; copy: string; copied: string;
  then: string; thenLine: string;
  manual: string; manualLine: string; manualButton: string;
  sure: string; sureLine: string; sureGo: string; cancel: string;
  other: string; otherLine: string; tryBrowser: string;
};

const MB = "7.9 MB";
const S: Record<Lang, T> = {
  en: {
    title: "Open Purna in Lens Studio", lede: "One command downloads the Lens and opens it in Lens Studio. No glasses needed: press Preview and a whole session plays.",
    detected: (os) => `This looks like ${os}.`, osName: { mac: "a Mac", win: "Windows", other: "another device" },
    before: "Before you run it, here is exactly what it does",
    does: (os) => [
      <>Downloads a short script, <code>{os === "mac" ? "install.sh" : "install.ps1"}</code> (2 KB), that you can read first.</>,
      <>Downloads <code>Purna-Lens.zip</code> ({MB}) from this project's GitHub release into a <code>Purna</code> folder in your home folder.</>,
      os === "mac" ? <>Clears macOS's download warning on that one folder, so Lens Studio opens it without prompts.</> : <>Unblocks the downloaded files in that one folder, so Lens Studio opens them without prompts.</>,
      <>Looks for Lens Studio and opens Purna in it. If Lens Studio isn't installed, it opens Snap's free download page instead: Lens Studio is made by Snap, not by us. Install it, then run the command again.</>,
      <>Needs no administrator password and changes nothing outside the <code>Purna</code> folder.</>,
    ],
    readScript: "Read the script",
    run: (os) => (os === "mac" ? "Open Terminal (press ⌘ Space, type Terminal), paste this and press Return:" : "Open PowerShell (Start menu, type PowerShell), paste this and press Enter:"),
    copy: "Copy", copied: "Copied",
    then: "Then press Preview", thenLine: "A whole session plays by itself: the right half, the bell from the left, the head turn, the replay and the report. To play it yourself, select DemoDirector and untick autoRun.",
    manual: "Rather not use a terminal?", manualLine: "Download the project yourself, unzip it and open purna.esproj in Lens Studio 5.25 or newer.", manualButton: "Download the zip",
    sure: "You're about to download Purna-Lens.zip", sureLine: `${MB}, from github.com/harshbhx/purna. It is a Lens Studio project: TypeScript scripts, 3D models and sounds. No apps and no installers. Your browser may ask you to confirm.`, sureGo: "Download Purna-Lens.zip", cancel: "Cancel",
    other: "Lens Studio runs on a Mac or Windows", otherLine: "On this device, play the same engine in your browser instead.", tryBrowser: "Try it in your browser",
  },
  es: {
    title: "Abre Purna en Lens Studio", lede: "Un solo comando descarga la Lens y la abre en Lens Studio. No hacen falta gafas: pulsa Preview y se reproduce una sesión completa.",
    detected: (os) => `Parece que usas ${os}.`, osName: { mac: "un Mac", win: "Windows", other: "otro dispositivo" },
    before: "Antes de ejecutarlo, esto es exactamente lo que hace",
    does: (os) => [
      <>Descarga un script corto, <code>{os === "mac" ? "install.sh" : "install.ps1"}</code> (2 KB), que puedes leer antes.</>,
      <>Descarga <code>Purna-Lens.zip</code> ({MB}) de la versión publicada en GitHub de este proyecto, en una carpeta <code>Purna</code> de tu carpeta personal.</>,
      os === "mac" ? <>Quita el aviso de descarga de macOS solo en esa carpeta, para que Lens Studio la abra sin preguntas.</> : <>Desbloquea los archivos descargados solo en esa carpeta, para que Lens Studio los abra sin preguntas.</>,
      <>Busca Lens Studio y abre Purna en él. Si no está instalado, abre la página de descarga gratuita de Snap: Lens Studio es de Snap, no nuestro. Instálalo y vuelve a ejecutar el comando.</>,
      <>No pide contraseña de administrador y no cambia nada fuera de la carpeta <code>Purna</code>.</>,
    ],
    readScript: "Leer el script",
    run: (os) => (os === "mac" ? "Abre Terminal (pulsa ⌘ Espacio y escribe Terminal), pega esto y pulsa Intro:" : "Abre PowerShell (menú Inicio, escribe PowerShell), pega esto y pulsa Intro:"),
    copy: "Copiar", copied: "Copiado",
    then: "Después pulsa Preview", thenLine: "Una sesión completa se reproduce sola: la mitad derecha, la campana desde la izquierda, el giro de cabeza, la repetición y el informe. Para jugar tú, selecciona DemoDirector y desmarca autoRun.",
    manual: "¿Prefieres no usar la terminal?", manualLine: "Descarga el proyecto tú mismo, descomprímelo y abre purna.esproj en Lens Studio 5.25 o posterior.", manualButton: "Descargar el zip",
    sure: "Vas a descargar Purna-Lens.zip", sureLine: `${MB}, desde github.com/harshbhx/purna. Es un proyecto de Lens Studio: scripts en TypeScript, modelos 3D y sonidos. Sin apps ni instaladores. Tu navegador puede pedirte confirmación.`, sureGo: "Descargar Purna-Lens.zip", cancel: "Cancelar",
    other: "Lens Studio funciona en Mac o Windows", otherLine: "En este dispositivo, prueba el mismo motor en tu navegador.", tryBrowser: "Probar en el navegador",
  },
  fr: {
    title: "Ouvrir Purna dans Lens Studio", lede: "Une seule commande télécharge la Lens et l'ouvre dans Lens Studio. Pas besoin de lunettes : appuyez sur Preview et une séance entière se joue.",
    detected: (os) => `Vous semblez être sur ${os}.`, osName: { mac: "un Mac", win: "Windows", other: "un autre appareil" },
    before: "Avant de la lancer, voici exactement ce qu'elle fait",
    does: (os) => [
      <>Télécharge un court script, <code>{os === "mac" ? "install.sh" : "install.ps1"}</code> (2 Ko), que vous pouvez lire avant.</>,
      <>Télécharge <code>Purna-Lens.zip</code> ({MB}) depuis la version publiée sur GitHub de ce projet, dans un dossier <code>Purna</code> de votre dossier personnel.</>,
      os === "mac" ? <>Retire l'avertissement de téléchargement de macOS sur ce seul dossier, pour que Lens Studio l'ouvre sans questions.</> : <>Débloque les fichiers téléchargés dans ce seul dossier, pour que Lens Studio les ouvre sans questions.</>,
      <>Cherche Lens Studio et y ouvre Purna. S'il n'est pas installé, elle ouvre la page de téléchargement gratuite de Snap : Lens Studio est fait par Snap, pas par nous. Installez-le, puis relancez la commande.</>,
      <>Ne demande aucun mot de passe administrateur et ne change rien en dehors du dossier <code>Purna</code>.</>,
    ],
    readScript: "Lire le script",
    run: (os) => (os === "mac" ? "Ouvrez Terminal (⌘ Espace, tapez Terminal), collez ceci et appuyez sur Entrée :" : "Ouvrez PowerShell (menu Démarrer, tapez PowerShell), collez ceci et appuyez sur Entrée :"),
    copy: "Copier", copied: "Copié",
    then: "Puis appuyez sur Preview", thenLine: "Une séance entière se joue seule : la moitié droite, la cloche à gauche, la rotation de la tête, la relecture et le bilan. Pour jouer vous-même, sélectionnez DemoDirector et décochez autoRun.",
    manual: "Vous préférez éviter le terminal ?", manualLine: "Téléchargez le projet vous-même, décompressez-le et ouvrez purna.esproj dans Lens Studio 5.25 ou plus récent.", manualButton: "Télécharger le zip",
    sure: "Vous allez télécharger Purna-Lens.zip", sureLine: `${MB}, depuis github.com/harshbhx/purna. C'est un projet Lens Studio : scripts TypeScript, modèles 3D et sons. Aucune application, aucun installateur. Votre navigateur peut demander une confirmation.`, sureGo: "Télécharger Purna-Lens.zip", cancel: "Annuler",
    other: "Lens Studio fonctionne sur Mac ou Windows", otherLine: "Sur cet appareil, essayez le même moteur dans votre navigateur.", tryBrowser: "Essayer dans le navigateur",
  },
  pt: {
    title: "Abra o Purna no Lens Studio", lede: "Um só comando baixa a Lens e a abre no Lens Studio. Não precisa de óculos: aperte Preview e uma sessão inteira é exibida.",
    detected: (os) => `Parece que você está em ${os}.`, osName: { mac: "um Mac", win: "Windows", other: "outro aparelho" },
    before: "Antes de rodar, veja exatamente o que ele faz",
    does: (os) => [
      <>Baixa um script curto, <code>{os === "mac" ? "install.sh" : "install.ps1"}</code> (2 KB), que você pode ler antes.</>,
      <>Baixa <code>Purna-Lens.zip</code> ({MB}) da versão publicada no GitHub deste projeto, numa pasta <code>Purna</code> da sua pasta pessoal.</>,
      os === "mac" ? <>Tira o aviso de download do macOS só nessa pasta, para o Lens Studio abrir sem perguntas.</> : <>Desbloqueia os arquivos baixados só nessa pasta, para o Lens Studio abrir sem perguntas.</>,
      <>Procura o Lens Studio e abre o Purna nele. Se não estiver instalado, abre a página de download gratuito da Snap: o Lens Studio é da Snap, não nosso. Instale e rode o comando de novo.</>,
      <>Não pede senha de administrador e não muda nada fora da pasta <code>Purna</code>.</>,
    ],
    readScript: "Ler o script",
    run: (os) => (os === "mac" ? "Abra o Terminal (⌘ Espaço, digite Terminal), cole isto e aperte Return:" : "Abra o PowerShell (menu Iniciar, digite PowerShell), cole isto e aperte Enter:"),
    copy: "Copiar", copied: "Copiado",
    then: "Depois aperte Preview", thenLine: "Uma sessão inteira se joga sozinha: a metade direita, o sino da esquerda, o giro da cabeça, o replay e o relatório. Para jogar você mesmo, selecione DemoDirector e desmarque autoRun.",
    manual: "Prefere não usar o terminal?", manualLine: "Baixe o projeto você mesmo, descompacte e abra purna.esproj no Lens Studio 5.25 ou mais novo.", manualButton: "Baixar o zip",
    sure: "Você vai baixar Purna-Lens.zip", sureLine: `${MB}, de github.com/harshbhx/purna. É um projeto do Lens Studio: scripts em TypeScript, modelos 3D e sons. Sem apps e sem instaladores. Seu navegador pode pedir confirmação.`, sureGo: "Baixar Purna-Lens.zip", cancel: "Cancelar",
    other: "O Lens Studio roda em Mac ou Windows", otherLine: "Neste aparelho, experimente o mesmo motor no navegador.", tryBrowser: "Experimentar no navegador",
  },
  hi: {
    title: "पूर्ण को Lens Studio में खोलें", lede: "एक कमांड से Lens डाउनलोड होकर Lens Studio में खुल जाता है। चश्मे की ज़रूरत नहीं: Preview दबाइए, पूरा सेशन चल जाएगा।",
    detected: (os) => `लगता है आप ${os} पर हैं।`, osName: { mac: "Mac", win: "Windows", other: "किसी दूसरे डिवाइस" },
    before: "चलाने से पहले, यह ठीक-ठीक क्या करता है",
    does: (os) => [
      <>एक छोटी स्क्रिप्ट, <code>{os === "mac" ? "install.sh" : "install.ps1"}</code> (2 KB), डाउनलोड करता है, जिसे आप पहले पढ़ सकते हैं।</>,
      <>इस प्रोजेक्ट की GitHub रिलीज़ से <code>Purna-Lens.zip</code> ({MB}) आपके होम फ़ोल्डर के <code>Purna</code> फ़ोल्डर में डाउनलोड करता है।</>,
      os === "mac" ? <>सिर्फ़ उसी फ़ोल्डर से macOS की डाउनलोड चेतावनी हटाता है, ताकि Lens Studio उसे बिना सवाल खोल दे।</> : <>सिर्फ़ उसी फ़ोल्डर की डाउनलोड हुई फ़ाइलें अनब्लॉक करता है, ताकि Lens Studio उन्हें बिना सवाल खोल दे।</>,
      <>Lens Studio ढूँढकर उसमें पूर्ण खोलता है। अगर Lens Studio इंस्टॉल नहीं है, तो Snap का मुफ़्त डाउनलोड पेज खोलता है: Lens Studio Snap का है, हमारा नहीं। उसे इंस्टॉल करें, फिर कमांड दोबारा चलाएँ।</>,
      <>एडमिन पासवर्ड नहीं माँगता, और <code>Purna</code> फ़ोल्डर के बाहर कुछ नहीं बदलता।</>,
    ],
    readScript: "स्क्रिप्ट पढ़ें",
    run: (os) => (os === "mac" ? "Terminal खोलें (⌘ Space दबाकर Terminal लिखें), यह पेस्ट करें और Return दबाएँ:" : "PowerShell खोलें (Start मेन्यू में PowerShell लिखें), यह पेस्ट करें और Enter दबाएँ:"),
    copy: "कॉपी करें", copied: "कॉपी हो गया",
    then: "फिर Preview दबाएँ", thenLine: "पूरा सेशन अपने-आप चलता है: दायाँ हिस्सा, बाईं ओर से घंटी, सिर का घुमाव, रीप्ले और रिपोर्ट। ख़ुद खेलने के लिए DemoDirector चुनें और autoRun हटा दें।",
    manual: "टर्मिनल नहीं चलाना चाहते?", manualLine: "प्रोजेक्ट ख़ुद डाउनलोड करें, अनज़िप करें, और purna.esproj को Lens Studio 5.25 या नए में खोलें।", manualButton: "zip डाउनलोड करें",
    sure: "आप Purna-Lens.zip डाउनलोड करने वाले हैं", sureLine: `${MB}, github.com/harshbhx/purna से। यह एक Lens Studio प्रोजेक्ट है: TypeScript स्क्रिप्ट, 3D मॉडल और आवाज़ें। कोई ऐप या इंस्टॉलर नहीं। आपका ब्राउज़र पुष्टि माँग सकता है।`, sureGo: "Purna-Lens.zip डाउनलोड करें", cancel: "रद्द करें",
    other: "Lens Studio, Mac या Windows पर चलता है", otherLine: "इस डिवाइस पर, वही इंजन अपने ब्राउज़र में आज़माएँ।", tryBrowser: "ब्राउज़र में आज़माएँ",
  },
  gu: {
    title: "Purnaને Lens Studioમાં ખોલો", lede: "એક કમાન્ડથી Lens ડાઉનલોડ થઈને Lens Studioમાં ખૂલે છે. ચશ્માંની જરૂર નથી: Preview દબાવો, એટલે આખું સેશન ચાલે છે.",
    detected: (os) => `લાગે છે કે તમે ${os} પર છો.`, osName: { mac: "Mac", win: "Windows", other: "બીજા ડિવાઇસ" },
    before: "ચલાવતાં પહેલાં, તે બરાબર શું કરે છે",
    does: (os) => [
      <>એક નાની સ્ક્રિપ્ટ, <code>{os === "mac" ? "install.sh" : "install.ps1"}</code> (2 KB), ડાઉનલોડ કરે છે, જે તમે પહેલાં વાંચી શકો છો.</>,
      <>આ પ્રોજેક્ટની GitHub રિલીઝમાંથી <code>Purna-Lens.zip</code> ({MB}) તમારા હોમ ફોલ્ડરના <code>Purna</code> ફોલ્ડરમાં ડાઉનલોડ કરે છે.</>,
      os === "mac" ? <>ફક્ત એ ફોલ્ડર પરથી macOSની ડાઉનલોડની ચેતવણી હટાવે છે, જેથી Lens Studio તેને કંઈ પૂછ્યા વગર ખોલે.</> : <>ફક્ત એ ફોલ્ડરની ડાઉનલોડ થયેલી ફાઇલો અનબ્લૉક કરે છે, જેથી Lens Studio તેને કંઈ પૂછ્યા વગર ખોલે.</>,
      <>Lens Studio શોધીને તેમાં Purna ખોલે છે. Lens Studio ન હોય, તો Snapનું મફત ડાઉનલોડનું પેજ ખોલે છે: Lens Studio Snapનું છે, અમારું નહીં. તેને ઇન્સ્ટૉલ કરો, પછી કમાન્ડ ફરી ચલાવો.</>,
      <>ઍડમિનનો પાસવર્ડ માગતું નથી, અને <code>Purna</code> ફોલ્ડરની બહાર કંઈ બદલતું નથી.</>,
    ],
    readScript: "સ્ક્રિપ્ટ વાંચો",
    run: (os) => (os === "mac" ? "Terminal ખોલો (⌘ Space દબાવીને Terminal લખો), આ પેસ્ટ કરો અને Return દબાવો:" : "PowerShell ખોલો (Start મેનુમાં PowerShell લખો), આ પેસ્ટ કરો અને Enter દબાવો:"),
    copy: "કૉપિ કરો", copied: "કૉપિ થઈ ગયું",
    then: "પછી Preview દબાવો", thenLine: "આખું સેશન આપમેળે ચાલે છે: જમણો ભાગ, ડાબી બાજુથી ઘંટડી, માથું ફેરવવું, રીપ્લે અને રિપોર્ટ. જાતે કરવા માટે DemoDirector પસંદ કરો અને autoRunની નિશાની કાઢી નાખો.",
    manual: "ટર્મિનલ નથી વાપરવું?", manualLine: "પ્રોજેક્ટ જાતે ડાઉનલોડ કરો, અનઝિપ કરો, અને purna.esproj ફાઇલ Lens Studio 5.25 કે તેનાથી નવામાં ખોલો.", manualButton: "zip ડાઉનલોડ કરો",
    sure: "તમે Purna-Lens.zip ડાઉનલોડ કરવાના છો", sureLine: `${MB}, github.com/harshbhx/purna પરથી. આ Lens Studioનો પ્રોજેક્ટ છે: TypeScript સ્ક્રિપ્ટ, 3D મૉડલ અને અવાજ. કોઈ ઍપ કે ઇન્સ્ટૉલર નથી. તમારું બ્રાઉઝર ખાતરી કરવાનું પૂછી શકે.`, sureGo: "Purna-Lens.zip ડાઉનલોડ કરો", cancel: "રહેવા દો",
    other: "Lens Studio Mac કે Windows પર ચાલે છે", otherLine: "આ ડિવાઇસ પર, તેના બદલે તમારા બ્રાઉઝરમાં કરી જુઓ.", tryBrowser: "બ્રાઉઝરમાં કરી જુઓ",
  },
};

function Step({ n, title, wide = false, children }: { n: number; title: string; /** No longest line: what's in it has to stay whole. */ wide?: boolean; children: ReactNode }) {
  return (
    <li className="grid gap-x-7 gap-y-4 border-t-2 border-border py-9 first:border-t-0 first:pt-0 last:pb-0 md:grid-cols-[52px_minmax(0,1fr)] md:py-11">
      <span aria-hidden="true" className="display grid size-[52px] place-items-center rounded-full bg-marigold text-[25px] text-[#2a1140]">{n}</span>
      <div className="min-w-0">
        <h2 className="display m-0 max-w-[30ch] text-[clamp(26px,2.6vw,36px)] leading-[1.1] text-balance">{title}</h2>
        <div className={cn("mt-5 text-[18px] leading-[1.5] text-night-muted md:text-[19px]", !wide && "max-w-[66ch]")}>{children}</div>
      </div>
    </li>
  );
}

const NAME: Record<"mac" | "win", string> = { mac: "macOS", win: "Windows" };

export function Install() {
  const { lang } = useSite(), t = S[lang];
  const [os, setOs] = useState<Os>("mac");
  useEffect(() => setOs(detectOs()), []);
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const desk = os === "other" ? null : os;
  const copy = async () => {
    if (!desk) return;
    try { await navigator.clipboard.writeText(CMD[desk]); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* the command stays selectable */ }
  };

  return (
    <SiteFrame plain>
      <PageHead h={t.title} lede={t.lede} picture={<Still src="devices/specs" alt="" width={1400} height={933} eager className="rounded-3xl md:rounded-[48px]" />}>
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">{t.detected(t.osName[os])}</legend>
          <div className="seg seg-big max-sm:grid! max-sm:w-full! max-sm:grid-cols-3">{(["mac", "win", "other"] as const).map((o) => <label key={o}><input type="radio" name="os" checked={os === o} onChange={() => setOs(o)} /><span className="max-sm:h-full max-sm:justify-center max-sm:px-2! max-sm:text-center">{o === "other" ? <b className="inline-block font-[inherit] first-letter:uppercase">{t.osName.other}</b> : NAME[o]}</span></label>)}</div>
        </fieldset>
      </PageHead>
      {desk ? (
        <Panel on="night">
          <ol className="m-0 list-none p-0">
            <Step n={1} title={t.before}>
              <ul className="m-0 flex list-disc flex-col gap-3 pl-5 marker:text-marigold [&_code]:rounded-md [&_code]:bg-night-raised [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[.92em] [&_code]:text-white">{t.does(desk).map((d, i) => <li key={i}>{d}</li>)}</ul>
              <p className="m-0 mt-6"><a href={SCRIPT[desk]}>{t.readScript}</a></p>
            </Step>
            <Step n={2} title={t.run(desk)} wide>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <code translate="no" className="block min-w-0 rounded-2xl bg-night-raised px-5 py-4 font-mono text-[17px] leading-normal wrap-anywhere text-white select-all">{CMD[desk]}</code>
                <Button type="button" size="lg" onClick={copy} className="shrink-0 max-md:self-start" aria-live="polite">{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? t.copied : t.copy}</Button>
              </div>
            </Step>
            <Step n={3} title={t.then}><p className="m-0">{t.thenLine}</p></Step>
          </ol>
        </Panel>
      ) : (
        <Panel on="night" labelledBy="other-h">
          <H2 id="other-h">{t.other}</H2>
          <Lede className="mt-5">{t.otherLine}</Lede>
          <Button asChild size="xl" className="mt-8"><a href="/play">{t.tryBrowser}</a></Button>
        </Panel>
      )}
      <Section labelledBy="manual">
        <div className="grid gap-x-16 gap-y-7 lg:grid-cols-[1fr_1.2fr]">
          <h2 id="manual" className="display m-0 max-w-[16ch] text-[clamp(32px,3.7vw,50px)] leading-[1.04] text-balance">{t.manual}</h2>
          <div>
            <p className="m-0 max-w-[56ch] text-[19px]">{t.manualLine}</p>
            {!sure ? <Button type="button" size="lg" variant="outline" className="mt-6" onClick={() => setSure(true)}>{t.manualButton}</Button> : (
              <div role="alertdialog" aria-labelledby="sure-t" aria-describedby="sure-b" className="on-petal mt-6 rounded-3xl p-6 md:p-8">
                <p id="sure-t" className="display m-0 text-[24px] leading-[1.12]">{t.sure}</p>
                <p id="sure-b" className="m-0 mt-3 max-w-[60ch] text-[18px]">{t.sureLine}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild size="lg"><a href={ZIP} onClick={() => setSure(false)}>{t.sureGo}</a></Button>
                  <Button type="button" size="lg" variant="ghost" onClick={() => setSure(false)}>{t.cancel}</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Section>
    </SiteFrame>
  );
}
