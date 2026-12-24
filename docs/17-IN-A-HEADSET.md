# 17. In a headset: what others learned, and what Purna should change

Written on 23 December 2026 and brought up to date on the 24th. What's still to be looked for is in section 10. What to expect of a real one, and where to look in the code, is in 11 to 13.

No headset has been worn by anyone with Purna. Everything about people in this document was learned by others, with their own software. Purna in a headset has only been simulated.

**How sure** is said the same way everywhere:

| | |
|---|---|
| **Strong** | Many people, or several studies that agree, or a maker's own rule about its own headset |
| **Fair** | One decent study with people like ours, or several small ones |
| **Thin** | A handful of people, or people unlike ours, or advice without a study |

Every source was opened on 23 December for the numbers given here. Each still needs a second reading, line by line, before its number goes on a public page or into [10-RESEARCH.md](10-RESEARCH.md). What the code did was checked the same day, before any of the changes below.

## 1. What to change, in order

**Done since:** 1 to 7, 10 and 11. Their rows say how Purna was before. 2 waits ten seconds and not six, because a hand at rest is out of sight too, and the round stands still meanwhile, so nothing has to be left out of a comparison (`Core/Unseen.ts`). 9 is half done: whoever watches along is told to look at them once the search is over, and what they saw isn't recorded yet. 8 waits for healthy people to try it. 12 is how the first pilot is planned: on a screen.

