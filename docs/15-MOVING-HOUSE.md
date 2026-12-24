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

Open a pull request and merge it. Cloudflare builds `main` by itself and connects the new address to the same Worker.

## After

- Open the new address, play a round and save it.
- **Leave the old addresses on.** `purna.byharsh.cv` and `purna.dualmindlab.tech` answer from the same Worker, so sent links, therapists' links and Lenses already installed keep working. A family's key is kept by the browser *for one address*, so sending people from the old one to the new one would lock them out of their own page. Each page tells search engines which address is the real one (`rel="canonical"`), so there is no need to.
- **Keep paying for an address that has ever held a family's key,** and let it renew by itself. The key sits in a browser under that address, and nobody can move it.
- Google Search Console: add the new address, send `/sitemap.xml`, and use *Change of address*.
- GitHub: the website field and the social preview picture of the repository (`docs/img/social-preview.jpg`).
- Email: make `hello@` on the new domain (Cloudflare Email Routing is free), then change `CONTACT` in `facts.ts`.
- The Lens: `Assets/Scripts` has the address for new builds. Build and publish it again when it suits; the old address keeps answering.

## When an address has to go

Say it runs out, or it costs too much to keep. Whoever saved a page there and has no copy, no other device and no link to it loses the page, so do this while it still answers.

1. Ask the people you know who use it to open their page there, invite their other phone, or take a copy (**More**, then **Take a copy**).
2. Take the address out of `routes` in `family/wrangler.toml`, out of `connect-src` in `family/web/public/_headers`, and out of `03-ARCHITECTURE.md` §6.1, in one pull request. If the domain is gone from the Cloudflare account while its line is still there, every deploy after that fails.
3. Lenses that still send there can't reach Purna any more. A new build has the new address.
