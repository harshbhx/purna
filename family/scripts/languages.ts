// The two pages a family reads first, in Hindi and in Gujarati at an address of their own: /hi, /hi/for-families, /gu and
// /gu/for-families. Everywhere else the words change in the browser, so a search engine and the picture in a chat only ever saw
// English. These have their own words, name and picture in the HTML. The words are lib/site-text, as on every page.
// Spanish, French and Portuguese can join by adding them to OWN in scripts/pages.ts and to HEADS here, once somebody who grew up
// with the language has read lib/site-text in it: these are the pages strangers find.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { Plugin } from "vite";
import { SITE } from "../web/src/lib/facts";
import { headOf, type Address } from "./head";
import { addressIn, ORG, OWN, PAGES, type OwnLang, type Page } from "./pages";
import { drawing } from "./site";

/** What a search and a chat show. लकवा and લકવો are what people call a stroke at home, so they come first. */
const HEADS: Record<OwnLang, Record<string, Required<Pick<Page, "title" | "description" | "share" | "cardAlt">>>> = {
  hi: {
    "/": {
      title: "लकवे के बाद एक तरफ़ ध्यान न जाए: घर पर मुफ़्त अभ्यास | Purna",
      description: "लकवे (स्ट्रोक) के बाद कई लोगों का ध्यान एक तरफ़ जाता ही नहीं, और आधी थाली छूट जाती है। Purna उसी तरफ़ का मुफ़्त अभ्यास है, उसी फ़ोन पर जो आपके पास है।",
      share: ["जो तरफ़ छूट जाती है, उसी का अभ्यास", "लकवे के बाद, घर पर, आपके अपने फ़ोन पर। मुफ़्त।"],
      cardAlt: "उन्होंने आधी थाली छोड़ दी। ऊपर से दिखती थाली: दाईं तरफ़ का खाना खाया जा चुका है, बाईं तरफ़ का छुआ तक नहीं गया।",
    },
    "/for-families": {
      title: "लकवे के बाद वे एक तरफ़ ध्यान नहीं देते? घर पर क्या करें | Purna",
      description: "वे आपसे मुँह नहीं फेर रहे। आधी थाली छूट जाती है, कंधा दरवाज़े से टकराता है। घर पर आज ही क्या काम आ सकता है, और साथ में अभ्यास कैसे करें।",
      share: ["लकवे के बाद, जब एक तरफ़ ध्यान नहीं जाता", "घर पर आज क्या काम आ सकता है, और साथ में अभ्यास। मुफ़्त।"],
      cardAlt: "वे आपसे मुँह नहीं फेर रहे। ऊपर से दिखता चाय का कप।",
    },
  },
  gu: {
    "/": {
      title: "લકવા પછી એક બાજુ ધ્યાન ન જાય: ઘરે મફત પ્રેક્ટિસ | Purna",
      description: "લકવા (સ્ટ્રોક) પછી ઘણા લોકોનું ધ્યાન એક બાજુ જતું જ નથી, અને અડધી થાળી રહી જાય છે. Purna એ જ બાજુની મફત પ્રેક્ટિસ છે, તમારી પાસે છે એ જ ફોન પર.",
      share: ["જે બાજુ રહી જાય છે, તેની પ્રેક્ટિસ", "લકવા પછી, ઘરે, તમારા પોતાના ફોન પર. મફત."],
      cardAlt: "તેમણે અડધી થાળી જમ્યા વગર મૂકી દીધી. ઉપરથી દેખાતી થાળી: જમણી બાજુનું જમાઈ ગયું છે, ડાબી બાજુનું અડ્યું પણ નથી.",
    },
    "/for-families": {
      title: "લકવા પછી તેમનું ધ્યાન એક બાજુ નથી જતું? ઘરે શું કરવું | Purna",
      description: "તેઓ તમને અવગણતા નથી. અડધી થાળી રહી જાય છે, ખભો દરવાજા સાથે અથડાય છે. ઘરે આજે જ શેનાથી મદદ મળે છે, અને સાથે પ્રેક્ટિસ કેવી રીતે કરવી.",
      share: ["લકવા પછી, જ્યારે એક બાજુ ધ્યાન નથી જતું", "ઘરે આજે શેનાથી મદદ મળે છે, અને સાથે પ્રેક્ટિસ. મફત."],
      cardAlt: "તેઓ તમને અવગણતા નથી. ઉપરથી દેખાતો ચાનો કપ.",
    },
  },
};

/** The pages made here, each with the English one it's made from. */
export const OWN_PAGES: (Page & { lang: OwnLang; of: Page })[] = OWN.flatMap((lang) => Object.entries(HEADS[lang]).map(([from, head]) => {
  const of = PAGES.find((p) => p.path === from)!, path = addressIn(lang, from);
  return {
    ...head, lang, of, path, file: `${path.slice(1)}.html`, card: `${of.card}-${lang}`, preload: of.preload, languages: of.languages, drawn: true,
    data: [{ "@type": "WebPage", "@id": SITE + path, name: head.title.replace(" | Purna", ""), description: head.description, inLanguage: lang, isPartOf: { "@id": `${SITE}/#site` }, publisher: { "@id": ORG["@id"] } }],
  };
}));
/** For the sitemap. */
export const inOwn = (): Address[] => OWN_PAGES.map((p) => p.path);

/** Goes after site(), which draws the English pages, and before versions(), which lists the finished ones. */
export function languages(): Plugin {
  let out = "";
  return {
    name: "purna-languages",
    configResolved(c) { out = resolve(c.root, c.build.outDir); },
    // While developing, they come from the English file, and the browser changes the words (lib/lang.ts).
    configureServer(server) {
      server.middlewares.use((req, _res, next) => { const p = OWN_PAGES.find((x) => x.path === req.url?.split("?")[0]); if (p) req.url = `/${p.of.file}`; next(); });
    },
    closeBundle: {
      sequential: true,
      async handler() {
        if (!existsSync(join(out, "index.html"))) return;
        const { drawIn } = (await drawing()) as unknown as { drawIn: (file: string, lang: OwnLang) => string };
        for (const p of OWN_PAGES) {
          const english = readFileSync(join(out, p.of.file), "utf8"), head = headOf(p.of), root = /<div id="root">[\s\S]*<\/div>(?=\s*<\/body>)/;
          if (!english.includes(head) || !root.test(english)) throw new Error(`${p.of.file} isn't put together the way scripts/languages.ts takes it apart`);
          mkdirSync(dirname(join(out, p.file)), { recursive: true });
          writeFileSync(join(out, p.file), english.replace('<html lang="en">', `<html lang="${p.lang}">`).replace(head, () => headOf(p)).replace(root, () => `<div id="root">${drawIn(p.of.file, p.lang)}</div>`));
        }
      },
    },
  };
}
