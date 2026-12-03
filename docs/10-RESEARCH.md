# 10 — Research: why we built Purna this way

Every design choice in Purna traces back to a source. This file is the evidence behind the pitch, the README and the video. Keep it current (rules at the bottom).

Last updated: 30 Nov 2026.

---

## 1. The story in five lines

1. After a stroke, many people stop attending to the left half of space (spatial neglect). Their eyes work; their attention doesn't, and they usually don't know it.
2. Therapists train it with scanning exercises and paper cancellation sheets. These help scanning, but they're small, on paper, in a clinic, and blind to head movement.
3. In India most stroke survivors never reach that clinic: therapists are scarce and rehab is concentrated in cities.
4. Purna moves the proven exercise onto the patient's own table, on glasses whose narrow view turns "look left" into a physical head turn the Lens can measure.
5. It respects what the research says doesn't work (family as therapist, overclaiming) and what does (side cues not answers, leftward motion, feedback that builds awareness).

---

## 2. The problem

| # | Finding | Source | How Purna uses it |
|---|---|---|---|
| P1 | Neglect follows roughly 40% of right-hemisphere and 20% of left-hemisphere strokes | [UEA review](https://ueaeprints.uea.ac.uk/id/eprint/78250/1/Accepted_Manuscript.pdf) | Left side is the default; right-side mode is a later option |
| P2 | Daily life breaks on the affected side: food left on the plate, words missed, bumping the door frame; families are upset when the person doesn't look at them | [StrokEngine](https://strokengine.ca/en/?p=3486) | The thali/plate story in the pitch; the dining table as the setting |
| P3 | Patients who aren't aware of their deficit struggle with strategy training; awareness problems and neglect often occur together and worsen outcomes | [Kortte & Hillis](https://pmc.ncbi.nlm.nih.gov/articles/PMC3039433) | The replay: show him his own search instead of telling him |
| P4 | Fixation feedback (showing patients where they looked during search) improved neglect and self-awareness more than usual occupational therapy in a crossover study | [Kobe University thesis](https://da.lib.kobe-u.ac.jp/da/kernel/D1008330/D1008330.pdf) | Replay thread + missed diyas pulsing |

## 3. The India context

| # | Finding | Source | How Purna uses it |
|---|---|---|---|
| I1 | About 1.6 million people have a stroke in India each year; the vast majority get no formal rehabilitation | [ATTEND press release](https://www.eurekalert.org/news-releases/532285) | Home practice is the point |
| I2 | In a multicentre Indian study (INSPIRE), 76% got physiotherapy, 17% speech therapy and only 7.6% occupational therapy | [INSPIRE](https://pubmed.ncbi.nlm.nih.gov/37114983/) | Neglect is usually an OT problem, and OT is the scarcest; Purna extends the therapist between visits |
| I3 | India has about 1,000 physiatrists and 150 designated rehabilitation facilities | [WHO STARS review](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2921226767) | The doctor link lets one therapist follow many patients remotely |
| I4 | Neurorehabilitation in India lacks skilled professionals, has poor access and a rural-urban divide | [Gandhi et al. 2025](https://e-space.mmu.ac.uk/640396/1/Unmet%20needs%20of%20neurorehab_IRJ.pdf) | Same |
| I5 | **Family-led rehabilitation (ATTEND, 14 hospitals in India) did not reduce death or dependency**; the authors don't support shifting rehab tasks to family caregivers | [ATTEND, Lancet 2017](https://researchonline.lshtm.ac.uk/4052645) | Family role is visibility and encouragement; the therapist runs therapy |

## 4. What the therapy evidence says

| # | Finding | Source | How Purna uses it |
|---|---|---|---|
| E1 | Visual scanning training improves visual scanning | [NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK585577/) | The core task is scanning practice |
| E2 | Evidence that neglect interventions improve daily-life independence is very uncertain (Cochrane) | [Cochrane review](https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/) | Pitched as practice + measurement, never treatment; "not a diagnosis" line on the report |
| E3 | German neurology guidelines recommend active exploration and smooth pursuit training; leftward pursuit reduces neglect while rightward may worsen it | [VR eye-movement training review](https://www.elsevier.es/es-revista-international-journal-clinical-health-psychology-355-articulo-virtual-reality-eye-movement-training-S1697260025000870) | Drift moves leftward only, enforced by a unit test |
| E4 | Optokinetic stimulation projected onto a see-through head-mounted display improved hemispatial neglect | [Choi et al. 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4678567) | The direct precedent for glasses |
| E5 | Home visuomotor training: 2 supervised sessions, then 10 self-run sessions over 2 weeks | [Rossit et al. 2017](https://research-portal.uea.ac.uk/en/publications/efficacy-of-home-based-visuomotor-feedback-training-in-stroke-pat/) | The therapist runs session 1; the patient self-runs after |
| E6 | Prism adaptation was delivered at home with help from caregivers and family | [Fortis et al. 2018](https://archive-ouverte.unige.ch/unige:114458) | The carer starts the session; therapy design stays the therapist's |
| E7 | Survivors, carers and clinicians were positive about self-administered VR telerehabilitation for neglect | [UEA end-user study](https://ueaeprints.uea.ac.uk/id/eprint/76987/1/Accepted_Manuscript.pdf) | Supports self-run sessions and Purna Family |
| E8 | Home-based computerised neglect therapy (c-SIGHT) is being trialled as telerehabilitation | [NCT04752982](https://clinicaltrials.gov/study/NCT04752982) | Home neglect therapy is an active research direction |

## 5. How Purna measures

| # | Finding | Source | How Purna uses it |
|---|---|---|---|
| M1 | The Ota test separates egocentric (your left) from allocentric (each object's left) neglect using shapes with a gap on the left or right | [Ota et al. via PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358702) | Whole vs chipped diyas, chips on both sides |
| M2 | The Apples test scores egocentric asymmetry from targets missed by side and allocentric asymmetry from false positives by gap side | [Apples test](https://pmc.ncbi.nlm.nih.gov/articles/PMC3486857/figure/pone-0047821-g001), [scoring](https://pmc.ncbi.nlm.nih.gov/articles/PMC6487998/figure/fig3) | Report tiles 1 and 2 |
| M3 | Paper tests only assess near space; neglect can be worse in far space | [Guilbert et al. 2024](https://hal-universite-paris-saclay.archives-ouvertes.fr/LISN/hal-04356042) | Far board at 2 m (add-on) |
| M4 | Search organisation (order, crossings) is a useful measure of multi-target search beyond counts | [CancellationTools](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4636511/) | Search-order score, path crossings, revisits |
| M5 | A VR cancellation task correlated with paper tests; Centre of Cancellation summarises spatial bias | [VR cancellation pilot](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7263018/) | Centre of Cancellation on the report |
| M6 | VR batteries can test near and far space | [EPFL](https://link.springer.com/article/10.1186/s12984-023-01156-1) | Far board design |
| M7 | An acute Centre of Cancellation above 0.081 on the Bells Test (0.083 on Letter Cancellation) indicated neglect after right-hemisphere stroke; not validated for chronic patients | [Rorden & Karnath 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3129646) | The dashed reference line in the therapist view, labelled as paper-test context only |
| M8 | Fixed cut-offs give false positives that depend on how many targets were cancelled: 10–30% for left-right difference scores and 10–90% for Centre of Cancellation | [J Int Neuropsychol Soc 2020](https://www.psy.ox.ac.uk/publications/1098321) | Why Purna shows references as context, never as a pass/fail line, and watches change over time |
| M9 | The Apples Test has standardised cut-offs for its egocentric and allocentric asymmetry scores (Italian norms: omission difference ≥ 3 and commission difference ≥ 2 are pathological), specific to that test | [Mancuso et al. 2015, Neurol Sci](https://iris.uniroma1.it/bitstream/11573/780999/1/Mancuso_Italian_2015.pdf) | The therapist view says those cut-offs don't carry over to Purna's 12 + 12 diyas |

## 6. Prior art (credit it)

| # | What | Source | How Purna differs |
|---|---|---|---|
| A1 | **Negami**: tablet AR app for neglect; patients rated it well on motivation, satisfaction and fun; tested in a randomised trial | [JMIR Serious Games 2023](https://games.jmir.org/2023/1/e40651), [RCT](https://homepage.uni-tuebingen.de/karnath/pdfs_Pub/Stammler%20et%20al_Arch%20Phys%20Med%20Rehabil_2023.pdf) | Purna is hands-free and head-worn; the head turn is the exercise and a measurement |
| A2 | VR neglect batteries and VR telerehab | E7, M5, M6 | VR hides the real home; Purna uses the real table |
| A3 | Halo (Harsh, 2nd place, Build With AI: Basics) | [devpost.com/software/halo-az5yd4](https://devpost.com/software/halo-az5yd4) | Same values: an invisible disability, honest uncertainty, "a wrong hint is worse than no hint". Face recognition is out of scope here, so Halo itself wasn't ported |

## 7. Platform and privacy facts that shaped the design

| # | Fact | Source | Effect |
|---|---|---|---|
| S1 | Fetch works in the preview only with Device Type Override = Spectacles | [Snap: Internet Access](https://developers.snap.com/spectacles/about-spectacles-features/apis/internet-access) | Send to family can be demoed; Logger fallback |
| S2 | Using the internet disables access to camera frames, location and audio in that Lens | same | Purna needs none of them |
| S3 | Processed data (hand joints, surfaces) is not counted as camera use | [Snap: Permissions](https://developers.snap.com/spectacles/permission-privacy/overview?lang=en-US) | Pinch + internet is allowed |
| S4 | Snap Cloud (Supabase) is in alpha with case-by-case access | [Snap Cloud overview](https://developers.snap.com/spectacles/about-spectacles-features/snap-cloud/overview) | Purna Family runs on Cloudflare |
| S5 | DPDP Act consent must be free, informed, specific, unambiguous and withdrawable | [K&S summary](https://ksandk.com/data-protection-and-data-privacy/data-privacy-compliance-healthcare-healthtech/) | Sharing off by default; delete-all; expiring doctor links |
| S6 | Content should not flash more than three times in any one second (WCAG 2.3.1, the photosensitive-seizure limit) | [W3C, Understanding SC 2.3.1](https://www.w3.org/WAI/WCAG20/Understanding/three-flashes-or-below-threshold) | Nothing in the Lens changes brightness more than three times a second; the drift glow is a smooth 1 Hz |
| S7 | A meta-analysis of 128 studies found post-stroke early seizures in about 7% and post-stroke epilepsy in about 10% of people | [Nandan et al. 2023, J Int Med Res](https://doaj.org/article/61eb6837ea194f9a896517436d04e9a0) | Why the flash limit and the seizure warning matter more than usual for Purna's users |
| S8 | Snap: consult a doctor before using Spectacles if prone to seizures or with a serious medical, vision or psychiatric condition; stop at dizziness, nausea, eye strain; take regular breaks; use in a safe space clear of obstacles and open flames; keep away from medical implants | [Spectacles '24 safety warnings](https://support.spectacles.com/hc/en-us/articles/26661227553300-Safety-Warnings-Spectacles-24) | The safety page, the setup-panel reminder, and "talk to your doctor first" |
| S9 | Spectacles are for users 18 and over | [Spectacles: Age Restrictions](https://support.spectacles.com/hc/en-us/articles/30247528956052-Age-Restrictions) | Purna is for adults only; the privacy page says it isn't for children |
| S10 | India's DPDP Rules were notified on 14 Nov 2025 with an 18-month phase-in; people can ask for access, correction and erasure and nominate someone; requests must be handled within 90 days; breaches must be reported to the people affected | [PIB explainer, Nov 2025](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf) | The privacy page's rights and response times |
| S11 | 112 is India's single emergency number for police, fire and health; it can be reached by call, a 3-press power-button panic call, or the 112 India app | [112.gov.in](https://112.gov.in/) | One of the example numbers in the docs' emergency guidance, alongside 911, 999 and 000, which tells everyone to call their local emergency number |

## 7b. Expert feedback (personal communications)

Replies to our questions by email. Each changed the design; none is an endorsement, and nobody has tried Purna with patients. Named only with permission.

| ID | What they said | From | What Purna does |
|---|---|---|---|
| X1 | Neglect is supramodal and can affect each sense to a different degree. Auditory spatial cues helped visual exploration in patients without auditory neglect, but with auditory neglect they may be ineffective or misleading (extinction, mislocalisation). Assess each modality and cue in a preserved one; sound plus light without touch is conceivable but patient-dependent. There is no evidence for a fixed 6 s wait: make it adjustable by spontaneous exploration, processing speed and severity, then study it | A neuropsychologist who leads a neurovisual rehabilitation service (email, 29 Nov 2026) | The sound check (`SoundCheck.ts`), the therapist's choice of bell and beam, bell only or beam only, and the adaptive wait with every wait logged (PRD L4a, L4b) |
| X3 | A field cut without neglect (homonymous hemianopia) could look like neglect; if it does, what does that say about sensitivity and specificity? | Dr. Peii (Peggy) Chen, Kessler Foundation (emails, 30 Nov 2026; acknowledged with permission). Her follow-up: define and measure neglect before claiming any reduction; she shared Chen, Boukrina & Rusco, *Applied Neuropsychology: Adult* (2026), [doi:10.1080/23279095.2026.2729519](https://doi.org/10.1080/23279095.2026.2729519), and the KF-NAP Plus 2026 manual (CBS+, 13 items, with self-rating forms; trained examiners) as a candidate outcome measure | Answered from the literature: hemianopia without neglect leaves cancellation mostly intact, brings compensatory turns toward the blind side, and shifts line bisection toward the blind side, opposite to neglect (Barton & Black 1998, [doi:10.1136/jnnp.64.5.660](https://doi.org/10.1136/jnnp.64.5.660); Barton, Behrmann & Black 1998, *Brain* 121:1117). A simulated hemianopia player on the bench (`tools/test/bench.ts`) is not read as neglect; any pilot should include people with hemianopia but no neglect, and use KF-NAP Plus as the outcome measure with a cancellation test alongside. Purna now also reports where the search started (most sensitive paper-and-pencil measure in Azouvi et al., 2002, [doi:10.1136/jnnp.73.2.160](https://doi.org/10.1136/jnnp.73.2.160)) |
| X4 | In line halving a mark couldn't be corrected once placed; patients aren't used to a mouse or buttons. Apraxia doesn't really affect head movements for visual orientation; the trouble is mouse, cursor and buttons, and a family member as co-therapist could make it work | A cognitive neuropsychologist at a German university hospital who studies apraxia and neglect (emails, 30 Nov 2026; named only with permission) | Marks can be moved or undone and corrections are counted; therapist guide suggests look to light with a family member for apraxia (PR #149) |
| X5 | No single delay suits every patient; the wait should adapt to performance. Let therapists modulate the auditory cue (delay, duration, frequency, intensity) and switch the bell off for auditory neglect or impaired auditory processing. Consider targets beyond peripersonal space. Show transfer to daily life (Catherine Bergego Scale, ideally by blinded raters), and keep training and outcome assessment apart: assess before and after several weeks with independent, validated tests, since practice on one task may reflect task-specific learning | Dr. Brigitte Kaufmann, University of Lucerne (email, 30 Nov 2026; permission to credit given 1 Dec). Her work: Kaufmann et al., Cortex 148 (2022), doi:10.1016/j.cortex.2021.12.009; Bongartz, Kaufmann et al., Neuropsychologia 230 (2026) 109532 | Delay, adaptive wait and bell off were already there (PR #139); the plan now sets the bell's loudness (soft, normal, loud). The optional far board already places targets beyond reach. The pilot proposal now names blinded pre/post assessment with KF-NAP Plus and a cancellation test, and never uses Purna's own numbers as the outcome. Bell pitch and length are not yet adjustable |
| X7 | Recording the hand used is crucial: a patient who can use both hands is expected to perform differently with each. The lamps not to be lit look very similar to the targets: make the difference more salient and instruct clearly. The theme is very homogeneous; more vivid colours and different objects could make it more attractive. Cancellation failures are only one aspect of neglect, and patients often simply learn a cancellation task (especially untimed), which needn't transfer | A rehabilitation physician, deputy head of a neurological rehabilitation department, who published on the output-mode (hand) effect in neglect (email, 1 Dec 2026; named only with permission) | Each pinch on the glasses records its hand (SIK interactor type) and setup records the hand the person means to use; the therapist view shows it (PR #157). Chip widened from about 29 to about 40 degrees each side of centre, kept lateral because the object-centred measure depends on it; a "which one is whole?" practice precedes a session in /play. Cups and apples themes already existed. Transfer: see X5 (independent, blinded before-and-after assessment). Not yet done: a practice step on the glasses, more vivid themes |
| X6 | The Mean Position of Hits and the CoC are the same mathematical object, so the MPH carries over if the CoC works; in 3D it needs a projection onto a 2D surface. 12 targets is low for a fine-grained representation of the spatial bias; use more if possible. See Toraldo's supplementary material (psicologia.unipv.it/toraldo/mean-position-of-hits.htm) | A neuropsychologist at an Italian university who validated the MPH (email, 30 Nov 2026; named only with permission) | Purna's CoC already uses table-surface positions (a flat projection). New Dense level: 20 whole + 20 chipped at 4.5 cm, off the practice ladder, chosen by the therapist (PR #153) |
| X8 | Many rehabilitation attempts for neglect (including a pharmacological one he tested) don't seem to work particularly well, so on historical evidence the chance of success is low, not because of the method; worth trying anyway. A different AR route: detect external stimuli in the neglected field (e.g. a face) and notify the wearer in the attended field, so the glasses draw attention to meaningful things even if practice doesn't work out | Dr. Edwin Dalmaijer, University of Bristol (email, 1 Dec 2026; agreed to be named, on the understanding that this is not a product endorsement) | Landing and clinician guide now say plainly that whether practice helps is unknown and past treatments have mostly not worked well. Assist mode logged as a second route (issue #163): not built; open questions are on-device detection on Spectacles, privacy (nothing stored or sent) and a calm cue (PR #164) |
| X9 | Feedback for unsupervised sessions is best co-designed with clinicians to meet their requirements. Had assumed Purna was commercial from a web search. Pointed to COST Action CA24123 on XR for spatial neglect (neuroxrehab.com); open to further collaboration | A neuropsychologist at a Dutch university who studies XR training for neglect (emails, 1 Dec 2026; named only with permission) | Co-design of the patient feedback and therapist view is a next step; seeking to join CA24123. Landing, clinician guide and README say Purna is free, open source (MIT) and not for sale (PR #164) |
| X10 | Keep the feedback at the end as simple as possible: patients with severe neglect may not understand a video playback of their own performance, since they neglect its contralesional side too. Clinicians say immediate feedback matters most; the left-side cues during the task are good. The task may be too easy: her group saw patients reach the maximum score even on harder tasks (Palmans et al., *Cortex*), so add a more challenging version | The same neuropsychologist as X9, after trying the prototype (email, 1 Dec 2026; named only with permission) | `settings.feedback`: the therapist chooses the replay or one plain line (Core `simpleLine`: counts what was found, names no side). A Challenge level above Hard: Dense's table, the drift warm-up and a hint wait of at least 10 s; `suggestNext` offers it after two clean sessions on Hard at 10 s (PR #175) |
| X11 | Include both the directional and the absolute Centre of Cancellation: together they show a clear bias in the expected direction, or a bias the other way that, combined with other tasks, could be read as overcompensation | A senior researcher in cognition and neglect assessment at a Dutch university medical centre (email, 1 Dec 2026; named only with permission) | Core `absoluteCoc` (\|CoC\|); the therapist view, its glossary and the CSV show it beside the CoC (PR #175) |
| X2 | Adaptive (active learning) target placement uses fewer measurements but makes two sessions hard to compare directly, because stimuli sit in slightly different places; they compare the resulting heatmaps over time instead and see some patients improve | Dr. Ivan De Boi and colleagues, University of Antwerp (email, 30 Nov 2026; named with permission). Their work: De Boi et al., *Artificial Intelligence in Medicine* 149 (2024), [doi:10.1016/j.artmed.2024.102770](https://doi.org/10.1016/j.artmed.2024.102770), preprint [arXiv:2310.13701](https://arxiv.org/abs/2310.13701) | Targets keep the same count and spreading rules each session; the therapist view shows the attention map over time, one row per session |
| X12 | Promising, especially for measuring and monitoring neglect over time. Without the glasses, the browser version is hard to picture; some instructions may be hard for a family carer to follow alone, so simplify. | A professor of physiotherapy who coordinates a stroke rehabilitation centre in India (email, 2 Dec 2026) | /play opens with a clip of the glasses' view, three plain steps and one Start button; every setting moved to a section for the therapist (PR #181) |
| X13 | The wait before the cue is in effect a threshold between normal exploration and a neglect-related delay: set it from pilot data with stroke survivors without neglect and healthy older adults. Making the target lamps more salient when needed is another route. | A researcher who ran a randomised VR stimulus-response trial for neglect (email, 2 Dec 2026) | The pilot plan sets the default wait from those groups first; more salient lamps is on the roadmap, not built (issue #182) |
| X14 | Track the share of lamps on the neglected side found before the cue, with delay and difficulty kept comparable; check transfer to an everyday task with no cue; dose is a question to model (shorter, more frequent sessions vs the same weekly time). | A professor who models recovery after stroke (email, 2 Dec 2026) | "Found before the first hint" in the session data, therapist view and CSV; the pilot plan adds a real-tray check and the dose question (PR #183) |
| X19 | With five lines, don't try to estimate endpoint weightings: use the mean deviation. Make sure the lines are centred on average in the workspace, and prefer longer lines | A researcher on line bisection and its scoring (email, 3 Dec 2026) | Only the mean deviation was ever reported. Lines are now 30–40 cm (were 18–30) and each set of five is shifted so its middles average exactly the table's centre |

---

## 8. Using this in the pitch

- **README:** a "Why" section from §1 plus the research table (P1, I1, I2, I5, E2, E3, M1, A1). Every claim links to its row here.
- **Video (0:00–0:30):** P2 (the plate), I1/I2 (no clinic), then the Halo line (A3).
- **Devpost "What we learned":** I5 (why family isn't the therapist), E2 (why we don't claim cures), E3 (why Drift only moves left).
- **Judge questions you should be ready for:**
  - "Does this work?" → E1 + E2: scanning practice improves scanning; daily-life effects are uncertain, so we measure and let therapists decide.
  - "Hasn't this been done?" → A1: on a tablet, yes, and it was well liked. Glasses make the head turn the exercise.
  - "Why not just the family?" → I5.

## 9. Rules for keeping this file current

1. Add a row only after opening the source; never cite a search snippet. Paraphrase, don't paste.
2. Every new design decision in `08-DECISIONS.md` that rests on evidence gets a row here, and the decision links to it.
3. If a source contradicts a claim we make, change the claim, then note it here with the date.
4. Bump "Last updated" when you edit.
