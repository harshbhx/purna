# Accessibility

Purna is for people living with the effects of a stroke, and for their families and therapists, many of whom are older. If it can't be used with one hand, tired eyes or a screen reader, it doesn't work. This page is for people who build it or check it. The same statement in plain words is on the site: [purna.byharsh.cv/docs/accessibility](https://purna.byharsh.cv/docs/accessibility).

**What we aim for:** [WCAG 2.1](https://www.w3.org/TR/WCAG21/), level AA. This is our own check, not an audit by somebody else.

## What's checked on every change

In real Chrome, at a phone's size and a computer's (`family/e2e`).

| Check | How |
|---|---|
| WCAG 2.1 A and AA rules | [axe-core](https://github.com/dequelabs/axe-core) on every kind of page and dialog, in light and dark (`e2e/a11y.spec.ts`) |
| Keyboard only | A test walks the site: the skip link, dialogs that open with Enter, close with Escape and give focus back (`e2e/keyboard.spec.ts`), and the help centre's search (`e2e/docs.spec.ts`) |
| Narrow screens | Nothing sticks out, from 320 pixels wide |
| Without JavaScript | The public pages, the guides and the help pages arrive as finished HTML, and a test reads the guides and the help pages that way |
| Less motion | With `prefers-reduced-motion`, animations show their last frame |
| Colour | Left and right differ in shape and in words as well as in colour. Contrast is at least 4.5 to 1: [the brand's colours](docs/brand/README.md#colour) |

## In a round

| For | There is |
|---|---|
| Someone who misses the left | Nothing they need sits only on that side. Start is as wide as a phone, and stands on both sides of a wide screen. Pause is on the side they notice, and words are in the middle |
| A hand that shakes | A press counts for as long as the finger stays on the lamp or the button, however long it's held and even when it slides a little, and a hand resting on the glass doesn't get in the way. Pause stands alone, so a slip never ends a round |
| One hand, or a weak one | Taps, two big arrows, the arrow keys, or the head with a camera. **Look to pick** needs no tap: hold still on one for 1.5 seconds. Nothing asks anyone to reach across their body |
| Low vision | **Large and clear**: everything 30% bigger, a brighter table, a louder bell. A phone zoomed to 200% still shows the table |
| Hearing loss | The bell comes with light from the same side and a line of words |
| A keyboard | The arrow keys look around and pick one, Enter lights it, P pauses. The keys are on the screen from the first press, and a screen reader says what's picked: whole, found or broken |
| A screen reader or a switch | **Simple drawing**: the table from above, flat, where every item is a button with a name |
| Aphasia | No reading and no speaking during a round |
| A risk of seizures | Nothing changes brightness more than three times a second (WCAG 2.3.1) |
| Tiredness | Pause at any time, a break after 10 minutes, and one question at the end: Fine, Tired or Dizzy |

The version for glasses follows the same rules: [the Lens](docs/14-LENS.md).

## Known gaps

- **It's been tested so far only with simulated players.** Automatic checks can't say whether it's comfortable or clear for a stroke survivor. That takes real people and their therapists, and the [first pilot](https://purna.byharsh.cv/pilot) with people who have neglect is in preparation.
- Finding things on a table is a task for the eyes. Simple drawing makes it possible with a screen reader, but it isn't the same exercise.
- The guides, the help pages, the therapist's page, the printed report and a round's settings are in English only.
- Automatic tools find roughly a third to a half of the problems. We'd rather hear about the rest than guess.

## Tell us

Open an [accessibility issue](https://github.com/harshbhx/purna/issues/new?template=accessibility.yml), or email **harshbhx@gmail.com**. Say what you wanted to do, what got in the way, and what you use (a screen reader, a magnifier, a keyboard, a switch, your voice). You'll have an answer within three days.
