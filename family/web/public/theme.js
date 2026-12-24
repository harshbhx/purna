// Runs before the page paints. The saved light or dark choice, so there is no flash (no choice = follow the system); and when
// this device reads Purna in another language, the English words drawn ahead of time wait, for two seconds at most. And it stays
// to see whether the page's own scripts come.
(function () {
  var d = document.documentElement, at = location, lang = "en", own = false;
  // With www in front: the same page at the address without it. What a browser keeps, a family's key above all, it keeps for one
  // address only, and www would be a second one.
  if (/^www\./.test(at.hostname)) at.replace(at.href.replace(/^https?:\/\/www\./, "https://"));
  // Opened without the lock: go to the same page with it. (Not on a computer's own address, where a copy is worked on.)
  else if (at.protocol === "http:" && /\.[a-z]+$/.test(at.hostname) && !/\.(local|localhost|test)$/.test(at.hostname)) at.replace("https:" + at.href.slice(5));
  // A browser from before the summer of 2022 would show these pages without their styles, or a round nobody can see. It gets a page
  // every browser can show, which says what to open instead. (What's mended for the ones just after it: scripts/old-browsers.ts.)
  else if (!window.CSSLayerBlockRule || !CSS.supports("translate", "0")) return at.replace("/old-browser");

  // What this tab keeps for itself (sessionStorage): a round nobody has saved yet, today's minutes, a therapist's link. A phone with little
  // memory closes the browser behind the next app, and Chrome on Android then brings the tab back with its history, but without that. So it
  // stands in the tab's history as well, which goes when the tab does, and is put back from there when all of it is gone.
  var TAB = "purna.tab", soon = 0, left = false;
  try {
    var kept = history.state && history.state.tab;
    if (kept && !sessionStorage.getItem(TAB)) { kept = JSON.parse(kept); for (var k in kept) sessionStorage.setItem(k, kept[k]); }
    sessionStorage.setItem(TAB, "1");
  } catch (e) { /* private mode */ }
  function note() {
    clearTimeout(soon);
    if (left) return;                                               // another page is taking this one's place: its history isn't ours to write in
    try {
      var mine = {}, was = history.state, next = {}, i, k;
      for (i = 0; i < sessionStorage.length; i++) { k = sessionStorage.key(i); if (/^purna\./.test(k) && k !== TAB) mine[k] = sessionStorage.getItem(k); }
      mine = JSON.stringify(mine);
      if (mine === ((was && was.tab) || "{}")) return;
      for (k in was) next[k] = was[k];
      next.tab = mine;
      history.replaceState(next, "");
    } catch (e) { /* the tab keeps what it can */ }
  }
  // Not only when the page is left: what's written then may come too late. A link takes this page away, so for that it's now or never.
  function noteSoon(e) { clearTimeout(soon); if (e.type === "click" && e.target.closest && e.target.closest("a[href]")) note(); else soon = setTimeout(note, 900); }
  ["load", "click", "keyup", "touchend", "popstate", "hashchange"].forEach(function (k) { addEventListener(k, noteSoon, true); });
  addEventListener("purna:tab", note);
  addEventListener("pagehide", function () { left = true; });
  addEventListener("pageshow", function () { left = false; });
  addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") note(); }, true);
  try {
    var t = localStorage.getItem("purna.theme"), l = /[?&]lang=(es|fr|pt|hi|gu)\b/.exec(location.search) || /^(es|fr|pt|hi|gu)$/.exec(sessionStorage.getItem("purna.lang") || localStorage.getItem("purna.lang") || "");
    if (t === "light" || t === "dark") d.setAttribute("data-theme", t);
    if (l && !/[?&]lang=en\b/.test(location.search)) { lang = l[1]; d.setAttribute("data-wait", ""); setTimeout(function () { if (!own) d.removeAttribute("data-wait"); }, 2000); }
    // A round's first screen is drawn ahead for somebody who has never been here (scripts/site.ts). Whoever has choices, a page or
    // rounds of their own on this device, or comes for a check, gets another one, and doesn't see this first.
    own = at.pathname === "/play" && (/[?&]check\b/.test(location.search) || /purna\.(settings|familyKey|own|unsent|saved|played)/.test(Object.keys(localStorage).concat(Object.keys(sessionStorage)).join()));
    if (own) d.setAttribute("data-wait", "");
  } catch (e) { /* private mode: follow the system, in English */ }
  // From the first press on a link to a part of the page, the page glides there (styles.css).
  addEventListener("click", function (e) { if (e.target.closest && e.target.closest('a[href*="#"]')) d.setAttribute("data-glide", ""); }, true);

  // Start, pressed while the first screen is still a picture of itself: it says so, and is pressed once more when it's awake.
  addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-early] button[id]"), late = document.getElementById("late");
    if (!b || b.disabled) return;
    b.disabled = true;
    if (b.id === "play-start" && late) b.textContent = late.content.querySelector("[data-again]").getAttribute("data-again");
    var awake = new MutationObserver(function () { var live = document.getElementById(b.id); if (live && live !== b) { awake.disconnect(); live.click(); } });
    awake.observe(document.getElementById("root"), { childList: true });
  }, true);

  // A press that a phone's browser makes no click of, so that nothing at all would happen: a finger that stays for more than half a second,
  // as a slow or a stiff one does; one that slides a little, as a shaking one does; and one beside a hand that rests on the glass. What it
  // was on is pressed when it lifts. A drag stays a drag, a palm is no finger, and what the browser does make a click of is left to it: it
  // only ever adds the click that's missing. A mouse, a pen that hovers, the keyboard and a screen reader have no part in it.
  var PRESS = "button,summary,label,[role=button],a[data-slot=button],nav a[href^='#'],input[type=checkbox],input[type=radio]";
  var REST = 5000, SHAKES = 32, SCROLLS = 20, PALM = 60, OWN = 100, fingers = {}, owed = [], late = 0, mine = false;      // ms, and the page's own points
  function each(e, act) { for (var i = 0; i < e.changedTouches.length; i++) act(e.changedTouches[i]); }
  function placeOf(el) { var b = el.getBoundingClientRect(); return b.left + b.top; }
  function press(o) {
    owed.splice(owed.indexOf(o), 1);
    if (!o.el.isConnected) return;
    mine = true;
    if (o.el.click) o.el.click();
    else o.el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: o.x, clientY: o.y }));      // a drawn one
    mine = false;
    late = Date.now() + 1000;
  }
  addEventListener("touchstart", function (e) {
    late = 0;
    if (e.touches.length === e.changedTouches.length) fingers = {};  // whatever else is written there has gone without a word
    each(e, function (t) {
      var el = t.target.closest && t.target.closest(PRESS), palm = Math.max(t.radiusX || 0, t.radiusY || 0) > PALM;
      fingers[t.identifier] = { el: palm ? null : el, x: t.clientX, y: t.clientY, at: Date.now(), far: 0, place: el ? placeOf(el) : 0 };
    });
    if (e.touches.length > 1) for (var id in fingers) fingers[id].sure = true;
  }, { capture: true, passive: true });
  addEventListener("touchmove", function (e) {
    each(e, function (t) { var f = fingers[t.identifier]; if (f) f.far = Math.max(f.far, Math.hypot(t.clientX - f.x, t.clientY - f.y)); });
  }, { capture: true, passive: true });
  addEventListener("touchcancel", function (e) { each(e, function (t) { delete fingers[t.identifier]; }); }, true);
  addEventListener("contextmenu", function (e) {                    // Android took it for a long press: no click will come, and a button that's a link needs no menu
    for (var id in fingers) if (fingers[id].el && fingers[id].el.contains(e.target)) { fingers[id].sure = true; if (fingers[id].el.tagName === "A") e.preventDefault(); }
  }, true);
  addEventListener("touchend", function (e) {
    each(e, function (t) {
      var f = fingers[t.identifier], id, el = f && f.el, held, beside = false, on, o;
      delete fingers[t.identifier];
      if (!f) return;
      // Whatever lay there before this finger came only rests there; and this one does, if another has come after it that presses something.
      for (id in fingers) { if (fingers[id].at < f.at) fingers[id].el = null; else if (fingers[id].at > f.at && fingers[id].el) beside = true; }
      held = Date.now() - f.at;
      if (!el || !el.isConnected || beside || held > REST || (!f.sure && held < 300 && f.far < 6)) return;
      if (f.far > (Math.abs(placeOf(el) - f.place) > 2 ? SCROLLS : SHAKES)) return;
      on = document.elementFromPoint(t.clientX, t.clientY);
      if (!on || !el.contains(on)) return;
      o = { el: el, x: t.clientX, y: t.clientY };
      owed.push(o);
      o.wait = setTimeout(press, f.sure ? 0 : OWN, o);              // time for the browser's own click, if it makes one after all
    });
  }, { capture: true, passive: true });
  addEventListener("click", function (e) {
    if (mine) return;
    // The browser's own, and no finger has come down since this one pressed: it's the same press, and it was here already.
    if (e.detail && Date.now() < late) { late = 0; e.preventDefault(); e.stopImmediatePropagation(); return; }
    owed.slice().forEach(function (o) { if (o.el.contains(e.target) || o.el.control === e.target) { clearTimeout(o.wait); owed.splice(owed.indexOf(o), 1); } });
  }, true);

  // The page's own scripts didn't come: a weak line, or an update. An update reaches Cloudflare's servers one after the other, so
  // for half a minute one of them can have the new page and the next one not its scripts yet, and browsers remember "not there".
  // So the page is asked for again with everything it needs, past that memory, and once it's all here it opens anew by itself:
  // three times in five minutes at most. Meanwhile its words can be read, and a page that has none yet says what's going on.
  var waits = [300, 1000, 2000, 4000, 8000, 15000, 30000], tries = 0, busy = false, pressed = false, lost = false, now = null, button = null, label = "";
  function whole(r) { return r.arrayBuffer().then(function () { return r.ok; }); }
  function bring(url) { return fetch(url, { cache: "force-cache" }).then(whole).then(function (ok) { return ok || fetch(url, { cache: "reload" }).then(whole); }); }
  function mayOpen() {
    var s = history.state || {}, before = (s.anew || []).filter(function (t) { return Date.now() - t < 300000; }), next = { anew: before.concat(Date.now()) };
    if (before.length > 2) return false;
    for (var k in s) if (k !== "anew") next[k] = s[k];
    history.replaceState(next, "");
    return true;
  }
  function mend() {
    if (busy) return;
    busy = true;
    fetch(at.pathname + at.search, { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (html) {
      var parts = html.match(/\/assets\/[\w.-]+\.(js|css)\b/g) || [];
      return Promise.all(parts.map(bring)).then(function (came) { return parts.length > 0 && came.every(Boolean); });
    }).catch(function () { return false; }).then(function (all) {
      busy = false;
      if (all && (pressed || mayOpen())) return at.reload();
      pressed = false;
      if (button) button.textContent = label;
      else if (tries > 2) say(false);
      if (tries < waits.length) setTimeout(mend, waits[tries++]);
    });
  }
  /** On a page that has no words of its own: this one's, from components/site/late.tsx. `slow`: nothing is wrong, it's only late. */
  function say(slow) {
    var root = document.getElementById("root"), late = document.getElementById("late"), early = root.querySelector("[data-early]");
    if (now) now.remove();
    if (!late || (root.firstChild && !early) || (early && slow && !own)) return;
    if (early) early.hidden = true;
    now = late.content.firstElementChild.cloneNode(true);
    now.querySelectorAll("[lang]").forEach(function (one) { if (one.lang !== lang) one.remove(); });
    button = now.querySelector("[data-again]");
    label = button.textContent;
    if (slow) { now.querySelector("h1").textContent = button.getAttribute("data-again"); now.querySelector("p").remove(); button.remove(); button = null; }
    else button.onclick = function () { pressed = true; tries = 0; button.textContent = button.getAttribute("data-again"); mend(); };
    root.parentNode.insertBefore(now, root);
  }
  addEventListener("error", function (e) {
    var el = e.target, kind = el.tagName === "SCRIPT" ? "script" : el.tagName === "LINK" ? el.rel : "", src = el.src || el.href || "";
    if (!kind || src.indexOf(at.origin + "/assets/") !== 0) return;
    // A part the page manages without (lib/part.ts): it's there the next time.
    if (kind !== "script" && (kind !== "stylesheet" || document.readyState === "complete")) { setTimeout(function () { bring(src).catch(function () {}); }, 20000); return; }
    if (lost) return;
    lost = true;
    addEventListener("online", mend);
    mend();
  }, true);
  setTimeout(function () { if (!lost) say(true); }, 8000);
  document.addEventListener("load", function (e) { if (now && e.target.tagName === "SCRIPT") { now.remove(); now = null; } }, true);      // (it never gets as far as the window)
})();
