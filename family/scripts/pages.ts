// Every page of the site: its address, its name in a search result, and the line under it. The heads of the HTML files, the
// sitemap and robots.txt are all made from this one list (scripts/site.ts), so nothing is written twice.
import { FACTS, REPO, SITE } from "../web/src/lib/facts";
import { en } from "../web/src/lib/site-text/en";

export interface Page {
  /** The HTML file in web/, and the address it's served at. */
  file: string; path: string;
  title: string; description?: string;
  /** The name and the line in a chat, under the picture. `title` and `description` are for whoever searches: they hold the words
   *  people type. This is for whoever is sent a link by somebody they know. WhatsApp shows about eighty letters of the line. */
  share?: [name: string, line: string];
  /** Private views and dead ends stay out of search engines and the sitemap. */
  hidden?: boolean;
  /** The picture a shared link shows: public/og/<card>.jpg, and its words. */
  card?: string; cardAlt?: string;
  /** Pictures the first screen can't do without, in the two widths they come in (`-s` is the smaller), as its <img> asks for them. */
  preload?: { src: string; widths: [number, number]; sizes: string }[];
  /** The same page in other languages, each at an address of its own (scripts/languages.ts): [language, address]. */
  languages?: [lang: string, path: string][];
  /** Drawn ahead of time, so its words are in the HTML (web/src/prerender.tsx). */
  drawn?: boolean;
  /** Its first screen is drawn ahead as well, as a picture of it: the page takes its place when it runs (public/theme.js). */
  early?: boolean;
  /** Dark from edge to edge, whatever the device is set to: so are the bars the browser draws around it. */
  night?: boolean;
  /** Structured data for search engines. */
  data?: object[];
  /** For a guide: the days it was first written and last checked. */
  article?: { published: string; changed: string };
}

export const ORG = {
  "@type": "Organization", "@id": `${SITE}/#purna`, name: "Purna", url: `${SITE}/`, logo: `${SITE}/icon-512.png`, slogan: en.tagline,
  description: "Free practice for people who stop noticing one side of the world after a stroke.", founder: { "@type": "Person", name: "Harsh Bhanushali" }, sameAs: [REPO, FACTS.video],
};
/** The languages that have pages at an address of their own (scripts/languages.ts makes them). */
export const OWN = ["hi", "gu"] as const;
export type OwnLang = (typeof OWN)[number];
/** /for-families in Hindi is /hi/for-families, and the home page is /hi. */
export const addressIn = (lang: OwnLang, path: string) => `/${lang}${path === "/" ? "" : path}`;
/** Every version of a page, as each of them has to name them all. x-default: for everybody else. */
const languagesOf = (path: string): Page["languages"] => [["en", path], ...OWN.map((l): [string, string] => [l, addressIn(l, path)]), ["x-default", path]];

/** The words for the picture public/og/home.jpg. */
export const HOME_CARD = "He left half his plate. A dinner plate from above: the right half is eaten, the left half hasn’t been touched.";
/** Where a page sits: crumbs("Guides", "/guides"), or crumbs("Guides", "/guides", "What is spatial neglect?", "/guides/what-is-spatial-neglect"). */
export const crumbs = (...trail: string[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: ["Purna", "/", ...trail].flatMap((name, i, all) => (i % 2 ? [] : [{ "@type": "ListItem", position: i / 2 + 1, name, item: SITE + all[i + 1] }])),
});

/** The rounds of the simulated players on /results, for Google's search for data. The first thing it says is that they aren't people. */
export const ROUNDS = {
  "@type": "Dataset", name: "Simulated rounds of a visual search task for spatial neglect", url: `${SITE}/results`, isAccessibleForFree: true, license: `${REPO}/blob/main/LICENSE`, creator: { "@type": "Organization", "@id": ORG["@id"], name: ORG.name, url: ORG.url },
  description: "31,000 rounds by simulated players, not people, on the engine Purna uses. Each looks for whole things among broken ones on a table: a typical search, one that misses the left, one that misses the right, one that misses the left of each thing, and one with a missing visual field. One row a round: what was found and missed on each side, broken ones touched, centre of cancellation, where the search began, how far it turned, hints and times. Made to try out measures and rules for change.",
  keywords: ["spatial neglect", "cancellation task", "centre of cancellation", "stroke", "visual search", "simulated data"],
  distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE}/data/purna-simulated-rounds.csv` }, { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${SITE}/data/results.json` }],
};

