// Runs before the page paints. The saved light or dark choice, so there is no flash (no choice = follow the system); and when
// this device reads Purna in another language, the English words drawn ahead of time wait, for two seconds at most.
(function () {
  var d = document.documentElement, at = location;
  // With www in front: the same page at the address without it. What a browser keeps, a family's key above all, it keeps for one
  // address only, and www would be a second one.
  if (/^www\./.test(at.hostname)) at.replace(at.href.replace(/^https?:\/\/www\./, "https://"));
  // Opened without the lock: go to the same page with it. (Not on a computer's own address, where a copy is worked on.)
  else if (at.protocol === "http:" && /\.[a-z]+$/.test(at.hostname) && !/\.(local|localhost|test)$/.test(at.hostname)) at.replace("https:" + at.href.slice(5));
  try {
    var t = localStorage.getItem("purna.theme"), l = /[?&]lang=(es|fr|pt|hi|gu)\b/.exec(location.search) || /^(es|fr|pt|hi|gu)$/.exec(sessionStorage.getItem("purna.lang") || localStorage.getItem("purna.lang") || "");
    if (t === "light" || t === "dark") d.setAttribute("data-theme", t);
    if (l && !/[?&]lang=en\b/.test(location.search)) { d.setAttribute("data-wait", ""); setTimeout(function () { d.removeAttribute("data-wait"); }, 2000); }
  } catch (e) { /* private mode: follow the system, in English */ }
  // From the first press on a link to a part of the page, the page glides there (styles.css).
  addEventListener("click", function (e) { if (e.target.closest && e.target.closest('a[href*="#"]')) d.setAttribute("data-glide", ""); }, true);
})();
