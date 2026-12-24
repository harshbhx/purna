// What an IT team asks, and the straight answer to each. The page shows them and scripts/papers/it-answers.ts prints them, so
// the two always say the same. Checked against the code (family/src, family/web/public/_headers, wrangler.toml, the workflows)
// and against Cloudflare's own pages, which are linked.
import { CONTACT, REPO, SITE } from "../../lib/facts";
import { KEPT } from "./rooms";

/** The day somebody last held every statement on /trust against the code. */
export const CHECKED = "2026-12-24";
export const HOST = SITE.replace("https://", "");
/** Cloudflare's pages that say what Cloudflare does. */
export const CLOUDFLARE = {
  atRest: "https://developers.cloudflare.com/d1/reference/data-security/", history: "https://developers.cloudflare.com/d1/reference/time-travel/", where: "https://developers.cloudflare.com/d1/configuration/data-location/",
  logs: "https://developers.cloudflare.com/workers/observability/logs/workers-logs/", traffic: "https://developers.cloudflare.com/waf/analytics/security-analytics/", terms: "https://www.cloudflare.com/cloudflare-customer-dpa/", proof: "https://www.cloudflare.com/trust-hub/compliance-resources/",
} as const;

export interface Answer { q: string; a: string }
export const ANSWERS: { h: string; list: Answer[] }[] = [
  {
    h: "Who and where",
    list: [
      { q: "Who is behind it?", a: "**One person.** Harsh Bhanushali, an engineering student in Vadodara, India, makes and runs Purna, decides what’s kept and why, and answers for it. There’s no company behind it yet." },
      { q: "Where is it hosted?", a: `**At Cloudflare:** the site, its API and one database, which sits in Cloudflare’s Asia-Pacific region. Requests are answered from a data centre near the person who asks, so data can pass through other countries.` },
      { q: "Can the data stay in our country?", a: `**On one device, yes.** With “Only on this device” switched on, nothing is sent. Online we can’t promise it: Cloudflare can [tie a database to a place](${CLOUDFLARE.where}) such as the EU, but only when it’s made. Ours isn’t tied to one, and India isn’t on the list.` },
      { q: "Which other companies handle it?", a: `**Only Cloudflare,** under [its data processing terms](${CLOUDFLARE.terms}), which say where to find its own suppliers. What you email to us goes through Gmail.` },
      { q: "Is there an agreement we can sign?", a: "**Not yet.** Purna has no data processing agreement with any hospital. A clinic that needs one should write to us before anything else." },
    ],
  },
  {
    h: "Getting in",
    list: [
      { q: "How do people sign in?", a: "**They don’t.** There are no accounts and no passwords. A page opens with a random key of 32 bytes that travels in a link, and we keep only its SHA-256 fingerprint. There’s no single sign-on and no second factor." },
      { q: "What can a therapist’s link do?", a: "**Read the rounds, write notes, and set the rounds to come and how much to practise,** for a week, a month or three, as the family chose, or until they stop it. It can’t delete a round or open another family’s page. On a shared computer, open it in a private window: the browser’s history can keep the link." },
      { q: "Do you record who opened a page?", a: `**No.** Our log of requests is switched off. What we can’t switch off are [Cloudflare’s traffic statistics](${CLOUDFLARE.traffic}): for 31 days they keep samples, each with an IP address, a time and the address on our site. There’s never a key, a name or a result in them.` },
    ],
  },
  {
    h: "The data",
    list: [
      { q: "What do you store?", a: "**Rounds, a name the family chose, what they noticed at home, and the therapist’s notes.** No round is sent before somebody presses Save, or “Send to family” on the glasses. A round somebody watches along is passed on, not stored. We don’t ask for phone numbers, dates of birth or medical records, and nothing from a camera or a microphone ever reaches us." },
      { q: "Is it encrypted?", a: `**On its way, and where it rests.** Data travels over HTTPS only: without it the API doesn’t answer, and a page moves itself to it. Cloudflare [encrypts the database](${CLOUDFLARE.atRest}) with AES-256 and holds the keys. We add no encryption of our own, so Harsh and Cloudflare could read what’s stored.` },
      { q: "How long do you keep it?", a: "**Until the family deletes it.** Rounds from glasses that nobody linked to a page go after 30 days." },
      { q: "How is it deleted?", a: `**By the family, with one button.** Every round, note, link and name leaves the database at once. Cloudflare’s [history of the database](${CLOUDFLARE.history}) still holds them until it runs out, after 30 days at most.` },
      { q: "Can we get it out?", a: "**Yes.** The family can download everything as a spreadsheet or as JSON. The therapist’s page has every number of the newest 200 rounds as CSV, and one page to print." },
      { q: "What’s in the logs?", a: `**Errors, never rounds.** Purna writes a line when something fails on our side, when too many wrong codes come in, and when the nightly clean-up has run: what, when, and at which address of the site. There’s no IP address in it, no name, no key and no round. [Cloudflare keeps it](${CLOUDFLARE.logs}) for 7 days at most, and its log of every request is switched off.` },
    ],
  },
  {
    h: "Keeping it running",
    list: [
      { q: "Are there backups?", a: `**Cloudflare’s, for 30 days at most.** It can [put the database back](${CLOUDFLARE.history}) to any minute of that time, and then we delete again what families had deleted since. Purna makes no other copy, so families should download what they want to be sure of. A page that’s only on one device has no backup but that.` },
      { q: "How much uptime do you promise?", a: "**None.** There’s no service agreement and no status page. A check opens the live site once a day and after every release. On a device that has played before, a round works without the internet." },
      { q: "What if there’s a breach?", a: `**We tell the people affected** as soon as we can, in plain words, and the authorities where the law asks for it. We know nobody’s address, so it stands at the top of every family’s and every therapist’s page. [The plan for such a day](${REPO}/blob/main/docs/18-IF-SOMETHING-GOES-WRONG.md) is public. One person does this, so nobody is on call at night.` },
      { q: "What do we have to allow?", a: `**One address:** ${HOST}, over HTTPS and WebSockets. Any browser from August 2022 or later will do: Chrome or Edge 104, Firefox 102, Safari 15.4. So a computer with Windows 7 or 8 can use its last Chrome (109) or Firefox (115). There’s nothing to install, there are no cookies, and nothing loads from any other site.` },
    ],
  },
  {
    h: "Proof",
    list: [
      { q: "Has it been audited or certified?", a: `**No.** Nobody from outside has audited it, and that includes a penetration test. We have no ISO 27001 and no SOC 2, and we don’t claim to meet HIPAA. Cloudflare has [certificates of its own](${CLOUDFLARE.proof}) for what it runs.` },
      { q: "Is it accessible?", a: "**We aim for WCAG 2.1 AA,** and an automatic check runs on every kind of page before each change to the site. Nobody from outside has checked that either. [What isn’t good enough yet](/docs/accessibility)" },
      { q: "Does it use artificial intelligence?", a: "**Not to decide anything.** Every result comes from a rule you can read. One small model follows a face when “Turn with your head” is switched on, and it runs on the device. Nobody’s data trains anything." },
      { q: "Can we read the source code?", a: `**All of it,** [on GitHub](${REPO}), under the MIT licence. You could run a copy of your own.` },
      { q: "Who do we call?", a: `**Harsh, by email:** [${CONTACT}](mailto:${CONTACT}). You’ll have an answer within three days. There’s no phone line.` },
    ],
  },
];

/** A few letters that change when anything on the paper does: an answer, or the list of what's kept. They stand on the paper
 *  and on the page, so a hospital can see whether the one in its file is still the current one. */
export function editionOf(paper: unknown = [ANSWERS, KEPT]): string {
  let h = 0x811c9dc5;                                            // FNV-1a, 32 bits
  for (const c of JSON.stringify(paper)) { h ^= c.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).padStart(7, "0").slice(-4);
}
export const EDITION = editionOf();
/** "23 December 2026". */
export const checkedWords = (() => { const [y, m, d] = CHECKED.split("-").map(Number); return `${d} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`; })();