export const PAGES: Page[] = [
  {
    file: "index.html", path: "/", title: "Purna: free home practice for spatial neglect after a stroke", drawn: true, card: "home", cardAlt: HOME_CARD, preload: [{ src: "/media/story/rest", widths: [900, 1700], sizes: "(min-width: 900px) 80vw, 150vw" }],
    description: "After a stroke, many people stop noticing one side of the world. Purna is free practice in looking there: about ten minutes, most days, on the phone or laptop you have.",
    share: ["Practice for the side they miss after a stroke", "Free, at home, on the phone you already have."], languages: languagesOf("/"),
    data: [
      ORG, { "@type": "WebSite", "@id": `${SITE}/#site`, name: "Purna", url: `${SITE}/`, publisher: { "@id": `${SITE}/#purna` }, inLanguage: ["en", "es", "fr", "pt", "hi", "gu"] },
      { "@type": "WebApplication", name: "Purna", url: `${SITE}/play`, applicationCategory: "HealthApplication", operatingSystem: "Any modern browser", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, isAccessibleForFree: true, description: "Practice for noticing the side a person misses after a stroke. A practice tool, not a medical device." },
    ],
  },
  { file: "for-families.html", path: "/for-families", title: "They aren’t ignoring you: neglect after a stroke, for families", share: ["When one side of the world goes missing after a stroke", "What helps at home today, and how to practise together. Free."], languages: languagesOf("/for-families"), drawn: true, card: "families", cardAlt: "Purna for families. They aren’t ignoring you.", description: "Food left on half the plate, a shoulder that catches the door. What helps at home today, how to practise together, and what you’ll see after each round.", data: [crumbs("For families", "/for-families")] },
  { file: "for-therapists.html", path: "/for-therapists", title: "For therapists: free home practice for spatial neglect", share: ["Home practice for spatial neglect, and you see every search", "You set the next round. Free, no account, nothing to install."], drawn: true, card: "therapists", cardAlt: "Purna for therapists. See how they search when you’re not there.", description: "A cancellation task on a table, for the days between visits. Every search played back, and the next round set by you. Free, with no account and nothing to install.", data: [crumbs("For therapists", "/for-therapists")] },
  { file: "science.html", path: "/science", title: "The science: what’s known about neglect, and what isn’t", drawn: true, card: "science", cardAlt: "Purna. What we know, and what nobody knows yet.", description: "What spatial neglect is, what a round measures, what the research says about practice, and where Purna stops. A source behind every claim.", data: [crumbs("Science", "/science")] },
  { file: "devices.html", path: "/devices", title: "Where Purna runs: phone, tablet, laptop, and soon headsets", drawn: true, card: "devices", cardAlt: "Purna. Today on the screen you have, next on your own table.", description: "Ready today in any modern browser. Coming to Meta Quest 3 and 3S, Snap SPECS, Samsung Galaxy XR and Meta VR Glasses.", data: [crumbs("Devices", "/devices")] },
  { file: "about.html", path: "/about", title: "About Purna: who makes it, and who told us what was wrong", drawn: true, card: "about", cardAlt: "Purna means whole.", description: "Purna means whole. Who makes it, what it holds to, and what 29 researchers and clinicians said about it.", data: [ORG, crumbs("About", "/about")] },
  { file: "updates.html", path: "/updates", title: "What’s new in Purna", drawn: true, card: "home", cardAlt: HOME_CARD, description: "Every change people can see, newest first.", data: [crumbs("What’s new", "/updates")] },
  { file: "brand.html", path: "/brand", title: "Brand and press: Purna’s logo, posters, posts and facts", drawn: true, card: "brand", cardAlt: "Purna’s flower, eight petals, the left four lit.", description: "Everything to write about Purna or put it on a wall: the logo, a poster and a leaflet to print, posts with words ready, pictures, colours and facts. Free to use.", data: [crumbs("Brand and press", "/brand")] },
  { file: "results.html", path: "/results", title: "Test results: what Purna’s simulated players show", drawn: true, card: "results", cardAlt: "Purna. What the simulated players show. A table from above: a numbered line joins the lamps one of them found, and four rings on the left were missed.", description: "Thousands of rounds by simulated players, on the engine everyone uses: what each measure catches, how steady it is, and how often it’s wrong. With the data to download.", data: [crumbs("Test results", "/results"), ROUNDS] },
  { file: "pilot.html", path: "/pilot", title: "The first pilot of Purna: the plan, for hospitals and clinics", drawn: true, card: "pilot", cardAlt: "Purna. The first pilot needs a clinic. A round table with a marigold cloth, from above, and two people sitting at it.", share: ["The first pilot of Purna: the plan, for hospitals and clinics", "Can people with neglect use it safely and comfortably at home?"], description: "Can people with neglect use Purna safely and comfortably at home? The first pilot: the hours, the cost, what could go wrong, and thirteen papers to print.", data: [crumbs("The first pilot", "/pilot")] },
  { file: "trust.html", path: "/trust", title: "Trust: safety, privacy, security and risks at Purna", drawn: true, card: "trust", cardAlt: "Purna. Check for yourself. Reading glasses on an open book.", description: "What Purna is and isn’t, every risk we’ve written down, where data goes and how it’s deleted, how it’s tested, and what isn’t solved yet.", data: [crumbs("Trust", "/trust")] },
  { file: "partners.html", path: "/partners", title: "For partners and funders: Purna on one page", drawn: true, card: "partners", cardAlt: "Purna. Help us find out if it helps. A hand reaches across a marigold table for another hand.", share: ["For partners and funders: Purna on one page", "The problem in numbers, what’s built, and what comes next."], description: "The problem in numbers, what’s built, who shaped it, what comes next, and everything to download.", data: [ORG, crumbs("For partners and funders", "/partners")] },
  {
    file: "paper.html", path: "/paper", title: "Visual scanning worksheets for left neglect, free to print", drawn: true, card: "paper", cardAlt: "Purna. Practice for the side they miss, on paper. A sheet of whole daisies and broken ones on a marigold table.",
    description: "A new sheet every time, for left or right neglect after a stroke: daisies, cups, apples, biscuits or clay lamps, in three sizes. With the key, and what to do beside them.",
    share: ["Practice sheets for the side they miss, to print", "Free, new every time, with the answers on a page of their own."],
    data: [
      crumbs("Practice on paper", "/paper"),
      { "@type": "LearningResource", name: "Visual scanning worksheets for spatial neglect", url: `${SITE}/paper`, learningResourceType: "Worksheet", isAccessibleForFree: true, inLanguage: ["en", "es", "fr", "pt", "hi", "gu"], about: "Spatial neglect after a stroke", provider: ORG, encoding: { "@type": "MediaObject", contentUrl: `${SITE}/print/purna-on-paper.pdf`, encodingFormat: "application/pdf" } },
    ],
  },
  { file: "testers.html", path: "/testers", title: "Try Purna with someone over sixty: one page to print", drawn: true, card: "testers", cardAlt: "Purna. Twenty minutes, and a cup of tea. A cup of tea from above, with thirty dots round it.", share: ["Try Purna with someone over sixty", "One page to print: what to say, what to ask for, what to write down."], description: "Twenty minutes, a cup of tea, and nobody helps. What to say, six things to ask for, and a sheet for what you see. No names, nothing filmed. Free to print.", data: [crumbs("Try it with someone over sixty", "/testers")] },
  { file: "play.html", path: "/play", night: true, title: "Start a round: visual scanning practice online, free | Purna", early: true, card: "play", cardAlt: "Clay lamps on a dark table. Some are lit, two are broken.", share: ["Try a round together", "A couple of minutes, on any phone, tablet or laptop. Free, no account."], description: "Find the whole lamps and leave the broken ones, on both sides of the table. Practice for people who miss one side after a stroke. A couple of minutes, free, no account." },
  { file: "family.html", path: "/family", title: "Your family’s page: Purna", share: ["One flower after every round, for the whole family", "Open your page, or see an example first."], card: "families", cardAlt: "Purna for families. They aren’t ignoring you.", description: "One flower and one plain sentence after every round, for the whole family. Open your page with the code from your headset, or see an example." },
  { file: "guides.html", path: "/guides", title: "Spatial neglect after a stroke: plain guides for families | Purna", share: ["Plain guides to neglect after a stroke", "Why half the plate is left, what helps at home, and what to ask."], drawn: true, card: "families", cardAlt: "Purna for families. They aren’t ignoring you.", description: "Why half the plate is left, how to help at home, what to ask the therapist. Short, plain answers about spatial neglect, each with its sources.", data: [ORG, crumbs("Guides", "/guides")] },
  { file: "docs.html", path: "/docs", title: "Help centre: safety, first steps, your data | Purna", drawn: true, card: "home", cardAlt: HOME_CARD, description: "Safety first, a page for families and one for therapists, what the numbers mean, and how your data is kept and deleted.", data: [crumbs("Help", "/docs")] },
  { file: "xr.html", path: "/xr", night: true, title: "Purna in a headset: an early version", card: "devices", cardAlt: "Purna. Next, on your own table.", description: "A round of Purna on your own table, in your headset’s browser. Nothing to install. Still being tested, on Meta Quest and Android XR." },
  { file: "look.html", path: "/look", title: "Look through any headset: Purna in VR and AR, simulated", drawn: true, card: "look", cardAlt: "Purna, seen through a headset: a biscuit, a cup of tea, a clay lamp, a daisy and an apple on a wooden table in somebody’s living room.", description: "See and play a round of Purna the way Meta Quest, Apple Vision Pro, Snap Spectacles and thirteen others show it. In your browser, with a mouse or a finger.", data: [crumbs("Where Purna runs", "/devices", "Look through any headset", "/look")] },
  { file: "along.html", path: "/along", night: true, title: "Watch a round of Purna as it happens", drawn: true, card: "along", cardAlt: "Purna, while somebody plays: a table with clay lamps from above. The right half is bright and three lamps are lit. The left half is dark, and rings mark the ones still to find.", description: "Somebody plays, in a headset or on a tablet. You see the table on your phone: what they’ve found, where they look, and what they haven’t looked at yet. No account.", data: [crumbs("For therapists", "/for-therapists", "Watch along", "/along")] },
  { file: "words.html", path: "/words", title: "Every word Purna says, in English and five more languages", drawn: true, card: "home", cardAlt: HOME_CARD, description: "Every line a person sees or hears in Purna, in English next to Español, Français, Português, हिन्दी or ગુજરાતી. To hear, to write better, or to print for a committee.", data: [crumbs("Every word", "/words")] },
  { file: "install.html", path: "/install", title: "Open Purna’s Lens in Lens Studio", card: "devices", cardAlt: "Purna. Next, on your own table.", description: "One command downloads the Purna Lens and opens it in Lens Studio on a Mac or Windows. What it downloads and changes, listed before you run it." },
  { file: "doctor.html", path: "/doctor", title: "Therapist’s page: Purna", hidden: true, share: ["A family has shared their rounds with you", "Every search played back. No account, nothing to install."], card: "therapists", cardAlt: "Purna for therapists. See how they search when you’re not there." },
  { file: "join.html", path: "/join", title: "Joining a family’s page: Purna", hidden: true, share: ["You’re invited to a family’s page", "See how each round went, wherever you are. No account."], card: "families", cardAlt: "Purna for families. They aren’t ignoring you." },
  { file: "404.html", path: "/404", title: "Page not found: Purna", hidden: true, drawn: true },
  { file: "offline.html", path: "/offline", title: "No internet just now: Purna", hidden: true, drawn: true },
];
