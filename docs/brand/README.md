# The brand

What Purna looks like and how it talks. The page to send people is [purna.byharsh.cv/brand](https://purna.byharsh.cv/brand): the words, the logo, posters, posts and pictures, each one tap away. This one is for whoever makes the next thing.

## In one minute

- **Name.** Purna, पूर्ण, Sanskrit and Hindi for whole. Say "poor-na". Always with a capital P in a sentence; the logo is in small letters.
- **Tagline.** Practice for the side they miss.
- **Sign-off,** for the end of a letter, a film or a talk: Petal by petal.
- **In one line.** After a stroke, many people stop noticing one side of the world. Purna lets them practise looking there, free, on any phone. (`lib/one-line.ts`: the README, About, Partners and the press kit have the same.)
- **Always said nearby:** a practice tool, not a medical device. First pilot in preparation.

## The flower

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../family/web/public/logos/purna-logo-night.svg">
  <img src="../../family/web/public/logos/purna-logo.svg" width="420" alt="Purna's logo: a flower with eight petals, the four on the left marigold, and the word purna.">
</picture>

Ask someone with left neglect to copy a daisy, and they'll often draw petals only on its right. Therapists use drawings like this one to look for neglect. Purna's flower has all eight, and the four on the left are lit.

- **Never mirror it.** The lit petals are on the left. Flipped, it says the opposite.
- **Give it room:** one petal's length on every side.
- **Three grounds.** Night petals on white, white petals on night, and on marigold the left ones turn white. On a photo, or on a colour that isn't ours, use the one-colour version.
- **Under 24 pixels** use the small drawing (`MARK_SMALL`). Its petals are fatter, so they stay apart.
- **It isn't decoration.** It stands for Purna or for a round, never for a bullet point or an empty corner.

A round ends in a flower too: one petal for each whole thing on the table, on the side where it stood. Found is filled, not found is an outline, so nothing depends on colour. `web/src/lib/flower.ts` draws both.

## Colour

| | | Where |
|---|---|---|
| Marigold | `#ffb11a` | The lit petal. Big shapes, buttons on night, one panel on a page. Never words on white |
| Night | `#2a1140` | Words, dark panels, the main button |
| Violet | `#5b2f8f` | Links, and the right side in every chart |
| Dusk | `#f4effa` | The quiet background, cool |
| Petal | `#fff3da` | The quiet background, warm |
| White | `#ffffff` | The page |

In a chart, **left is marigold and right is violet**, always, and the shapes differ too. Thin lines on white need `#c97400`, a darker marigold. In the dark theme the page is `#170a26`, the right side is lilac, `#c8a9f0`, and petal is `#44243b`: night with an eighth of marigold in it. Any less and it's the night panel next to it, any browner and it isn't ours.

| Words on a ground | Contrast |
|---|---|
| Night on white, white on night | 16.8 |
| Night on petal | 15.2 |
| Violet on white | 9.3 |
| Night on marigold, marigold on night | 9.2 |
| Marigold on white | 1.8. Don't |

## Type

| | For |
|---|---|
| **Gabarito**, extra bold | Names, headlines, big numbers, and the figures in running text |
| **Atkinson Hyperlegible Next** | Everything people read. The Braille Institute drew it for people who see less well |
| **Mukta**, and **Mukta Vaani** | Hindi, and Gujarati |

Body text is 18 pixels on the site and 20 in the guides, and never under 15. Lines stay near 65 characters. Sentences start with a capital and headlines aren't all capitals. All of them are free, under the SIL Open Font License.

## Shape and light

- **Panels.** White pages with big soft panels, 28 pixels round on a phone and 40 on a computer. One colour each. Two neighbours never look the same, and there are no rows of identical grey cards.
- **Buttons** are pills. One main button on a screen.
- **Pictures** are things from a breakfast table, seen from above, in light that comes from the left. They're made in Blender and cut out with their shadow (`web/src/lib/kit.ts`). No stock photos, no staged patients, no brains with glowing halves.
- **Clay lamps** are the first thing on the table in a round, and one of five. They aren't the brand: on a poster, a slide or a card, use the flower or the plate.
- **Movement** says something or it isn't there. A petal opens because something was found. Everything stands still for people who asked their device for less motion.
- **Both sides.** Someone who misses the left misses it on a screen too. In anything they use themselves, nothing that matters sits only on that side.

## How Purna talks

Like a kind person who knows what they're talking about and has no time for long words.

| We say | We don't say |
|---|---|
| The side they miss | The neglected side |
| They stop noticing | They ignore |
| Practice, a round | Rehab, therapy, treatment, a game |
| The person you care for | The patient, the user (on pages for families) |
| We don't know yet whether it helps | Proven, clinically tested, a breakthrough |
| "I'm over here" | "Look left" |
| First pilot in preparation | Underway, running, approved, starting soon |

Short sentences, plain words, and the answer first. No em dashes, no arrows on links, no exclamation marks at someone who's worried. English comes first; another language when someone picks it.

## For social

One idea on a picture, a few words, and one big thing to look at. If it needs explaining, it's two posts.

| | Pixels | |
|---|---|---|
| Post, tall | 1080 x 1350 | Instagram, Facebook, LinkedIn. Instagram's grid cuts a thin strip off each side |
| Post, wide | 1200 x 675 | X |
| Story | 1080 x 1920 | No words in the top 14% or the bottom 20%, where the app puts its own |
| Profile picture | 1024 x 1024 | The flower at two thirds, so a round crop leaves it room |
| Cover for X | 1500 x 500 | The profile picture covers the bottom left |
| Cover for a LinkedIn page | 1512 x 256 | LinkedIn changed this in 2026; 1128 x 191 is now below its minimum |
| Cover for a LinkedIn profile | 1584 x 396 | The photo covers the bottom left |
| Cover for Facebook | 1702 x 630, twice 851 x 315 | A phone cuts the sides, so the words stay in the middle |
| Cover for YouTube | 2560 x 1440 | A phone shows only the middle 1546 x 423 |

- **The signature** is the logo running straight on into the address, bottom left: one line that says who and where. The picture never runs under it.
- **The covers** all show the home with its left half in the dark, because that's where every network lays its own things.
- **A fact on a picture** brings its source along, on the picture or in the words. "About 4 in 10" is Esposito, Shekhtman and Chen, 2021.
- **A round on a picture** says "Simulated player".
- **Nobody's face.** People are seen from above, or as hands.
- **Every picture has a description** for people who can't see it, in [`pack.ts`](../../family/web/src/components/brand/pack.ts) next to its words. Post the two together.

## On paper

| | Size | |
|---|---|---|
| Poster | A4, Letter | One question you can read from the far chair, three signs, what to do, and a square code to the guides |
| Leaflet | A4, folded to A5 | Useful to someone who never opens Purna. Both sides, flip on the short edge |
| Card | 89 x 51 mm, 3 mm of bleed | The front has the logo with its lit half cut away by the edge. It's on the back. Lay two cards side by side and the flower is whole |
| Letterhead | A4, PDF and Word | The marigold line down the left is the starting line from our own print: it shows where to begin |

- Reading text is 12 points or more. Only the small print is smaller.
- The card is in printing inks: marigold C0 M35 Y94 K0, night C88 M99 Y0 K66, worked out for coated paper (FOGRA39). Ask the printer for a proof.
- A poster or a leaflet says that no clinician has reviewed it yet, until one has. Then it says who, with their permission.
- Anything with a medical sign on it carries the emergency number. Letter paper says 911, A4 says 112 and 999.

**Where the words come from.** The signs and the advice: [Kessler Foundation's guide for families](https://kesslerfoundation.org/guide-spatial-neglect-stroke-survivors-and-family-caregivers) and [StrokEngine](https://strokengine.ca/en/?p=3486). The plate, and not knowing about it: [Li and Malhotra, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4602245). About 4 in 10 after a stroke on the right side of the brain and 2 in 10 on the left: [Esposito, Shekhtman and Chen, 2021](https://doi.org/10.1016/j.rehab.2020.10.010), a review of 41 studies (38% and 18%). The daisy: [Ishiai and others, 1997](https://pmc.ncbi.nlm.nih.gov/articles/PMC2169622). Turning the plate is our own suggestion.

## What stays true everywhere

1. Not a medical device. It doesn't diagnose or treat anything.
2. Tested so far with simulated players. The first pilot with people who have neglect is in preparation, and no hospital has agreed yet. Say where it stands before anyone has to ask.
3. Every example, picture and chart was made with simulated players, and carries that label.
4. Feedback isn't endorsement. Names only with written permission.
5. No invented numbers, customers, quotes or certificates.
6. If there's room for one more line, it's the emergency number.

## Files

| | |
|---|---|
| [`family/web/public/logos/`](../../family/web/public/logos) | The logo, the posts, the stories, the covers, the paper, and `purna-brand.zip` with all of it |
| [`family/web/src/components/brand/pack.ts`](../../family/web/src/components/brand/pack.ts) | The list of all that: names, words to post, descriptions. Change a word here and make the pack again |
| [`family/web/src/components/brand/`](../../family/web/src/components/brand) | The flower and the logo as components |
| [`family/web/src/styles.css`](../../family/web/src/styles.css) | Every colour, by name, light and dark |
| [`family/scripts/brand/make.ts`](../../family/scripts/brand/make.ts) | Draws all of it, and the icons, the share pictures and the pictures in the README: `npm run brand` in `family/`. One part: `npm run brand -- posts`. One piece: `npm run brand -- posts:plate`. The address comes from `web/src/lib/facts.ts` |
| [`docs/img/readme/`](../img/readme) | The pictures in the README |

`npm run brand` needs Chrome, and Python with Pillow and pypdf. With OpenCV and poppler as well, it reads every square code back. It stops by itself when words on a picture have less than 4.5 to 1 against what's behind them, when a square code opens another address than it should, and when the kit gets heavier than Cloudflare will serve.
