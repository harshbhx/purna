# The brand

What Purna looks like and how it talks. For the logo, the colours and a few facts to copy, the page to send people is [purna.byharsh.cv/brand](https://purna.byharsh.cv/brand). This one is for whoever makes the next thing.

## In one minute

- **Name.** Purna, पूर्ण, Sanskrit and Hindi for whole. Say "poor-na". Always with a capital P in a sentence; the logo is in small letters.
- **Tagline.** Practice for the side they miss.
- **Sign-off,** for the end of a letter, a film or a talk: Petal by petal.
- **In a sentence.** Purna is free home practice for people who stop noticing one side of the world after a stroke.
- **Always said nearby:** it's a practice tool, not a medical device, and it hasn't been tried with patients yet.

## The flower

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../family/web/public/logos/purna-logo-night.svg">
  <img src="../../family/web/public/logos/purna-logo.svg" width="420" alt="Purna's logo: a flower with eight petals, the four on the left marigold, and the word purna.">
</picture>

Ask someone with left neglect to copy a daisy, and they'll often draw petals only on its right. Therapists have used that drawing for decades. Purna's flower has all eight, and the four on the left are lit.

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

In a chart, **left is marigold and right is violet**, always, and the shapes differ too. Thin lines on white need `#c97400`, a darker marigold. In the dark theme the page is `#170a26` and the right side is lilac, `#c8a9f0`.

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
| **Mukta** | Hindi |

Body text is 18 pixels on the site and 20 in the guides, and never under 15. Lines stay near 65 characters. Sentences start with a capital and headlines aren't all capitals. All three faces are free, under the SIL Open Font License.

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
| We don't know yet whether it helps | Proven, clinically tested, AI-powered |
| "I'm over here" | "Look left" |

Short sentences, plain words, and the answer first. No em dashes, no arrows on links, no exclamation marks at someone who's worried. English comes first; another language when someone picks it.

## What stays true everywhere

1. Not a medical device. It doesn't diagnose or treat anything.
2. Nobody with neglect has used it yet. Say so before anyone has to ask.
3. Every example, picture and chart was made with simulated players, and carries that label.
4. Feedback isn't endorsement. Names only with written permission.
5. No invented numbers, customers, quotes or certificates.
6. If there's room for one more line, it's the emergency number.

## Files

| | |
|---|---|
| [`family/web/public/logos/`](../../family/web/public/logos) | The logo as SVG and PNG, and `purna-brand.zip` with every version |
| [`family/web/src/components/brand/`](../../family/web/src/components/brand) | The flower and the logo as components |
| [`family/web/src/styles.css`](../../family/web/src/styles.css) | Every colour, by name, light and dark |
| [`family/scripts/brand/make.ts`](../../family/scripts/brand/make.ts) | Draws the icons, the logo kit, the share pictures, the pages to print and the pictures in the README: `npm run brand` in `family/` |
| [`docs/img/readme/`](../img/readme) | The pictures in the README |
