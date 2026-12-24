// Keeps a round working without the internet, on a device where someone practises: lib/offline.ts puts it there from /play
// and the family's page, never from the public pages. It holds what a round needs, all from one build, the voice in the
// language they picked, and a page that says there's no internet. The network always comes first for a page, so nobody sees an
// old Purna while a new one can be reached.
//
// It never touches the API, keeps no copy of anyone's rounds, and leaves saved versions of the site (/hackathon) alone.
// scripts/offline.ts fills in the lists at every build: the pages, what they all need, and what only one language needs. To take
// it off every device, deploy a sw.js that unregisters itself (docs/03-ARCHITECTURE.md).
const BUILD = "__BUILD__", PAGES = __PAGES__, FILES = __FILES__, OWN = __OWN__;
const HERE = `purna-${BUILD}`, VOICE = "purna-voice";
/** How long a page may take to arrive before the one kept here is shown (ms): a weak signal is worse than none. */
const SLOW = 3500;
const known = new Set([...FILES, ...Object.values(OWN).flat()]);

// All of it or nothing: a page and its files always come from the same build. If one is missing, the next visit tries again.
self.addEventListener("install", (e) => e.waitUntil(keep()));
async function keep() {
  const c = await caches.open(HERE);
  await c.addAll([...FILES, ...(await languages()).flatMap((l) => OWN[l] ?? [])]);
  for (const p of PAGES) {
    const res = await fetch(p);
    if (!res.ok) throw new Error(`${p} ${res.status}`);
    if (!res.redirected) await c.put(p, res);          // while a saved version is live, today's pages lead there
  }
}

/** The languages somebody reads Purna in on this device: the ones it keeps a voice for. */
async function languages() {
  const c = await caches.open(VOICE);
  return [...new Set((await c.keys()).map((k) => new URL(k.url).pathname.split("/")[2]))];
}

// A new build waits until the last page of the old one is closed, so a round is never cut in half.
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("purna-") && name !== HERE && name !== VOICE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin || u.pathname.startsWith("/api/") || u.pathname.startsWith("/hackathon")) return;
  if (r.mode === "navigate") e.respondWith(page(r, u.pathname));
  else if (known.has(u.pathname)) e.respondWith(file(r, u.pathname, HERE));
  else if (u.pathname.startsWith("/voice/")) e.respondWith(file(r, u.pathname, VOICE));
});

async function page(r, path) {
  const c = await caches.open(HERE), kept = PAGES.includes(path) ? await c.match(path) : undefined;
  try {
    const live = fetch(r), res = await (kept ? Promise.race([live, new Promise((_, no) => setTimeout(() => no(new Error("slow")), SLOW))]) : live);
    return kept && res.status >= 500 ? kept : res;       // trouble at Purna's end is no reason to stop a round
  } catch { return kept || (await c.match("/offline")) || Response.error(); }
}
async function file(r, path, where) {
  const c = await caches.open(where), kept = await c.match(path);
  if (kept) return kept;
  const res = await fetch(r);
  if (res.ok && where === VOICE) await c.put(path, res.clone());
  return res;
}

// The language on the page: its words and letters, and then its voice. What's missing is fetched, a few at a time, and lines
// nothing says any more go.
self.addEventListener("message", (e) => { if (Array.isArray(e.data?.voice)) e.waitUntil(learn(e.data.voice)); });
async function learn(lines) {
  const here = await caches.open(HERE), own = OWN[lines[0]?.split("/")[2]] ?? [], got = await Promise.all(own.map((p) => here.match(p)));
  await here.addAll(own.filter((_, i) => !got[i])).catch(() => { /* from an older build: the next one brings them */ });
  const c = await caches.open(VOICE), want = new Set(lines), of = lines[0]?.split("/").slice(0, 3).join("/") + "/";
  const have = new Set((await c.keys()).map((k) => new URL(k.url).pathname));
  for (const p of have) if (p.startsWith(of) && !want.has(p)) await c.delete(p);
  const todo = lines.filter((p) => !have.has(p));
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let p = todo.shift(); p; p = todo.shift()) {
      try { const res = await fetch(p); if (res.ok) await c.put(p, res); } catch { return; }
    }
  }));
}