| | Change | Where | Why | How sure | Work | What the first pilot should measure |
|---|---|---|---|---|---|---|
| 1 | **Practise the press before the first round.** Today the headset shows a whole one and a broken one, and the only thing to press is *Got it*. Let them light the whole one, and let the broken one tick when it's touched. Go on after two right ones. After 20 seconds without one, offer look and hold, then go on anyway: nobody gets stuck. | `lib/xr-flow.ts` (`learn`), `xr/choosing.ts` (`Lesson`), `reach` and `press` in `xr/index.ts`. The same on the glasses | Handling was the hard part, not searching. 7 of 10 people with neglect named trouble with instructions, controls, picking a target or missing feedback ([Utrecht 2026](https://rehab.jmir.org/2026/1/e80136/PDF)). An earlier team ended up asking for ten right presses of each button first ([Leuven 2020](https://www.mbfys.ru.nl/staff/r.vanee/PublPDFs/Publs2020/Huygelier_vanEe_etal_ApplNeuroPsycholAdult_20.pdf)); another, for six right answers in a row ([AR on a table, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC13202503/)) | Fair | A day | Presses and seconds until the first right one; who needed help; who went over to look and hold |
| 2 | **A lost hand must never look like a missed lamp.** Look and hold is offered only on the first screen, and only to someone who hasn't pressed yet. Offer it during a round too, when no hand has been seen for a while (6 seconds is a guess) or presses keep landing on nothing. Keep in the record how long no hand was seen, and say so on the therapist's page. | `offer` in `xr/index.ts`, `any` in `xr/pointing.ts`; the record means Core, `validate.ts` and the docs together; `lib/findings.ts` | In people with neglect at a real table, one headset saw the hand 74% of the time by itself ([2025, 7 people](https://pmc.ncbi.nlm.nih.gov/articles/PMC13202503/)). On a Quest 3 the weak hand went unseen at first ([2025, 23 people](https://www.medrxiv.org/content/10.64898/2025.12.17.25342104v1.full.pdf)). A round like that reads as neglect | Fair that it happens, thin on how often with today's headsets | Two days | The share of each round with a hand in view, for each hand |
| 3 | **Check that they can see it, and let Large reach the words.** In a headset, *Large and clear* makes the lamps bigger and the bell louder, and leaves every word the same size. Make the shelf's words grow with it. Offer it after two wrong picks in the practice of change 1. Ask "Are their glasses on?" before the headset opens. | `look()` and `stage.fit.big` in `xr/index.ts`, `lib/xr-view.ts`; `pages/Xr.tsx` | 867 of 1,204 people examined in stroke units had something wrong with their sight, and 371 of those never said so ([Liverpool 2021](https://livrepository.liverpool.ac.uk/3119326/1/J%20St%20CVD%202021%20IVIS%20symptoms%20green%20access.pdf)) | Strong that it's common, fair on the remedy | Half a day | Who switched it on; whole and broken told apart in the practice |
| 4 | **"Stay sitting for two minutes" when it comes off.** Nothing says so today: not the headset's last screen, not the page after it, not the safety page. | `xr/index.ts` (`done`), `lib/xr-text.ts` in five languages, the result on `pages/Xr.tsx`, `safety.md`, and row 3 or 4 of [16-RISKS.md](16-RISKS.md) | After 20 minutes seated in a headset, 47 healthy women of about 70 swayed 10 to 15% more. Two minutes later it had gone ([2021](https://www.academia.edu/45111503/Altered_postural_stability_in_elderly_women_following_a_single_session_of_head_mounted_display_virtual_reality)). People with neglect fall more to begin with ([row 3](16-RISKS.md)) | Fair: one study, no comparison group, nobody with a stroke. It costs nothing | Two hours | Whether they're steady on getting up, as the therapist sees it |
| 5 | **Look and hold should forgive a slip on the web, as it does on the glasses.** On the glasses a look may drift a third past an edge. In a headset's browser the count goes back to nothing the moment the head leaves the lamp. | `Gaze` in `xr/pointing.ts`; `Core/Look.ts` already has the rule (`SLACK`) | With a hold of 1.5 seconds, as ours is, people of about 74 with good sight needed a pointer 1.3° wide. With the centre of their sight gone, 3.5° on average and up to 8.7° ([2026, 49 people](https://arxiv.org/pdf/2605.19816)). An easy round's lamp answers over 6.7°, Dense's over 5.5° | Fair | Two hours | Holds begun and holds finished |
| 6 | **One pinch, one press.** The main button is always in the same place, and the next one answers about a quarter of a second after the screen changes. A doubled pinch on *Start* can press *Got it* unread. On the table it's logged as going back, or as a second touch of a broken one. Take no second press within 0.7 seconds. | `act` and `begin` in `xr/pointing.ts`, `canPress` in `xr/pill.ts` | Since a Quest update in April 2026 some apps get two pinches for one ([Meta, open](https://developers.meta.com/horizon/support/investigations/1794512091932121/); [a thread where one person says a later update mostly cured it](https://github.com/WiVRn/WiVRn/issues/898)). Nobody has reported it from a browser. A shaking hand does the same | Thin, and cheap | An hour | The time between presses, in the headset's test |
| 7 | **Say what each maker asks.** The safety page links Snap's advice only. Add one table for Meta, Apple, Samsung and Pico (section 7). Add who should ask a doctor first and isn't named today: trouble with balance or the inner ear, migraine, a bad neck, fainting without a known reason. And in the device table: glasses can make a Galaxy XR's eye tracking less exact. | `safety.md`, `headsets.md` | Makers' own words | Strong | Two hours | – |
| 8 | **Look after the neck.** On the evening table the middle lies 25° below the eyes and the near edge 35°; on the glasses, 30° and 41°. Don't move it yet: the sources disagree (section 8), and a table further off needs less turning, which is the exercise. First add the neck to what we ask, and try a table 80 cm away (21° and 28°) with healthy people. | Later, `placeInFront` in `lib/xr-math.ts`; never `NEAR_FIELD`, which every version shares | Things 30° below the eyes were among the hardest on neck and shoulders ([20 young people](https://www.sciencedirect.com/science/article/abs/pii/S0003687019302194)). A sore or stiff neck turns up in two neglect studies ([Leuven 2024](https://www.mbfys.ru.nl/staff/r.vanee/PublPDFs/Publs2024/Huygelier_vanEe_etal_JNeurPsychol_24.pdf), [Bologna 2024](https://www.mdpi.com/2076-3425/14/3/283)) | Thin | An hour to ask | Neck, eyes and head, each session, by name |
| 9 | **Ask whoever sits beside them as well.** One line after "How did that feel?", on the page and not in the headset: did they rub their eyes or neck, go pale, or want it off? | `components/purna/play/feel.tsx`, `lib/clinic.ts`, five languages | Staff in a large trial saw that older people hid it when they felt unwell ([2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13760328)). Many people with neglect don't know what's wrong with them | Fair | Half a day | How often the two answers differ |
| 10 | **First wear with nothing on it.** Sit, put it on, see your own room, get it sharp, check that no strap presses on a hearing aid. Only then open Purna. | `headsets.md`, `carers.md` | How one maker for clinics starts everybody ([Rehametrics](https://rehametrics.com/en/virtual-reality-headset-safety-in-rehabilitation-indications-contraindications-and-how-to-assess-each-patient/)); Apple says to begin with something gentle too | Thin, sensible | An hour | Minutes from picking it up to the first lamp, and who did what |
| 11 | **A page for a clinic that shares one headset.** What to wipe, with what, for how long, and who shouldn't share it (section 7). | The therapist's guide | Of nine children's hospitals, all cleaned before every patient and one had it written down ([2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9756115/)) | Fair | Half a day | – |
| 12 | **Plan the pilot as if a third can't or won't wear one.** The screen comes first, the headset as an extra for those who want it. | The pilot plan | Of 74 people meant for a headset test, 52 finished it ([2025](https://www.medrxiv.org/content/10.1101/2025.02.24.25322775v1.full.pdf)). Of 188 asked to join a headset trial, 6 joined and 2 finished; the other 4 went home first ([2024](https://www.mbfys.ru.nl/staff/r.vanee/PublPDFs/Publs2024/Huygelier_vanEe_etal_JNeurPsychol_24.pdf)) | Fair | Words | Asked, tried, finished, and every reason |

Being built already, and the field agrees with it: **letting the person beside them see what they see.** The clinic version of REAL shows the therapist the wearer's view on a tablet and wants a professional there throughout ([manual](https://manuals.plus/penumbra/real02s-wsm-for-real-immersive-system-manual)). Of 13 therapists who tried up to three neglect programs in headsets, 2 were for people using them alone ([Utrecht 2024](https://link.springer.com/10.1186/s44247-024-00061-4)).

## 2. What Purna already does right

| What | Because |
|---|---|
| A rest after ten minutes | Some stroke survivors with a Quest 3 lasted about ten before tiring ([2026, 4 survivors](https://pmc.ncbi.nlm.nih.gov/articles/PMC12856395/)). In the first two weeks after a stroke, sittings averaged 13 minutes ([2025, 19 people](https://www.frontiersin.org/journals/rehabilitation-sciences/articles/10.3389/fresc.2025.1678042/pdf)) |
| Nothing moves by itself, and nobody is carried anywhere | Being moved by a controller made people sicker than staying put, and walking for real made them least sick ([55 papers, 3,016 people](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2020.00096/pdf)) |
| The hint is a sound from the side, with light, and no buzzing | For 12 people with neglect in a headset, sound helped them find birds. A buzz on the forehead didn't, if their sense of touch was affected ([Bern 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9178455)) |
| The table spans 28° to each side at its middle, 39° at the near corners | About 30° is what a [review for older people](https://pub.dzne.de/record/279043/files/DZNE-2025-00673.pdf) advises, and 45° is [Microsoft's](https://learn.microsoft.com/en-us/windows/mixed-reality/design/comfort) limit |
| One hand is enough, and it may stay in the lap | The same review: older people manage badly with two-handed tasks |
| Every word is spoken as well as shown | People who couldn't read had to be told what to do ([2025](https://www.medrxiv.org/content/10.64898/2025.12.17.25342104v1.full.pdf)). Long or written-only instructions lost people who were tired ([Norwich 2020](https://www.medrxiv.org/content/10.1101/2020.01.07.20016782.full.pdf)) |
| Titles 1.9° tall | Readers who set the size themselves chose 1.8° for a capital, give or take 0.6 ([18 people, ages not given](https://kaikunze.de/papers/pdf/dingler2018vr.pdf)). Our buttons (1.5°) and lines (1.2°) are on the small side of that, which is one more reason for change 3 |
| Look and hold follows the head | Pointing with the head was steadier than with the eyes ([41 young adults](https://www.yorku.ca/mack/etra2018.html)) |
| Nothing flashes, and there are no moving stripes | Flashes, saturated red and moving stripes are what brings on seizures in people whose seizures come from light ([Epilepsy Foundation 2022](https://www.epilepsy.com/sites/default/files/2022-10/Epilepsia_2022_fisher_visually_sensitive_seizures.pdf)) |

## 3. Neglect, in a headset

| Study | Who | What they did | Finished | What went wrong | Daily life |
|---|---|---|---|---|---|
| [Leuven, HEMIRehApp trial, 2024](https://www.mbfys.ru.nl/staff/r.vanee/PublPDFs/Publs2024/Huygelier_vanEe_etal_JNeurPsychol_24.pdf) | 6 with left neglect, out of 188 asked | Rift, 20 one-hour sittings, half of them a sham | 2 of 6; 4 were discharged | Discomfort after 0, 0, 5, 30, 39 and 70% of each one's sittings: tired, headache, sore eyes, pressure, neck. Nobody stopped for it | Can't tell. They got better at the headset's own task |
| [Leuven, first version, 2020](https://www.mbfys.ru.nl/staff/r.vanee/PublPDFs/Publs2020/Huygelier_vanEe_etal_ApplNeuroPsycholAdult_20.pdf) | 7 after a stroke | Rift with one controller | – | One clenched the whole hand instead of pressing. Some hit the Home button and fell out of the program, so it got a cap | – |
| [Leuven, as a test, 2025](https://www.medrxiv.org/content/10.1101/2025.02.24.25322775v1.full.pdf), not reviewed yet | 74 after a stroke | Rift or Quest 2, about 27 minutes | 52, and 2 in part | No more sickness after the practice than before; 80% liked it. Found 6 people the paper tests hadn't | – |
| [Utrecht, 2026](https://rehab.jmir.org/2026/1/e80136/PDF) | 10 with neglect, aged 49 to 77, and 8 carers | HoloLens 1 and 2, Rift, 10 to 15 minutes each | 2 of 12 withdrew | 7 of 10: instructions, controls, picking targets, no feedback. One couldn't do the two that needed pointing, and could do the one that needed only looking | 6 of 8 carers would help at home |
| [Bern, cues, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9178455) | 12 with neglect, about 58 | Quest, birds out to 70° each side, a cue every 3 seconds | All | Almost no sickness (0.8 of 21) | – |
| [Bern, as a test, 2020](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7263018/) | 15 after a stroke, 10 with neglect, about 67 | Vive, 20 targets among 100, under 5 minutes | All | **Missed 4 of the 10** whom the paper test found | – |
| [AR at a real table, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC13202503/) | 7 with neglect, 49 to 83 | HoloLens 2, stamping papers | – | The hand was lost a quarter of the time, until a second camera helped. Not found in 10 seconds: 9% on the left, 3% on the right | – |
| [Belger and others, following with the eyes, 2025](https://pure.mpg.de/rest/items/item_3675732/component/file_3675733/content) | 12 with old neglect, about 57 | Vive, 10 sittings of 18 minutes, in fives with a minute's rest | 12 of 14, none lost to sickness | 5 of 12 needed the program's help at least once. Eyes a little tired. In the breaks, their eyes went back to the right | Not measured |
| [Korea, looking around, 2023](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2023.1142663/full) | 11 with neglect, about 55 | An early Rift, 20 sittings of 20 to 25 minutes | All | Nothing reported | Better than while waiting |
| [Bologna, 2024](https://www.mdpi.com/2076-3425/14/3/283) | 7 after a stroke, 3 with neglect | Quest Pro | – | Ease of use out of 100: healthy older people 82, stroke 74, **with neglect 53**. Only 3 people, so it could be chance. One stiff neck | – |
| [Griffith University, 2023](https://jneuroengrehab.biomedcentral.com/articles/10.1186/s12984-023-01283-9) | 18 with a brain injury, 3 with neglect | Vive, cut from 29 to 20 minutes after complaints | 13 | One too prone to sickness, one didn't like it, one had an unknown loss of field | – |
| [Finland, days after the stroke, 2024](https://www.frontiersin.org/articles/10.3389/fpsyg.2024.1319944/full) | 11, five with neglect, about 52 | Pico with eye tracking, 90 to 120 minutes over a day or two | All who came | None sick, 3 of 21 tired, one found it too bright | – |
| [One man, 76, 2018](https://scispace.com/pdf/differing-effects-of-an-immersive-virtual-reality-programme-8zqd80p0oe.pdf) | 1 | Six weeks of 30 minutes a day | – | None | 15 before and 15 after. On paper he missed less, most of all far away |

**All trials together** ([June 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13881542)): five, with 129 people, four of the five in headsets. On the daily-life scale (0 to 30) headset practice came out 1.65 points better, and it may be as little as 0.1 or as much as 3.2. No paper test showed a difference. How sure: low, say its authors. **The trials say too little about who felt sick or gave up to add it up,** and none followed people for three months.

**AR alone** ([review, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13392187/)): one randomised trial of training, 20 people, on a tablet. Nobody has compared a tablet with a headset.

**What hospitals will hold us up against:** [SIGHT](https://njl-admin.nihr.ac.uk/document/download/2048612), a trial for 206 people in the British health service since July 2025. Seven half hours in ten days, with staff, lifting rods from a mat. No headset, and the kit costs about £50.

**What people with neglect didn't understand.** Which finger does what (Leuven 2020). What the exercise is for: many didn't see it, in [a study on a screen](https://pmc.ncbi.nlm.nih.gov/articles/PMC5591406/) with 7 people, whose therapists didn't feel it took any work off them. How well they'd done, when nobody said (Utrecht 2026). Little has been written about it: most papers give a mark for ease of use and stop there.

## 4. Older people, and people after a stroke

| What | Known | How sure |
|---|---|---|
| **Sickness** | Across 39 studies of older people, at most a tenth stopped because of it in all but two ([review, 2025](https://pub.dzne.de/record/279043/files/DZNE-2025-00673.pdf)). At all ages, 16% on average, and 22 studies didn't say ([2020](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2020.00096/pdf)). Among older people with physical disabilities, 7 of 133 ([2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13760328)) | Fair. Neglect studies report almost none, but first turned away people with seizures or dizziness |
| **How long** | 20 to 30 minutes suits most older people (review, 2025). After a brain injury, 15 to 25, seated, with rests ([13 studies](https://ajjms.com/article/virtual-reality-rehabilitation-related-complications-in-neurological-disorders-a-scoping-review/)) | Fair |
| **Learning it** | Half as long again as a younger person, or twice as long (review, 2025) | Fair |
| **Putting it on** | Heavy, and hard with a weak arm ([Quest 3, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12856395/)). People needed help to start the app, to put it on and to take it off; getting ready took 3 minutes and setting it up 5 more ([15 people, 2024](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10951291/)) | Fair |
| **Giving up** | 4 of 14 in an eight-week Quest 3 program, for lack of time or interest, none because it hurt. Those who stayed asked for less weight ([2026](https://www.mdpi.com/2227-9032/14/15/2373)) | Fair |
| **Balance afterwards** | Worse at once, normal after two minutes (change 4) | Fair |
| **Seizures** | None put down to the headset among about 260 people in stroke trials, or 25 with epilepsy that's hard to treat ([2022](https://www.epilepsy.com/sites/default/files/2022-10/Epilepsia_2022_fisher_visually_sensitive_seizures.pdf)) | Thin: rare things need thousands |
| **Light** | 60 of 170 people with a brain injury were bothered by light, fewer after a stroke than after a blow to the head ([study](https://medicaljournals.se/jrm/content/html/10.2340/16501977-2218)). In Liverpool, 11 of 867 | They disagree. Purna's evening light is the safer choice |
| **Hearing** | More than half of people in their seventies have a loss that gets in the way of talk; high notes go first (review, 2025). The bell's note, 784 Hz, is low enough | Fair |
| **Cameras instead of glass** | Eleven young researchers wore a Quest 3 for over two hours each: most sittings brought some sickness, and they misjudged distances. An older study found people still reached too far after taking it off ([Stanford 2024](https://vhil.stanford.edu/sites/g/files/sbiybj29011/files/media/file/tmb_tmb0000129-51719250557409.pdf)). So: no hot tea straight afterwards | Thin |

## 5. Reading and pressing

- **Letters.** Normal reading speed needs small letters of only about 0.2° ([2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5726769/)). Ours are several times that, so good eyes have plenty to spare. Eyes that have lost sharpness don't, and they're common after a stroke (change 3).
- **Weak hands.** In people whose hands were weak from an injured neck, a HoloLens 2 placed the joints about 13 mm off, no worse than for healthy hands ([13 and 15 people, 2026](https://arxiv.org/pdf/2606.17427)). Purna's reach round a thing (1.2 cm) is about that. But a hand has to be *found* first, and that's where stroke studies had trouble (change 2).
- **Holding still.** 1.5 seconds is a sound choice (change 5).
- **Raised arms** tire quickly; Microsoft says not to ask for them ([comfort](https://learn.microsoft.com/en-us/windows/mixed-reality/design/comfort)). A pinch from the lap avoids it.

## 6. The products in clinics

| | First use | Limits it sets | The therapist |
|---|---|---|---|
| [REAL, for clinics](https://manuals.plus/penumbra/real02s-wsm-for-real-immersive-system-manual) | Sit, face forward, hands on the thighs, one press on the tablet | An hour at most, always seated. Careful with balance trouble | Always there. Sees the wearer's view, starts, changes and ends it |
| [REAL i-Series](https://www.penumbrainc.com/pdf/real-i-series-user-manual/) | Slide the lenses until it's sharp. Glasses and hearing aids may stay on | Seated, two feet clear all round | Recentres by voice or from a remote |
| [XRHealth, one of its thinking exercises](https://www.xr.health/wp-content/uploads/CTB-010-R10-Instruction-For-Use-WEB-VRCogni-CT-620-Memorize.pdf) | Fit it as its maker says | Twelve reasons not to, among them seizures or medicine for them, dizziness, a bad neck, unexplained fainting. 1 to 10 minutes a go | Prescribes and reads results on a website |
| [Rehametrics](https://rehametrics.com/en/virtual-reality-headset-safety-in-rehabilitation-indications-contraindications-and-how-to-assess-each-patient/) | Nothing running, own room in view. Then something calm | Short at first. Felt sick: stop, and not again that session | Sees a copy of the view. Asks how it felt every time, and writes it down |
| [Amelia](https://f.hubspotusercontent10.net/hubfs/2876316/Customer%20Success/Amelia%20Client%20documents/Amelia%20SMART%20GUIDE%20FOR%20HEALTH%20CARE%20PROFESSIONAL.pdf) | Loosen, centre, tighten a little | 30 minutes, then 10 to 15 off. Not when tired, ill or with a migraine | Controls it from a website |

**What therapists complain about:** no guidance. 42% called it urgent before any use, and 12 of the 13 had next to no experience with AR ([Utrecht 2024](https://link.springer.com/10.1186/s44247-024-00061-4)). After that: cost, storing and booking it, sound and contrast that can't be changed, too easy for some. Across eleven studies it's time, training, money and somebody to call ([2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13590962/)).

## 7. Makers' rules, and a shared headset

| Maker | See a doctor first | Rests | Glasses | Implants and hearing aids |
|---|---|---|---|---|
| [Meta, Quest 3](https://www.uni-giessen.de/de/studium/lehre/projekte/nidit/goals/quest3/safetyandwarrantyguidequest3.pdf) | Older people, heart or other serious illness, eyes that don't work together, any seizure ever | About 30 minutes at first, then 15 off | May make a fall worse for the face | Keep away; no distance given |
| [Apple](https://support.apple.com/en-us/118495) | Heart, migraine, dizziness, inner ear, balance or walking, seizures, eyes, dry eyes, skin | Sit, start gently, keep it short, rest often | – | [15 cm](https://support.apple.com/guide/apple-vision-pro/important-safety-information-c0c84db82a44/visionos) |
| [Samsung, Galaxy XR](https://www.samsung.com/uk/support/basic-product-guide-xr/) | Heart or other serious illness, a pregnancy | Regular ones | [They fit](https://www.samsung.com/us/explore/mobile/buying-guide/introducing-samsung-galaxy-xr/), and can make the eye tracking less exact. Inserts are sold apart | More than 15 cm |
| [Pico 4](https://m.media-amazon.com/images/I/A19elmscZXL.pdf) | Older people; serious trouble with body, mind, eyes or heart | 30 minutes at most, then 10 off | Wear them if strong | 15 cm, cochlear implants too |

Meta and Apple both say theirs is no medical device. None of the four names a stroke in what was read.

**Between two people** ([Quest, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9756115/)): a 70% alcohol wipe scrubbed on for 15 seconds, or an alcohol-free one kept wet for 3 minutes, left nothing growing in 154 of 175 tries. Straps and foam are the hard part, so cover them with silicone. Nobody with broken skin on the head, an eye infection, or something catching on the skin or scalp. There's no agreed standard, and only small studies ([review, 2024](https://www.mdpi.com/2076-2607/12/4/815)).

## 8. Where the sources disagree

- **Looking down.** One study found 30° below the eyes hard on the neck. [Another](https://florianweidner.de/content/paper/FRONTIERS2025-Li-EMGinVR.pdf) measured little work in the neck looking down and much looking up, and Microsoft allows 60° down. All of them with healthy people, mostly students, and none for a head that tires after a stroke. So measure before moving the table.
- **Do they stay?** Nobody left the Korean study; four of six left the Belgian one. The first asked for 25 minutes a day, the second for 20 hours in all, from people about to be sent home. A short sitting at home avoids both.
- **Better than paper?** One headset test missed 4 of 10 people whom paper found; another found 6 whom paper had missed. Use both.
- **Alcohol.** [Meta](https://www.meta.com/help/quest/467048561217367/) says not to use it, Pico allows it on the body and never on the lenses, and hospitals use it.

## 9. What nobody knows

- Whether a narrow view through clear lenses helps someone with neglect to turn, or just hides more.
- How often a person of 75 with a weak hand manages a pinch that today's headsets see.
- Whether anything practised in a headset at home, without a therapist, changes a day.
- How long someone after a stroke can comfortably wear clear glasses.
- How common seizures are in headsets after a stroke. No trial is big enough to say.

**Put right in our own library on 24 December:** the Norwich study we cite (E7 in [10-RESEARCH.md](10-RESEARCH.md)) used [a big screen and a motion camera](https://www.medrxiv.org/content/10.1101/2020.01.07.20016782.full.pdf). Nobody in it wore a headset, and the rows now say so.

## 10. Still to look for

Hearing on the wrong side in neglect, and how common it is. Older people pinching in the air. Words on clear lenses in daylight. The Utrecht museum's design study, with clear glasses and 7 people with neglect. Trials that are open now. MindMaze, SyncVR, Neuro Rehab VR and RehAtt. What people say who used a headset at home and stopped.

## 11. On a real one: what breaks first

Read from the code on 24 December 2026, as the person who has to answer for it, with what makers and other developers had written by then. Nothing here has been seen on a real headset by us.

| What | What Purna does | What could still go wrong | How sure |
|---|---|---|---|
| **Nothing to see** | Pictures go the older way, which every browser has to have. Only Meta's browser and Pico's get layers, and if no picture is asked for in six seconds, they get the older way too | [Chrome 157 on Linux with SteamVR](https://github.com/utzcoz/chromium-webxr-linux/issues/10) says it has layers and shows black; [Chrome on Windows](https://github.com/aframevr/aframe/issues/5864) hangs on them; [in Safari](https://bugs.webkit.org/show_bug.cgi?id=314556) three.js drew nothing until May 2026. Google [meant them for Android only](https://groups.google.com/a/chromium.org/g/blink-dev/c/dsM9xXc-4Ro), from Chrome 147 on. Mended today: until then a Steam Frame with 157 would have stayed dark | Strong |
| **No way in** | Start asks the browser what it can open. Until today it knew Meta's by name, and on every other headset it led to the flat page | [Android XR's Chrome calls itself a desktop](https://0xr.space/m/how/does-xreal-aura-support-webxr) | Strong |
| **The words say the wrong thing to do** | Hands and controllers are told apart by the names they go by | [Steam Frame](https://github.com/yellkell/frameplayer/blob/main/docs/webxr/README.md) gives its controllers the joints of a hand, so people holding one were told to pinch. Mended today | Fair: one developer's notes |
| **The table is too high or too low** | It's laid on what the headset finds where they look, at the middle one of the heights measured in the last 0.8 seconds. Where a browser finds nothing, it's laid by eye | A Quest 3 works surfaces out from depth. How far off it is, and how much it flickers, nobody has written down for a browser. If it's always too high by the same amount, no middle helps: measure it | Thin |
| **They stand, then sit** | Their own table stays where it is. The evening one comes down to them within a second or two, before a round and in its pause, never during one | Somebody who sits down in the middle of a round has it too high until they pause | Fair |
| **A boundary** | Nothing: [a web page can't switch it off](https://iq3connect.com/quest-3-boundaryless-ar-on-the-web/) | Quest may ask for one before the first round, and shows its fence to an arm that reaches past it. Choose the one for sitting | Fair |
| **Too dark, or a window behind the lamps** | The guide says to put the lights on. If the head is lost, everything waits where it is | No headset tells a page how light it is. Lamps in a pale room are hardest to tell apart on clear lenses | Thin |
| **A hand that isn't seen** | After ten seconds they're asked to lift it, and the round waits. Then looking and holding still takes its place | Snap's glasses open [their own menu when somebody looks at a closed hand](https://vr.org/articles/snap-specs-first-reviews-about-an-hour-of-ar-power-budget-2026), which is what a hand in a lap is, seen past the table's edge. The round pauses; how often, only wearing them will tell | Fair |
| **Leaving by accident** | Nothing can stop it. What was found is kept, and the page asks how it felt | On a Quest, [a pinch with the left palm at eye level](https://developers.meta.com/vr/documentation/web/webxr-hands/) leaves the session | Strong |
| **Off the head, asleep, a call, a battery warning** | Whenever the headset stops showing Purna, or asks for no picture for four seconds, the round pauses from the last picture there was, and only a press goes on. The sound is woken again. If the headset closes the session, the round counts as far as it got; a check doesn't count at all | A warning that only lies over the picture pauses nothing, because no page is told of it | Fair |
| **The bell from the wrong side** | It rings 40 cm to one side of the table's middle and turns with the head. The test asks which side it was | Vision Pro may place a page's sound in the room by itself. Nobody has written down what it does during a session | Thin |
| **Too slow** | At most 40 draws and 450,000 triangles, for both eyes. Falling behind for about three seconds, it draws the edges coarser, then everything a little softer, then asks for fewer pictures a second | Quest 3 and 3S [run a page at 72 a second](https://developers.meta.com/vr/documentation/web/webxr-frames/), Quest 2 at 90. What a lamp's flame costs their chips, a computer without a graphics card can't say | Thin |
| **Leaving takes a while** | The page is ready at once | On a Steam Frame [nothing may show for ten seconds](https://github.com/yellkell/frameplayer/blob/main/docs/webxr/README.md) after a session | Thin |

## 12. Device by device: what to look at first

| Device | Look at this first | Why |
|---|---|---|
| **Quest 3, 3S** | Does the outline find the table without the room being set up? | Its browser finds surfaces by depth since version 40.4 [2] |
| | Where does the ray from a low hand go? | Meta's ray is made for a panel in front of you [3], and our lamps are below it |
| | Open and close it five times without loading the page anew | On a Quest some pages stopped after a few times |
| **Quest 2, Pro** | Set the room up with the table in it, then without | Without it there's nothing to find [4], and the outline goes where you look |
| | The fullest table | It has the weakest chip of all of these |
| **Vision Pro** | It asks once, and you see your own hands | We don't ask to follow them: Safari would hide them, and every press comes from the eyes and a pinch [5] |
| | Look at a lamp, pinch, and move the hand a little before you let go | After the pinch the ray follows the hand [6]. The lamp you looked at is the one that must light |
| | The colours, beside the page's | They were washed out in visionOS 1 [1]; an A-Frame maintainer says visionOS 2 fixed it |
| **Galaxy XR**, XREAL Aura | What it asks, one question at a time, and what happens after one "no" | Everything there needs the room and tracking permission [7] |
| | On an Aura: a lamp on a pale table by day | Its lenses can only add light |
| **Pico 4 Ultra** | Lay the outline on the table by looking up and down | Its browser has no way to say where a table is |
| | A round to the end | The older way of drawing once broke its browser [8], so it gets layers |
| **SPECS, Spectacles** | The first three seconds | On the 2024 glasses a notice covers them [9]. Is anything said or shown that's missed? |
| | A hand resting closed in the lap | Section 11: it may open their menu |
| | A lamp at the edge of the view | It should fade as a whole, and never look cut off |
| **Magic Leap 2** | The lamps on a pale table, with the lenses clear and then dimmed | Its lenses can only add light |
| **A PC headset** | Is there a picture at all? | Chrome takes three or four pictures a second until it knows where the head is [10]: wait half a minute before you give up |
| **Steam Frame** | The words: "pull the trigger", and not "pinch" | Section 11 |
| **An Android phone** | Tap a lamp near the edge of the screen, then a button | A tap on a button must not light the lamp behind it |
| **A phone in a viewer** | Hold still on Start | Its button may not work with the phone in it |

## 13. Where each thing is decided

| What you saw | Where |
|---|---|
| Nothing to see, or only the room | `components/purna/xr/opening.ts`, `takesLayers` in `lib/xr-support.ts` |
| Start leads to the wrong page | `lib/start.ts` |
| Words or buttons in the wrong place | `shelfFrame` in `lib/xr-math.ts`, `components/purna/xr/layout.ts` |
| "Pinch" to somebody with a controller, or the other way round | `bare` in `components/purna/xr/pointing.ts` |
| Table at the wrong height or too near | `levelOf`, `placeOnSurface` and `placeByLook` in `lib/xr-math.ts`, `components/purna/xr/placing.ts` |
| The wrong lamp lights | `Assets/Scripts/Core/Aim.ts`, `components/purna/xr/pointing.ts` |
| Stutter | `lib/xr-pace.ts`, then the shaders |
| Sound from the wrong side | `components/purna/xr/sound.ts` |

**The numbers in brackets,** opened on 23 and 24 December 2026. A developer's word is one person's, on their own device, and not the maker's.

1. [Washed out colours on Vision Pro](https://developer.apple.com/forums/thread/747588), a developer on Apple's forum, visionOS 1.0.3; [fixed in visionOS 2](https://github.com/aframevr/aframe/issues/5444), says A-Frame.
2. [WebXR browser support in 2026](https://turbl.dev/blog/webxr-browser-support), turbl.dev.
3. [WebXR hands](https://developers.meta.com/vr/documentation/web/webxr-hands/), Meta.
4. [Mixed reality in the browser](https://developers.meta.com/horizon/documentation/web/webxr-mixed-reality/), Meta.
5. [Build immersive web experiences with WebXR](https://developer.apple.com/videos/play/wwdc2024/10066/), Apple, 2024.
6. [Natural input for WebXR in Apple Vision Pro](https://webkit.org/blog/15162/introducing-natural-input-for-webxr-in-apple-vision-pro/), WebKit.
7. [Develop for the web on Android XR](https://developer.android.com/develop/xr/web), Google, 10 December 2026.
8. [r172 breaks VR on Pico 4](https://github.com/mrdoob/three.js/issues/30263), three.js.
9. [WebXR on Spectacles](https://developers.snap.com/spectacles/about-spectacles-features/webxr), Snap. It covers the 2024 glasses only.
10. [A developer's notes on Chrome 158 for Windows](https://github.com/anima-research/eidoverse-worlds/pull/386), 28 November 2026.
