// What runs before a change goes in, after every release, every day and every night; and what isn't solved yet. Each line
// says where it can be checked: web-test/trust.test.tsx opens those files and fails if it isn't there any more.

/** [a file from the root of the repository, words in it] */
export type Proof = [file: string, words: string];
export const CHECKS: { when: string; b: string; list: { t: string; b: string; proof: Proof[] }[] }[] = [
  {
    when: "Before a change goes in", b: "GitHub tests whatever the change touches. A change to the engine that every version shares sets off all of them, and once a change is in, all of them run again.",
    list: [
      { t: "The rules of a round", b: "Where things stand, when a hint comes, what’s counted, and simulated players with and without neglect. The tests fail if they reach less than 85% of the engine’s lines.", proof: [[".github/workflows/ci.yml", "Unit tests + patient bench, coverage ≥ 85%"], ["tools/vitest.config.ts", "thresholds: { lines: 85 }"]] },
      { t: "The server and its database", b: "Everything it answers, to good input and bad. Keys, links, limits, the nightly clean-up, that **Delete everything** leaves nothing behind, and that what was deleted goes again if the database ever has to be put back.", proof: [[".github/workflows/ci.yml", "Worker + local D1 tests"], ["family/test/api.test.ts", "then removes patient, device, sessions, shares and notes"], ["family/test/gone.test.ts", "goes again after the database has been put back, and nothing else does"]] },
      { t: "The whole site, in three browsers", b: "Chrome, Safari’s engine and Firefox, as a phone and as a computer: playing, saving, sharing and deleting, with the keyboard alone, and with the internet gone in the middle of it.", proof: [[".github/workflows/ci.yml", "npm run test:e2e -- "], [".github/workflows/ci.yml", "npm run test:browsers -- "], ["family/playwright.browsers.config.ts", "name: \"iphone\""], ["family/playwright.browsers.config.ts", "name: \"firefox\""], ["family/playwright.config.ts", "name: \"phone\""], ["family/playwright.config.ts", "name: \"desktop\""], ["family/e2e/keyboard.spec.ts", "test("], ["family/e2e/offline.spec.ts", "a round without the internet, saved when it's back"]] },
      { t: "The rules for accessibility", b: "WCAG 2.1, levels A and AA, as far as a program can check them, on every kind of page, in light and in dark.", proof: [["family/e2e/a11y.spec.ts", "wcag21aa"], ["family/e2e/a11y.spec.ts", "[\"light\", \"dark\"]"]] },
    ],
  },
  {
    when: "After every release, and once a day", b: "The same questions go to the site everyone uses. If the daily run fails, GitHub writes to Harsh.",
    list: [
      { t: "Does it answer?", b: "Its health, which asks the database, its pages, and the headers that tell a browser what’s allowed.", proof: [[".github/workflows/live.yml", "\"db\":\"ok\""], ["family/src/api.ts", "SELECT EXISTS (SELECT 1 FROM patients)"], [".github/workflows/live.yml", "Every page answers"], [".github/workflows/live.yml", "Security headers are in place"], [".github/workflows/live.yml", "GitHub sends an email"], [".github/workflows/live.yml", "schedule:"]] },
      { t: "Does a round work?", b: "A real browser plays one, as a phone and as a laptop. It sends nothing, so a test never lands among people’s rounds.", proof: [[".github/workflows/live.yml", "play a round, send nothing"], [".github/workflows/live.yml", "on: [phone, laptop]"]] },
    ],
  },
  {
    when: "Every night", b: "Nobody has to remember this one.",
    list: [{ t: "What’s past its time goes", b: "Rounds nobody linked to a page, the records of links that ended, and old addresses on the waiting list.", proof: [["family/wrangler.toml", "crons = [\"17 3 * * *\"]"], ["family/src/cleanup.ts", "DELETE FROM sessions WHERE patient_id IS NULL"], ["family/src/cleanup.ts", "DELETE FROM shares"], ["family/src/cleanup.ts", "DELETE FROM notify"]] }],
  },
];

/** The same list as SECURITY.md and /docs/security: what they say has to be in both, or the test fails. */
export const UNSOLVED: { t: string; b: string; proof: Proof[] }[] = [
  { t: "Glasses are known by a number alone.", b: "They have no key, only a random number of 32 characters. Whoever got hold of it could add rounds to the page they’re linked to, and see or use up the round the therapist chose, but never a name or a result. Each pair has to get a key of its own before a clinic uses the glasses.", proof: [["SECURITY.md", "Glasses are known by a number alone"], ["family/web/src/content/docs/security.md", "Glasses are known by a number alone"]] },
  { t: "Anyone with the invite can open the page.", b: "There’s no second check. If an invite reaches the wrong person, the way out is **Delete everything**, and a new page.", proof: [["SECURITY.md", "Anyone with a family's invite can open the page"], ["family/web/src/content/docs/security.md", "Anyone with the invite can open the page"]] },
  { t: "Anyone with the six letters of a round can watch it.", b: "They can pause it and finish it too. The page that plays shows how many are watching, and not who they are. The letters stop when it closes, and after two hours at the latest.", proof: [["SECURITY.md", "Anyone with the six letters of a round can watch it"], ["family/web/src/content/docs/security.md", "Anyone with the six letters can watch"]] },
  { t: "Nobody from outside has audited Purna.", b: "It has no certificate either. The code is open, so anyone can look, and we’d be glad if somebody did.", proof: [["SECURITY.md", "Nobody from outside has audited Purna"], ["family/web/src/content/docs/security.md", "Nobody from outside has audited Purna"]] },
];
