// What could go wrong with Purna, what it does about it, and what's left. docs/16-RISKS.md has the same rows, with the file
// each control lives in; web-test/trust.test.tsx keeps the two the same, and checks that the controls are still there.

/** Who has to watch for it: whoever sits with the person, their therapist, or Harsh, who runs Purna. */
export type Who = "family" | "therapist" | "harsh";
/** How bad it could get: 1 upsets, exposes or lets someone down, 2 sends care the wrong way, 3 injures, 4 costs a life. */
export type Level = 1 | 2 | 3 | 4;
export interface Risk { title: string; level: Level; how: string; worst: string; does: string[]; left: string; who: Who[] }

export const RISKS: { h: string; list: Risk[] }[] = [
  {
    h: "What could hurt them",
    list: [
      {
        title: "A stroke during practice", level: 4, who: ["family"],
        how: "Someone has another stroke while they practise. It can look like tiredness, or like a bad round.",
        worst: "Help comes too late.",
        does: ["The [safety page](/docs/safety) begins with the signs of a stroke, and opens without the internet on a device that has played before.", "Every round ends with how that felt, and answering “Dizzy” shows those signs at once and says to call the emergency number.", "When less is found than at the start, the family’s page says to tell their doctor or therapist that week, and to call the emergency number if it came on suddenly.", "The therapist’s list watches both sides for a sudden drop, and puts one on the side they usually notice first.", "The emergency line stands at the foot of every public page."],
        left: "Purna doesn’t watch the person. It can’t recognise a stroke, and it can’t call for help.",
      },
      {
        title: "A seizure", level: 4, who: ["family"],
        how: "In one large review, [about 1 in 10 people](https://doaj.org/article/61eb6837ea194f9a896517436d04e9a0) developed epilepsy after a stroke. Flashing light can bring a seizure on in some people.",
        worst: "An injury, or a seizure that doesn’t stop.",
        does: ["Nothing changes brightness more than three times a second, [the limit that protects people](https://www.w3.org/WAI/WCAG20/Understanding/three-flashes-or-below-threshold) whose seizures come from light. A hint is one slow swell.", "The first screen of a round and the safety page ask anyone who has ever had a seizure to see their doctor first. The safety page says what to do if one comes."],
        left: "A seizure can come by itself, with or without a screen.",
      },
      {
        title: "A fall from the chair", level: 3, who: ["family", "therapist"],
        how: "Some people lean to one side without noticing, and turning to look can shift them further. In one hospital [14 of 74 people with neglect fell](https://pmc.ncbi.nlm.nih.gov/articles/PMC4519421) during their stay, and 1 of 34 without it.",
        worst: "A broken hip, or a head injury.",
        does: ["The first screen asks that someone sits with them.", "The safety page asks for a steady chair with a back, for nobody to stand or walk, and for the therapist’s advice first if they lean.", "Nothing asks for a quick move, and on a screen nobody has to reach.", "After a headset people [can sway more for a minute or two](https://www.academia.edu/45111503/Altered_postural_stability_in_elderly_women_following_a_single_session_of_head_mounted_display_virtual_reality), so its last words, the page after it and the safety page all say: stay sitting for two minutes, then get up slowly."],
        left: "Purna can’t see how somebody is sitting. The right chair is for their therapist to say.",
      },
      {
        title: "Dizziness, sickness or a sore neck", level: 3, who: ["family", "harsh"],
        how: "A view that moves can make people dizzy, most of all in a headset, and a headset is a weight on the neck.",
        worst: "A fall, or a day of feeling ill.",
        does: ["Every round ends with one question: fine, tired or dizzy. “Dizzy” says to stop for today, offers no other round, and suggests an easy one next. The therapist sees it when they open the page.", "What a therapist has chosen for every round steps aside after “Dizzy”, until they’ve set it again.", "In a headset the table and the room stand still, and nothing is fixed to the head. After “Dizzy” it says when to call for help, and waits until that can have been read.", "On a screen the arrows do it all, with no turn of the head.", "The warm-up with things to follow is slow, and off until somebody switches it on. “Dizzy” switches it off again, and it never comes on a device that asks for less motion.", "The [safety page](/docs/safety#with-a-headset-or-glasses) says who shouldn’t wear one at all, and who should ask a doctor first. The [headset page](/docs/headsets#before-the-very-first-time) has a first minute with nothing on it."],
        left: "The headset and glasses versions have only been tested on a computer, so nobody knows how they feel. Until that’s tested, nobody with neglect should wear a headset with Purna.",
      },
      {
        title: "Too much in one go", level: 2, who: ["family"],
        how: "[Nearly half](https://pubmed.ncbi.nlm.nih.gov/36314998/) of the people who have had a stroke live with fatigue, and a search takes effort even when it looks easy.",
        worst: "A day lost to exhaustion, or practice given up.",
        does: ["The search in a round of practice ends after 90 seconds at the latest, and can be paused or ended at any moment.", "After ten minutes Purna suggests a rest.", "“Tired” keeps the next round at the same level, and the therapist sees it when it happens often.", "What a therapist has chosen for every round is no harder than Purna’s own for a day after “Tired” or “Dizzy”."],
        left: "Purna suggests a rest and doesn’t lock anyone out. When to stop is for the two at the table.",
      },
      {
        title: "Something real on the table", level: 3, who: ["family"],
        how: "In a headset or glasses the lamps stand on their own table, next to whatever is there: hot tea, a candle, a knife. On the side they miss, they won’t see it.",
        worst: "A burn, or a cut.",
        does: ["The safety page asks for a clear table before every round, and for real lamps, candles and open flames to be kept away.", "Where the headset can show it, their own table stays in view."],
        left: "Purna can’t see what’s on the table. Somebody has to clear it, every time.",
      },
      {
        title: "Watching from far away, as if that were enough", level: 3, who: ["family"],
        how: "With [watching along](/along), somebody in another town can see a whole round as it happens. It’s easy to feel that this is company enough.",
        worst: "They slip from the chair or feel ill, and nobody is beside them.",
        does: ["The page for watching says to make sure that someone is with them, before the round begins.", "Whoever watches can pause the round, and the person is told that they did.", "The page that plays asks for someone to sit with them, whether anybody watches or not."],
        left: "Purna can’t tell whether anybody else is in the room.",
      },
    ],
  },
  {
    h: "What could mislead",
    list: [
      {
        title: "A good round taken as “safe to drive”, or “it’s gone”", level: 4, who: ["family", "therapist"],
        how: "Someone finds everything, and it feels like the all-clear. But Purna is a few minutes at a table, and a road is something else. The authors of [a position paper on driving after a stroke](https://pmc.ncbi.nlm.nih.gov/articles/PMC7650052/) rate the risk of an accident with neglect as high.",
        worst: "A crash.",
        does: ["Wherever a page shows a result, it says “Practice result, not a diagnosis”. The picture of a flower that a family can send says “A round of practice, not a test”.", "When everything is found from the first round to the last, the family’s page says that it doesn’t mean it’s gone, and that driving and being alone are still for the doctor to decide.", "When more is being found, the family’s page adds that this doesn’t say anything yet about daily life.", "The guide to [a safer home](/guides/a-safer-home) says that driving is the doctor’s decision, and that until they’ve said yes the answer is no."],
        left: "A full flower is a relief to see, and no line under it can stop that. A talk with the doctor can.",
      },
      {
        title: "Too much read into a small change", level: 2, who: ["therapist", "family"],
        how: "[A check](/docs/measures#the-check) is the same kind of table every time, so one can be laid beside the last. Two more found looks like progress, and two fewer like a setback.",
        worst: "A change of plan, or a heavy heart, that only chance brought.",
        does: ["The family’s page and the therapist’s both say that a small change can be chance, and that nobody knows yet how much a check moves by itself.", "The four tables of a check ask the same of a person. Tests hold them to it on every change.", "It’s called a check, and never a test or a score."],
        left: "How much a check moves by itself can only be measured with people. Until it has been, one or two either way says little.",
      },
      {
        title: "A missing visual field taken for neglect", level: 2, who: ["therapist"],
        how: "Both [make people miss things on one side](/guides/neglect-or-visual-field-loss), and a stroke can cause either one, or both.",
        worst: "Practice for the wrong problem, while the real one goes unexamined.",
        does: ["The safety page says to find out which one it is before practice starts.", "When someone finds everything but is slow on one side, the therapist’s page suggests checking the visual field.", "A simulated player with a missing field is part of the tests, and mustn’t come out looking like neglect."],
        left: "Purna can’t tell the two apart in a real person. That takes a clinician, and a test of what each eye sees.",
      },
      {
        title: "Practice takes the place of therapy", level: 2, who: ["family"],
        how: "Purna is free and always there. A therapist can be far away, or booked for months.",
        worst: "Help they need is never asked for.",
        does: ["The first step for families is to ask their therapist.", "Their page has questions ready for the next visit.", "The safety page and the terms say that Purna replaces neither a doctor nor a therapist."],
        left: "Where there’s no therapist to ask, Purna can’t fill the gap.",
      },
      {
        title: "The wrong side is set", level: 2, who: ["family", "therapist"],
        how: "Left is set from the start, because [missing the left is more common](https://doi.org/10.1016/j.rehab.2020.10.010). Someone who misses the right presses Start without changing it.",
        worst: "Weeks of hints from the side they already notice. With the warm-up on, following things the wrong way may make neglect worse.",
        does: ["The choice of side stands next to Start, on the first screen.", "When more is missed on the other side, the therapist’s page says that the wrong side may be set.", "The therapist can set the side for the next round.", "The warm-up can’t be switched on without saying which side, asks for the therapist’s advice first, and doesn’t come when the round is for the other side."],
        left: "That warning needs three rounds, and a therapist who looks. The family’s page doesn’t give it.",
      },
      {
        title: "The bell is heard on the wrong side", level: 2, who: ["therapist"],
        how: "A sound from the missed side [helps people look there](https://doi.org/10.1016/j.cortex.2021.12.009) if their hearing isn’t affected too. If it is, the bell can go unheard, or seem to come from the other side. So can one from headphones worn the wrong way round.",
        worst: "The hint points the wrong way, round after round.",
        does: ["A sound check plays six bells, three from each side, and suggests light alone if they aren’t placed well.", "A hint always comes with words, and with light too unless somebody chose the bell alone."],
        left: "The sound check waits in Settings, and nobody is made to do it. It’s a quick look at the hint, not a hearing test.",
      },
      {
        title: "Waiting for the bell, not searching", level: 2, who: ["therapist"],
        how: "If the bell always comes, someone may learn to sit and wait for it.",
        worst: "The number goes up, and the search doesn’t change.",
        does: ["What was found after a hint is marked and counted by itself.", "When that share grows while the total holds, the therapist’s page says that they may be waiting for the hint.", "The steady light fades as they manage without hints, and the wait before a bell follows their own pace."],
        left: "Whether people come to lean on the bell is something only a study can show.",
      },
      {
        title: "A wrong number, from a mistake in the code", level: 2, who: ["harsh", "therapist"],
        how: "A change to the software miscounts, or puts a find on the wrong side.",
        worst: "Someone decides about care on a number that isn’t true.",
        does: ["One engine does the counting everywhere, and simulated players with known habits test every change to it.", "Every finding on the therapist’s page shows its rule and its numbers.", "The search itself can be played back, and counted by eye."],
        left: "A mistake that is wrong in the same way every time could slip through. The numbers haven’t been laid beside a paper test of the same person yet.",
      },
      {
        title: "Help from whoever watches", level: 2, who: ["family", "therapist"],
        how: "Whoever watches along sees which ones are still missing, and it’s hard not to say so.",
        worst: "More is found than they’d have found alone, and it’s taken for progress.",
        does: ["In a check, the page for watching says that this round measures, and to let them finish it on their own.", "It can pause a round and finish it. It can’t light anything, ring the bell or show them where to look."],
        left: "A hint that somebody says out loud can’t be counted. Therapists should ask whether anyone helped.",
      },
      {
        title: "A hand the headset can’t see", level: 2, who: ["family", "therapist"],
        how: "Cameras lose a hand under a sleeve, in poor light, or held close to the body. Someone presses, and nothing happens.",
        worst: "Lamps they saw and couldn’t press read as lamps they missed.",
        does: ["After ten seconds without a hand in sight they’re asked to lift it, and the round waits: no hint comes, and no time runs out.", "If it still isn’t seen, they can look at one and hold still instead.", "The therapist’s page says how often that happened, and for how long."],
        left: "Purna can’t tell a pinch the headset overlooks from no pinch at all. This has only been tried in simulators.",
      },
    ],
  },
  {
    h: "What could upset them, or let them down",
    list: [
      {
        title: "Distress at what they miss", level: 1, who: ["family", "therapist"],
        how: "[Many people don’t know](https://pmc.ncbi.nlm.nih.gov/articles/PMC3039433) that they miss a side. Seeing it can come as a shock.",
        worst: "Shame, and no wish to try again.",
        does: ["During a round there’s no score, no clock and no sound for failing.", "It ends with a flower, however much was found.", "The therapist can choose one plain line in place of the picture of the search."],
        left: "Empty petals still show what was missed. Some people will mind.",
      },
      {
        title: "Stuck in a check, with no hint coming", level: 1, who: ["family"],
        how: "A check has no bell and no light, because they’d find for the person what it’s there to see. Someone can search on and on, and find nothing more.",
        worst: "Five long minutes that feel like failing an exam.",
        does: ["On a screen, **Done** and **Pause** are in view the whole time.", "It ends by itself after five minutes, and then asks how it felt, like any round.", "The first screen asks that someone sits with them."],
        left: "Purna can’t tell someone who’s stuck from someone who’s taking their time. Whoever sits with them can, and can end it.",
      },
      {
        title: "A family that pushes too hard", level: 1, who: ["therapist"],
        how: "Practice feels like the one thing they can do, so one more round follows another.",
        worst: "Quarrels, and practice that feels like an exam.",
        does: ["The family’s page says that resting days are fine. It gives no points, counts no streaks and sends no messages.", "After ten minutes, Purna suggests a rest.", "The [guide for carers](/docs/carers) says to praise the trying and not the number, and to stop if it causes stress."],
        left: "Purna sees rounds. It can’t see how anyone was spoken to.",
      },
      {
        title: "A link reaches the wrong person", level: 2, who: ["family", "harsh"],
        how: "An invite is forwarded, goes to the wrong number, or stays in the history of a shared computer.",
        worst: "A stranger reads every round. With a family’s invite they could also delete the page, and with a therapist’s link leave a note that looks like advice.",
        does: ["A therapist’s link stops by itself, after a week unless the family chose longer, or as soon as the family stops it. It can’t delete a round.", "The page needs no real name.", "**Delete everything** ends every link at once."],
        left: "There’s no second check, and no record of who opened a page. Whoever has a link can use it.",
      },
      {
        title: "Watched without knowing it", level: 2, who: ["family", "harsh"],
        how: "Someone shares a round without asking them first, or its six letters reach a person they weren’t meant for.",
        worst: "Somebody they wouldn’t have chosen sees them struggle, and can pause or finish the round.",
        does: ["Sharing starts only on the device that plays.", "For as long as anybody watches, a sign says so, on the side they notice. In a headset it’s said before the round begins, and it stands on the button that ends it.", "The letters stop when the page closes or somebody presses **Stop sharing**, and after two hours at the latest.", "No name goes with them, and nothing of it is kept."],
        left: "The sign says how many are watching, and not who they are.",
      },
      {
        title: "The family loses the invite, or the only device", level: 1, who: ["family"],
        how: "The phone is lost, the browser is cleared, or somebody signs out. Safari clears a website’s data by itself after seven days of use without a visit to it.",
        worst: "The rounds are still there, and nobody can open them. A page that was only on that device is gone.",
        does: ["Every phone that has the page can show the invite again.", "The first steps on a new page suggest inviting someone else.", "The whole page can be downloaded as a file.", "In Safari, the page says that it’s forgotten after seven days without a visit. An app on the home screen opens the same page, and keeps it.", "A page that’s only on one device says so, asks the browser not to clear it, and opens again from a copy."],
        left: "We never had the key, so we can’t make a new one. If nobody has it, or nobody took a copy, the family starts a new page.",
      },
      {
        title: "Purna is down, or there’s no internet", level: 1, who: ["harsh"],
        how: "A fault at Cloudflare or in a new version of Purna, or no signal at home.",
        worst: "A round is missed, or a therapist can’t open the page before a visit.",
        does: ["On a device that has played before, a round works without the internet.", "A saved round waits there, for 60 days at most, and goes out by itself.", "A check opens the live site once a day and after every release."],
        left: "The family’s page and the therapist’s need the internet. One person runs Purna, so nobody is on call at night.",
      },
    ],
  },
];

export const ALL = RISKS.flatMap((g) => g.list);
/** Its number, from 1: the same on the page and in the docs. */
export const numberOf = (r: Risk) => ALL.indexOf(r) + 1;
