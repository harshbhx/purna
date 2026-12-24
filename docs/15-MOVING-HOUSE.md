# Moving to a new address (purna.tech)

Purna lives at one address, written once in `family/web/src/lib/facts.ts` (`SITE`) and repeated in the places that can't read code: the installers, the workflows, the guides, the Lens. One script changes all of them together.

## Before

1. Buy the domain. On 23 December 2026 purna.tech, purna.health, purna.app, purna.org and getpurna.com were free; purna.in, purna.co, purna.io, purna.care and purnahealth.com were taken.
2. Add it to the Cloudflare account that holds the `purna-family` Worker, and point the domain's nameservers there. Wait until Cloudflare calls it active.
3. Put it, and the same with `www.` in front, in `routes` in `family/wrangler.toml`, and `wss://` with it in `connect-src` in `family/web/public/_headers`. An address that isn't in `routes` is taken off by the next deploy.

**purna.tech is this far since 24 December 2026.** It opens the same Purna, `www.purna.tech` sends people to it, and a page saved at one address isn't on the other. Until the move below, every page still names purna.byharsh.cv.

## The move

```bash
node family/scripts/move-house.mjs purna.tech            # shows every place it would change
node family/scripts/move-house.mjs purna.tech --write    # changes them, and adds the address to wrangler.toml and _headers
cd family && npm run brand                                # the share pictures and the printed pages carry the address too
npm run typecheck && npm test && npm run test:web && npm run build
```

`npm run brand` doesn't print everything. The sheets on paper, the page for partners, the testers' kit, the IT answers and the pilot's papers each have a command of their own, at the top of their file in `scripts/papers` (`on-paper.print.ts`, `one-page.print.ts`, `testers.print.ts`, `it-answers.ts`, `pilot/print.ts`), and `npm run test:web` names every one that still says the old address.

Open a pull request and merge it. Cloudflare builds `main` by itself and connects the new address to the same Worker.

## After

- Open the new address, play a round and save it.
- **Leave the old addresses on.** `purna.byharsh.cv` and `purna.dualmindlab.tech` answer from the same Worker, so sent links, therapists' links and Lenses already installed keep working. A family's key is kept by the browser *for one address*, so nobody is ever sent on from a page that keeps something: `/family`, `/play`, `/join`, `/doctor`, `/along` and `/xr`. Pages that are only read are sent on, for search engines: the next part.
- **Keep paying for an address that has ever held a family's key,** and let it renew by itself. The key sits in a browser under that address, and nobody can move it.
- Search engines: the next part.
- GitHub: the website field and the social preview picture of the repository (`docs/img/social-preview.jpg`).
- Email: make `hello@` on the new domain (Cloudflare Email Routing is free), then change `CONTACT` in `facts.ts`.
- The Lens: `Assets/Scripts` has the address for new builds. Build and publish it again when it suits; the old address keeps answering.

## Search engines

Google knows a site by its address, so a new address starts from nothing unless the old one hands over. Naming the new one in every page (`rel="canonical"`) is a hint. Handing over takes a permanent redirect: *Change of address* in Search Console is [for sites that already have one](https://support.google.com/webmasters/answer/9370220), and looks for it on the old home page and a few others before it takes the move. So the pages that are only read send people on, and the pages that keep something stay where they are. It's easiest before the first family has saved a page at the old address: after that, whoever comes in by the old home page lands on the new one, which doesn't know them. Their page is still at purna.byharsh.cv/family, and an invite from there brings it over.

In this order, about an hour:

1. **Before the move.** [Search Console](https://search.google.com/search-console), *Add property*, *Domain*: `purna.byharsh.cv`, then `purna.dualmindlab.tech`, then `purna.tech` (that one covers `www` too). Each asks for a line of text: in Cloudflare, that domain, *DNS*, *Add record*, type TXT, paste, save. Then *Verify*. All three with the same Google account.
2. **The move**, as above. The canonical addresses, the sitemap, the versions in Hindi and Gujarati, the share pictures and the data for search engines all come from `SITE`, so they change with it.
3. **The redirect.** Cloudflare, the domain `byharsh.cv`, *Rules*, *Create rule*, *Redirect Rule*. Name: *Pages to read have moved*. *Custom filter expression*, *Edit expression*:

   ```
   (http.host eq "purna.byharsh.cv" and (http.request.uri.path in {"/" "/hi" "/gu" "/hi/for-families" "/gu/for-families" "/for-families" "/for-therapists" "/science" "/devices" "/about" "/updates" "/brand" "/results" "/pilot" "/trust" "/partners" "/paper" "/testers" "/look" "/words" "/guides" "/docs"} or starts_with(http.request.uri.path, "/guides/") or starts_with(http.request.uri.path, "/docs/")))
   ```

   Then: *Dynamic*, `concat("https://purna.tech", http.request.uri.path)`, *301*, *Preserve query string* on. *Deploy*. The free plan has room for ten such rules.
4. **Look.** Open purna.byharsh.cv: the address changes to purna.tech. Open purna.byharsh.cv/family: it doesn't. If the first one doesn't change, the rule isn't reached: stop here, and leave the rest.
5. **Search Console, purna.tech:** *Sitemaps*, `https://purna.tech/sitemap.xml`, *Submit*. Then paste the home page, `/paper`, `/for-families` and `/hi` into the bar at the top, one after the other, and press *Request indexing*.
6. **Search Console, purna.byharsh.cv:** *Settings*, *Change of address*, `purna.tech`, *Validate and update*. The same for `purna.dualmindlab.tech` once it has the same rule. Google asks to keep the redirects for 180 days at least, and [for as long as possible](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).
7. **[Bing Webmaster Tools](https://www.bing.com/webmasters):** sign in with the same Google account, *Import*, pick purna.tech. The sitemap comes with it. Bing's own tool for moving a site is gone, says Microsoft's forum; the redirect has to do it.

Then, in a chat with yourself, send purna.tech, purna.tech/play, purna.tech/hi and one guide. WhatsApp shows each with a picture, a name and a line. It remembers what it saw at an address, so check a new one first.

## When an address has to go

Say it runs out, or it costs too much to keep. Whoever saved a page there and has no copy, no other device and no link to it loses the page, so do this while it still answers.

1. Ask the people you know who use it to open their page there, invite their other phone, or take a copy (**More**, then **Take a copy**).
2. Take the address out of `routes` in `family/wrangler.toml`, out of `connect-src` in `family/web/public/_headers`, and out of `03-ARCHITECTURE.md` §6.1, in one pull request. If the domain is gone from the Cloudflare account while its line is still there, every deploy after that fails.
3. Lenses that still send there can't reach Purna any more. A new build has the new address.
