// The glossary: one list for the Glossary page and for every explained word on the site (components/purna/term.tsx).
// Each term has a stable slug (the link is /docs#glossary/<slug>), its name, a plain-language definition, and the words the
// docs use for it. In running text, the first use of a term on a page gets a dotted underline and a card with its meaning.
export interface GlossaryTerm { slug: string; name: string; short: string; aliases: string[] }

export const GLOSSARY: GlossaryTerm[] = [
    {
      "slug": "allocentric-asymmetry",
      "name": "Allocentric asymmetry",
      "short": "Broken lamps touched with the gap on the left, minus those with the gap on the right. Positive means the left of objects is being missed.",
      "aliases": [
        "Allocentric asymmetry"
      ]
    },
    {
      "slug": "allocentric-neglect",
      "name": "Allocentric neglect",
      "short": "Missing one side of each *object* (usually its left), wherever it is. Also called object-centred neglect. Purna looks for it with broken lamps, broken cups or bitten apples.",
      "aliases": [
        "Allocentric neglect",
        "object-centred neglect",
        "allocentric"
      ]
    },
    {
      "slug": "anosognosia",
      "name": "Anosognosia",
      "short": "Not being aware of one's own difficulty. Common with neglect, which is why Purna *shows* the search instead of telling.",
      "aliases": [
        "Anosognosia",
        "unaware of their deficit"
      ]
    },
    {
      "slug": "aphasia",
      "name": "Aphasia",
      "short": "Difficulty with language (speaking, understanding, reading or writing) after damage to the brain's language areas, usually on the left. Purna's task uses no words, so aphasia doesn't get in the way.",
      "aliases": [
        "Aphasia",
        "aphasia"
      ]
    },
    {
      "slug": "apples-test",
      "name": "Apples Test",
      "short": "A paper cancellation test with whole apples and apples missing a bite on one side; it separates egocentric from allocentric neglect. Purna's broken lamps follow the same idea.",
      "aliases": [
        "Apples Test",
        "Apples test"
      ]
    },
    {
      "slug": "attention-map",
      "name": "Attention map",
      "short": "Where someone faced during a round, shown as warm light across the table: brighter where they faced longest. A side they never faced stays dark.",
      "aliases": [
        "Attention map",
        "attention map"
      ]
    },
    {
      "slug": "beam",
      "name": "Beam",
      "short": "The hint you see: soft amber light from the end of the table on the side that's harder to notice (left by default). It comes with the bell, sweeps if someone stays stuck, and fades as they need it less.",
      "aliases": [
        "Beam"
      ]
    },
    {
      "slug": "bell",
      "name": "Bell",
      "short": "The hint you hear: a soft bell from the side that's harder to notice (left by default).",
      "aliases": [
        "Bell"
      ]
    },
    {
      "slug": "bells-test",
      "name": "Bells Test",
      "short": "A paper cancellation test where people circle small bells among other shapes. Its published Centre of Cancellation cut-off is shown in the therapist view as context only.",
      "aliases": [
        "Bells Test"
      ]
    },
    {
      "slug": "best-r",
      "name": "Best r",
      "short": "How orderly the search was, from 0 (scattered) to 1 (row by row): the stronger of the links between the order things were found in and their position across or along the table.",
      "aliases": [
        "Best r",
        "best r",
        "Orderly"
      ]
    },
    {
      "slug": "broken-lamp",
      "name": "Broken lamp",
      "short": "A lamp with a piece missing on its left or right side. It should be left alone; touching one shows which side of objects is being missed.",
      "aliases": [
        "Broken lamp",
        "broken lamps",
        "broken lamp",
        "broken ones"
      ]
    },
    {
      "slug": "cancellation-task",
      "name": "Cancellation task",
      "short": "A search task where you find and mark every target among distractors. Therapists use it to assess and train neglect; Purna's table is one.",
      "aliases": [
        "Cancellation task",
        "cancellation test",
        "cancellation tests",
        "cancellation sheets",
        "cancellation exercise",
        "cancellation"
      ]
    },
    {
      "slug": "centre-of-cancellation",
      "name": "Centre of Cancellation (CoC)",
      "short": "The average position of the targets found, from −1 (all on the left) to +1 (all on the right). Near 0 means both sides were searched evenly.",
      "aliases": [
        "Centre of Cancellation",
        "CoC"
      ]
    },
    {
      "slug": "clad",
      "name": "CLAD",
      "short": "The AI agent that builds the Lens inside Lens Studio from Purna's design brief.",
      "aliases": [
        "CLAD"
      ]
    },
    {
      "slug": "comfort-check",
      "name": "Comfort check",
      "short": "One tap after every round: Fine, Tired or Dizzy. It's saved with the round. A tired one keeps the next level; a dizzy one shows what to do and makes the next round easy. The therapist can leave tired days out of the chart.",
      "aliases": [
        "Comfort check",
        "comfort check"
      ]
    },
    {
      "slug": "crossings",
      "name": "Crossings",
      "short": "How many times the search path crossed itself. A tidy search crosses rarely.",
      "aliases": [
        "Crossings",
        "path crossings"
      ]
    },
    {
      "slug": "delete-everything",
      "name": "Delete everything",
      "short": "The button on the family's page that removes the person's name, rounds, links, notes and any round the therapist chose from Purna's servers.",
      "aliases": [
        "Delete everything"
      ]
    },
    {
      "slug": "diya",
      "name": "Diya",
      "short": "A small clay oil lamp, lit for festivals and prayer in South Asian homes. The lamps on Purna's table are diyas.",
      "aliases": [
        "Diya",
        "diyas",
        "diya"
      ]
    },
    {
      "slug": "diya-code",
      "name": "DIYA code",
      "short": "The short code (like DIYA-7K3P) that glasses show the first time they send a round, so the family can link them to their page.",
      "aliases": [
        "pairing code",
        "DIYA code"
      ]
    },
    {
      "slug": "doctor-link",
      "name": "Doctor link",
      "short": "A read-only link the family shares with the therapist. It works for 7 days, or until the family stops it.",
      "aliases": [
        "Doctor link",
        "doctor link",
        "read-only link"
      ]
    },
    {
      "slug": "egocentric-asymmetry",
      "name": "Egocentric asymmetry",
      "short": "(right found − left found) ÷ (all found). Positive means a bias to the right.",
      "aliases": [
        "Egocentric asymmetry"
      ]
    },
    {
      "slug": "egocentric-neglect",
      "name": "Egocentric neglect",
      "short": "Missing one side of space relative to your own body, usually the left: the left of the table, the room or the page.",
      "aliases": [
        "Egocentric neglect",
        "egocentric"
      ]
    },
    {
      "slug": "far-board",
      "name": "Far board",
      "short": "An optional second task for glasses, a virtual board 2 metres away, because neglect can differ near and far.",
      "aliases": [
        "Far board",
        "far board"
      ]
    },
    {
      "slug": "feel-neglect",
      "name": "Feel neglect",
      "short": "A setting that fades one side of whatever you look at, roughly how neglect feels from the inside: nothing seems missing.",
      "aliases": [
        "Feel neglect"
      ]
    },
    {
      "slug": "hemianopia",
      "name": "Hemianopia",
      "short": "Loss of half the field of vision. It can look like neglect on a search task, but it's a problem with seeing, not with attention. Purna can't tell the two apart.",
      "aliases": [
        "Hemianopia",
        "visual field loss",
        "hemianopia"
      ]
    },
    {
      "slug": "hint",
      "name": "Hint",
      "short": "The bell and the light. The first comes after a few seconds with nothing found while something still waits on the harder side; the second, a sweep of light, after the same time again. They point to a side, never to a lamp.",
      "aliases": [
        "Hint",
        "hints"
      ]
    },
    {
      "slug": "large-and-clear",
      "name": "Large and clear",
      "short": "An option for low vision or hearing: lamps 30% bigger, a brighter table and a louder bell. The table stays half left and half right.",
      "aliases": [
        "Large and clear"
      ]
    },
    {
      "slug": "leaf",
      "name": "LEAF",
      "short": "Lens Studio's automated test framework; Purna's Lens checks are written in it.",
      "aliases": [
        "LEAF"
      ]
    },
    {
      "slug": "left-spatial-neglect",
      "name": "Left spatial neglect",
      "short": "After a stroke on the right side of the brain, not noticing or responding to things on the left, even though the eyes work.",
      "aliases": [
        "Left spatial neglect",
        "spatial neglect",
        "left neglect",
        "neglect"
      ]
    },
    {
      "slug": "lens",
      "name": "Lens",
      "short": "An app for Snap's camera and glasses. Purna's version for glasses is one.",
      "aliases": [
        "Lens"
      ]
    },
    {
      "slug": "lens-studio",
      "name": "Lens Studio",
      "short": "Snap's tool for building Lenses.",
      "aliases": [
        "Lens Studio"
      ]
    },
    {
      "slug": "line-halving",
      "name": "Line halving",
      "short": "Marking where you think the middle of a line is; also called line bisection, a bedside test for neglect. People with left neglect usually mark to the right. Purna's optional warm-up reports the average shift as a percentage of half the line, positive to the right.",
      "aliases": [
        "Line halving",
        "line halving",
        "line bisection"
      ]
    },
    {
      "slug": "look-to-light",
      "name": "Look to light",
      "short": "An option for people who can't tap or pinch: resting on a lamp for 1.5 seconds lights it. A ring fills while it waits.",
      "aliases": [
        "Look to light"
      ]
    },
    {
      "slug": "next-session",
      "name": "Next session (the therapist's choice)",
      "short": "The level, side and hints a therapist chooses from the doctor link. They're used once, for the next round. The family can still play the usual one.",
      "aliases": [
        "Next session",
        "next session"
      ]
    },
    {
      "slug": "objects",
      "name": "Objects on the table",
      "short": "What stands on the table: clay lamps, cups without handles, or apples. Only the look changes; whole versus broken or bitten, and every number, stay the same.",
      "aliases": [
        "lamps, cups or apples",
        "Lamps, cups or apples"
      ]
    },
    {
      "slug": "occupational-therapy",
      "name": "Occupational therapy",
      "short": "The therapy that helps people do everyday activities again; it usually includes neglect training.",
      "aliases": [
        "Occupational therapy",
        "occupational therapist",
        "occupational therapy"
      ]
    },
    {
      "slug": "patient-bench",
      "name": "Patient bench",
      "short": "Purna's set of four scripted, simulated searchers (healthy, left neglect, object neglect, right neglect) that play the real engine to check the measures. Not patients.",
      "aliases": [
        "Patient bench",
        "patient bench",
        "simulated players",
        "scripted searchers"
      ]
    },
    {
      "slug": "pinch",
      "name": "Pinch",
      "short": "Touching thumb and finger together to select something in a headset or glasses. It works from a hand resting in the lap, so no one has to reach across their body.",
      "aliases": [
        "Pinch",
        "pinch"
      ]
    },
    {
      "slug": "possible-slip",
      "name": "Possible slip",
      "short": "A broken one touched within a second of, and right next to, the last one lit. That's more likely a slip of the hand than missing the gap, so Purna marks it with a ?. It still counts; the therapist judges it.",
      "aliases": [
        "Possible slip",
        "possible slips",
        "possible slip"
      ]
    },
    {
      "slug": "post-stroke-fatigue",
      "name": "Post-stroke fatigue",
      "short": "Lasting tiredness after a stroke that rest doesn't fully fix. It affects about half of stroke survivors, which is why Purna has a pause, a break reminder and one question at the end of a round.",
      "aliases": [
        "Post-stroke fatigue",
        "post-stroke fatigue"
      ]
    },
    {
      "slug": "practice-not-treatment",
      "name": "Practice, not treatment",
      "short": "Purna is a way to practise a scanning task and see the results. It doesn't diagnose or treat, and it isn't a medical device.",
      "aliases": [
        "Practice, not treatment",
        "not a medical device"
      ]
    },
    {
      "slug": "replay",
      "name": "Replay",
      "short": "After a round, a line draws the search in the order things were found, and rings mark the ones still waiting.",
      "aliases": [
        "Replay",
        "replay"
      ]
    },
    {
      "slug": "revisit",
      "name": "Revisit",
      "short": "Touching a lamp that's already lit.",
      "aliases": [
        "Revisit",
        "revisits"
      ]
    },
    {
      "slug": "right-spatial-neglect",
      "name": "Right spatial neglect",
      "short": "Neglect of the right side, after a stroke on the left side of the brain. Less common and usually milder than left neglect, and often missed because those patients may have aphasia. Purna mirrors its hints for it.",
      "aliases": [
        "Right spatial neglect",
        "right neglect",
        "right-sided neglect",
        "right-side neglect"
      ]
    },
    {
      "slug": "smooth-pursuit",
      "name": "Smooth pursuit",
      "short": "Following a moving object with the eyes. Purna's warm-up only moves toward the neglected side, because pursuit that way can reduce neglect while pursuit away from it may worsen it.",
      "aliases": [
        "Smooth pursuit",
        "smooth pursuit"
      ]
    },
    {
      "slug": "spatial-neglect",
      "name": "Spatial neglect",
      "short": "Not noticing or responding to one side of space after a brain injury, even though the eyes work. Usually the left side, after a stroke on the right of the brain; sometimes the right. Also called hemispatial neglect or unilateral neglect.",
      "aliases": [
        "Spatial neglect",
        "spatial neglect",
        "hemispatial neglect",
        "unilateral neglect"
      ]
    },
    {
      "slug": "spectacles",
      "name": "Spectacles",
      "short": "Snap's see-through augmented-reality glasses. The newest are sold as SPECS.",
      "aliases": [
        "Spectacles",
        "Snap Spectacles",
        "SPECS"
      ]
    },
    {
      "slug": "time-by-third",
      "name": "Time by third",
      "short": "The average seconds it took to find one in the left, centre and right thirds of the table.",
      "aliases": [
        "Time by third",
        "time per third"
      ]
    },
    {
      "slug": "trend-band",
      "name": "Trend band",
      "short": "The shaded band on the progress chart: the person's usual change from one session to the next. A change inside it may be chance.",
      "aliases": [
        "Trend band",
        "shaded band",
        "day-to-day band"
      ]
    },
    {
      "slug": "head-turn",
      "name": "Turned to look (head turn)",
      "short": "How far someone turns to look left or right, in degrees. In a headset or glasses it's the head, not the eyes. On a screen it's the view, turned by hand.",
      "aliases": [
        "Turned to look",
        "Head turn",
        "head yaw",
        "head turn",
        "yaw"
      ]
    },
    {
      "slug": "wcag",
      "name": "WCAG",
      "short": "The Web Content Accessibility Guidelines, the international standard for accessible websites. Purna's site is checked against WCAG 2.1 level AA.",
      "aliases": [
        "WCAG",
        "WCAG 2.1"
      ]
    }
];

export const termBySlug = (slug: string) => GLOSSARY.find((t) => t.slug === slug);
