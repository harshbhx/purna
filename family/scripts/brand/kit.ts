// The words that go with the pictures (captions.md), and the kit: every piece of the brand in clear folders, as one zip.
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ABOUT, COVERS, POSTS, STORIES } from "../../web/src/components/brand/pack";
import { CONTACT, SITE } from "../../web/src/lib/facts";
import { en } from "../../web/src/lib/site-text/en";
import { DUSK, finish, MARIGOLD, NIGHT, PETAL, PUBLIC, TMP, VIOLET, WHITE } from "./studio";

const LOGOS = resolve(PUBLIC, "logos"), CAPTIONS = "purna-captions.md";

export async function captions() {
  mkdirSync(`${LOGOS}/posts`, { recursive: true });
  const post = (p: (typeof POSTS)[number], i: number) => `## ${i + 1}. ${p.name}

Pictures: \`purna-post-${p.id}-tall.jpg\` (1080 x 1350), \`purna-post-${p.id}-wide.jpg\` (1200 x 675)

**Words to post**

${p.words}

**Picture description**

${p.alt}
${p.source ? `\n**Where the fact comes from**\n\n${p.source}\n` : ""}`;
  writeFileSync(`${LOGOS}/posts/${CAPTIONS}`, `# Words to go with Purna's pictures

${POSTS.length} posts and ${STORIES.length} stories, in an order that works if you post one or two a week. Each has words you can use as they are (they fit on X), and a description for people who can't see the picture. Please add the description: every network has a box for it, usually called "alt text".

Use the tall picture on Instagram, Facebook and LinkedIn, and the wide one on X.

Three things to keep if you change the words: Purna is a practice tool and not a medical device, the players in the pictures are simulated, and the first pilot is in preparation.

${POSTS.map(post).join("\n")}
# Stories

Post the three one after another. The plate stands in the same place in the first two, so a tap turns it round. Put a link sticker on the last one, in the dark at the bottom left: ${SITE}/play

${STORIES.map((s, i) => `${i + 1}. \`purna-story-${s.id}.jpg\` (1080 x 1920). Picture description: ${s.alt}`).join("\n")}
`);
}

const README = `Purna
${en.tagline}
${SITE}

What's in here
--------------

Logo      The logo on white, on dark and on marigold, and in one colour. The flower by itself. The app icons.
Social    Two profile pictures, and covers for ${COVERS.map((c) => c.name.replace(/, .*| page/, "")).filter((n, i, all) => all.indexOf(n) === i).join(", ").replace(/, ([^,]+)$/, " and $1")}.
Posts     ${POSTS.length} pictures, each tall (Instagram, Facebook, LinkedIn) and wide (X), and three stories.
          ${CAPTIONS} has words to post, and a description of every picture.
Paper     A poster for a waiting room, a leaflet for families, a card, a letterhead and an email signature.
Fonts     The licence. All three typefaces are free, and on Google Fonts.

Please
------

Never mirror the flower. The lit petals are on the left. Flipped, it says the opposite.
Leave one petal's length of empty space round it, and keep its colours.
On a photo, or on a colour that isn't ours, use the one-colour logo.

Colours
-------

Marigold ${MARIGOLD}   Night ${NIGHT}   Violet ${VIOLET}   Dusk ${DUSK}   Petal ${PETAL}   White ${WHITE}
Never write in marigold on white: people can't read it.

Type
----

Gabarito, extra bold, for headlines. Atkinson Hyperlegible Next for reading. Mukta for Hindi.

In a hundred words
------------------

${ABOUT[2].text.match(/.{1,92}(?:\s|$)/g)!.map((l) => l.trim()).join("\n")}

Tested so far with simulated players. The first pilot with people who have neglect is in preparation.

Questions, or another format: ${CONTACT}
`;

/** Folder by folder, from the files the site itself serves. `logos` has just drawn the ones that are only in the kit. */
export async function kit() {
  await captions();
  const from = (folder: string, dir: string, keep = /./) => readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile() && keep.test(f.name)).map((f) => [`${dir}/${f.name}`, `${folder}/${f.name}`] as const).sort((a, b) => a[1].localeCompare(b[1]));
  writeFileSync(`${TMP}/READ ME.txt`, README);
  finish("kit", {
    to: `${LOGOS}/purna-brand.zip`, top: "purna-brand", most: 25e6,
    files: [
      [`${TMP}/READ ME.txt`, "READ ME.txt"], ...from("Logo", `${TMP}/kit/logo`), ...from("Logo/Flower", `${TMP}/kit/flower`), ...from("Logo/App icon", PUBLIC, /^icon-(maskable-)?512\.png$/),
      ...from("Social", `${LOGOS}/social`), ...from("Posts", `${LOGOS}/posts`), ...from("Posts/Stories", `${LOGOS}/stories`), ...from("Paper", `${LOGOS}/paper`), [resolve(PUBLIC, "fonts/OFL.txt"), "Fonts/Licence (SIL Open Font License).txt"],
    ],
  });
}
