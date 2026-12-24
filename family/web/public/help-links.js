// The help pages used to live at /docs#safety, and those links are in emails people still have. Each page has its own
// address now, so this sends the old ones on before anything is drawn. web-test/docs.test.tsx keeps the list complete.
(function () {
  var pages = "accessibility architecture carers clinicians evidence glossary headsets measures overview privacy report research results safety security setup terms therapists trouble".split(" ");
  var m = /^#([a-z]+)(?:\/([a-z0-9-]+))?$/.exec(location.hash);
  if (m && pages.indexOf(m[1]) >= 0) location.replace("/docs/" + m[1] + (m[2] ? "#" + m[2] : ""));
})();
