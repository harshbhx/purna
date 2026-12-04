// The numbers the site quotes about itself, in one place so every page agrees.
// Change them here, then copy them by hand into README.md, JUDGES.md and devpost/STORY.md.
export const FACTS = {
  /** Personal emails sent to researchers and clinicians, one question each. */
  emails: 200,
  /** Researchers and clinicians who wrote back. */
  repliers: 21,
  /** Pull requests merged from that feedback. */
  feedbackPrs: 18,
  /** Automated tests (engine, server, web components, end to end); main runs all of them. */
  tests: 401,
  /** The film (2 min 55 s), public on YouTube. The older 3-minute briefing for clinicians is https://youtu.be/wvKXAjDY38M. */
  video: "https://youtu.be/oKjmy5_09wc",
  compare: "https://github.com/harshbhx/purna/compare/v1.0-before-feedback...v2.0-after-feedback",
} as const;

export interface FeedbackEntry {
  who: string;
  /** True when the person agreed in writing to be named. */
  named: boolean;
  said: string;
  changed: string;
  pr: number;
}

/** What each reply said (in our words) and what it changed. Named only with written permission. */
export const FEEDBACK: FeedbackEntry[] = [
  { who: "A neuropsychologist who leads a neurovisual rehabilitation service", named: false, said: "With auditory neglect, a bell from the left can go unheard or be heard on the wrong side. And nothing supports a fixed six-second wait.", changed: "A 20-second sound check, the therapist's choice of bell, beam or both, and a wait that adapts to the person and is logged. He asked that the published work be cited rather than the emails: Kaufmann, Cazzoli et al., Cortex 2022, and Cazzoli et al., Brain Communications 2021.", pr: 139 },
  { who: "Dr. Ivan De Boi and colleagues, University of Antwerp", named: true, said: "Targets that adapt to each person make two sessions hard to compare. Compare maps over time instead.", changed: "The rules that place the lamps stay fixed, and the therapist sees the attention map over time, one row per session.", pr: 141 },
  { who: "Dr. Peii Chen, Kessler Foundation", named: true, said: "How would someone with a visual field cut but no neglect score? What does that say about specificity?", changed: "A simulated player with hemianopia on the test bench, which the measures don't read as neglect, and plain words that Purna diagnoses neither.", pr: 143 },
  { who: "Dr. Peii Chen, in a second email", named: true, said: "Define and measure neglect first. Without an outcome measure you can't show it got better.", changed: "KF-NAP Plus, scored by a trained examiner, is the outcome measure for any pilot. Purna also reports where the search started.", pr: 145 },
  { who: "Dr. Sylvia Latarnik, Cognitive Neurology, University Hospital Cologne", named: true, said: "A line-halving mark couldn't be corrected once placed. Apraxia rarely stops head turns; pointers and buttons are the trouble.", changed: "Marks can be moved or undone. For apraxia the guide suggests look to light, with a family member alongside.", pr: 149 },
  { who: "Dr. Brigitte Kaufmann, University of Lucerne", named: true, said: "No single delay suits everyone; let the therapist tune the bell or switch it off. Keep training apart from assessment.", changed: "The therapist sets how loud the bell rings. The pilot plan uses blinded before-and-after tests, never Purna's own numbers.", pr: 151 },
  { who: "A neuropsychologist who validated the Mean Position of Hits", named: false, said: "Twelve targets give only a coarse picture of the bias. Use more if you can.", changed: "A Dense level with 20 whole and 20 chipped lamps, for a finer Centre of Cancellation.", pr: 153 },
  { who: "Dr. Shay Ofir-Geva, Loewenstein Rehabilitation Medical Center", named: true, said: "Record which hand is used. And the chipped lamps look too much like the whole ones.", changed: "Every pinch on the glasses records its hand, the chip is wider, and a short practice teaches the difference first.", pr: 157 },
  { who: "Dr. Edwin Dalmaijer, University of Bristol", named: true, said: "Many attempts to treat neglect, drugs included, haven't worked well, so the odds are low on past evidence. AR could also point out things on the neglected side, so it helps even if practice doesn't.", changed: "The site says plainly that whether practice helps is unknown, and an assist mode is on the roadmap as a second route.", pr: 164 },
  { who: "A neuropsychologist at a Dutch university who studies XR training for neglect", named: false, said: "Feedback for unsupervised sessions should be designed with clinicians. A web search made Purna look commercial.", changed: "Co-designing the feedback with clinicians is now a next step, and the site says Purna is free, open source and not for sale.", pr: 164 },
  { who: "The same neuropsychologist, after trying the prototype", named: false, said: "Keep the feedback at the end as simple as possible: with severe neglect, a replay of the search may be missed too. And people reach the top score even on harder tasks.", changed: "The therapist can choose one plain line instead of the replay, and a Challenge level sits above Hard, with drifting lamps first and a longer wait before a hint.", pr: 175 },
  { who: "A senior researcher in neglect assessment at a Dutch university medical centre", named: false, said: "Report the absolute Centre of Cancellation as well as the directional one, so a bias the other way, which may be overcompensation, shows up too.", changed: "The therapist view and the CSV show the absolute Centre of Cancellation beside the directional one.", pr: 175 },
  { who: "A professor of physiotherapy who coordinates a stroke rehabilitation centre in India", named: false, said: "Promising for monitoring neglect over time. Without the glasses the browser version is hard to picture, and the instructions ask a lot of a family carer.", changed: "Try it now opens with a clip of what the glasses show, three plain steps and one Start button; the settings moved to a section for the therapist.", pr: 181 },
  { who: "A professor who models recovery after stroke", named: false, said: "Track how much of the neglected side is found before the cue, with the delay and difficulty kept the same, and check transfer to an everyday task.", changed: "Every session reports how many lamps on the neglected side were found before the first hint, in the therapist view and the CSV; the pilot plan adds a real-tray check.", pr: 183 },
  { who: "A researcher who ran a VR trial for neglect", named: false, said: "The wait before the bell is a threshold between normal searching and neglect: set it from data with older adults and stroke survivors without neglect.", changed: "The pilot plan sets the default wait from those groups first, and more salient lamps are on the roadmap.", pr: 183 },
  { who: "A physical therapy researcher at a medical university in Japan", named: false, said: "Checking the sense of vertical first isn't essential; a steady body matters more. With a marked lean, use a supportive chair; otherwise let the head and trunk move freely.", changed: "The safety guide asks for a steady chair with a back, a supportive one and the therapist's say if the person leans or pushes to one side, and free head and body turns otherwise.", pr: 185 },
  { who: "Dr. Ofir-Geva, in a second email", named: true, said: "With no time limit, people can simply learn a cancellation task. A speeded target-or-distractor task, such as Starry Night, is much harder to learn.", changed: "The pilot plan adds a timed, hard-to-learn task to the before-and-after tests, so a gain on Purna isn't mistaken for less neglect.", pr: 189 },
  { who: "A researcher in biorobotics who places neglect targets in 3D", named: false, said: "A table gives less control over placement and depth than a virtual layout. With lamps anchored by the glasses, check that they stay put over time, as the head moves, and after the glasses are put back on.", changed: "The pilot plan measures how far the lamps drift within a session and after re-wearing, before comparing one session with the next.", pr: 189 },
  { who: "A postdoctoral researcher who co-designed an audiovisual cue task for neglect", named: false, said: "A bell that comes only after a stall may teach some people to wait for it instead of searching. Report cued and uncued finds apart, and try a central tone with no direction now and then.", changed: "Every find after a hint is counted by side, and an optional bell from the middle rings for every second first hint, with no beam.", pr: 191 },
  { who: "Dr. Eugénie Lhommée, CHU Grenoble Alpes (informal feedback, not an endorsement)", named: true, said: "Don't tell whole and chipped lamps apart by colour, or the task tests colour, not spatial attention. And look beyond the scales: head movements, search strategy, where omissions fall.", changed: "Whole and chipped now differ only in shape, on the glasses and the site. The pilot plan compares change with the Catherine Bergego Scale and studies those measures in their own right.", pr: 195 },
  { who: "A researcher on line bisection and its scoring", named: false, said: "With five lines, use the mean deviation only. Centre the lines on average, and prefer longer lines.", changed: "Each set of lines to halve is centred on the table exactly; the lines stay 18–30 cm, which he called a very good range.", pr: 193 },
  { who: "Dr. Eleonora Grande, IRCCS Neuromed, Italy (feedback on a design, not an endorsement)", named: true, said: "A table task practises the space around the person, not their own body. An AR task inspired by the Fluff Test could cover personal neglect.", changed: "The site says plainly that Purna covers peripersonal space only. An AR Fluff-style task is on the roadmap, not built.", pr: 197 },
];
