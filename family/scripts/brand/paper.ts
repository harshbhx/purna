// Everything that goes on paper: a poster for a waiting room (A4 and Letter), a leaflet for families, Harsh's card, a letterhead (PDF
// and Word) and an email signature. The words stand here; docs/brand/README.md says where each fact comes from.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { HOST } from "../../web/src/components/brand/pack";
import { CONTACT, SITE } from "../../web/src/lib/facts";
import { en } from "../../web/src/lib/site-text/en";
import { doc, finish, halfMark, lay, logo, mark, MARIGOLD, mm, NIGHT, pdf, PETAL, pic, plate, png, PUBLIC, qr, thing, TMP, WHITE } from "./studio";
import { letterhead } from "./word";

const OUT = resolve(PUBLIC, "logos/paper"), WORK = `${TMP}/paper`, SOFT = "#4a3560", MIST = "#e4d9f0";
/** Said on every sheet that ends up in someone's hands. */
const HONEST = "A practice tool, not a medical device. First pilot in preparation.";

/** The pictures of a page, flattened into one JPEG at print sharpness, so a PDF weighs what a photo weighs. Sizes in millimetres. */
async function paint(name: string, w: number, h: number, css: string, body: string) {
  const file = `${WORK}/${name}`;
  await (await lay(doc(`body{width:${mm(w)}px;height:${mm(h)}px;overflow:hidden;position:relative}.pic{position:absolute}svg{display:block}${css}`, body), mm(w), mm(h), 2.6)).screenshot({ path: `${file}.png` });
  finish("pictures", [{ png: `${file}.png`, jpg: `${file}.jpg`, quality: 88 }]);
  return `file://${file}.jpg`;
}
/** How a sheet looks, for the page (/brand). `clip`: only this part of it, in millimetres. */
async function preview(name: string, html: string, w: number, h: number, width: number, clip: [number, number, number, number] = [0, 0, w, h]) {
  const shot = `${WORK}/${name}-look.png`, [x, y, cw, ch] = clip.map(mm);
  await (await lay(html, mm(w), mm(h), 2)).screenshot({ path: shot, clip: { x, y, width: Math.floor(cw), height: Math.floor(ch) } });
  finish("pictures", [{ png: shot, small: `${OUT}/small/purna-${name}`, width }]);
}

// ---- a poster for a waiting room: one question you can read from the far chair, then the signs, then what to do
/** A door frame with one half of it in shade: the picture from the guide about a safer home. */
const DOOR = `<svg viewBox="16 4 68 90"><path d="M71 93V20.5L45 31V93Z" fill="${MARIGOLD}"/><circle cx="50.5" cy="60" r="2.6" fill="${NIGHT}"/><path d="M50 6H67A15 15 0 0 1 82 21V93H71V22A5 5 0 0 0 66 17H50Z" fill="${NIGHT}"/><path d="M50 6H33A15 15 0 0 0 18 21V93H29V22A5 5 0 0 1 34 17H50Z" fill="#cdb9e4"/></svg>`;
async function poster(size: "a4" | "letter") {
  const [w, h, call] = size === "a4" ? [210, 297, "Call 112 now, or 999 in the UK."] : [215.9, 279.4, "Call 911 now."];
  // From the foot up: what to do, the signs, and the plate over their edge. Letter is shorter, so there the plate gives a little.
  const foot = h - 68, panel = foot - 40, across = size === "a4" ? 122 : 106, col = (w - 30) / 3, at = (i: number) => 15 + col * i, mid = panel + 20.5;
  const ground = await paint(`poster-${size}`, w, h,
    `body{background:${MARIGOLD}}.w,.n{left:-3px;right:-3px;bottom:-3px}.w{top:${mm(panel)}px;background:#fff;border-radius:${mm(10)}px ${mm(10)}px 0 0}.n{top:${mm(foot)}px;background:${NIGHT}}.door{left:${mm(at(2) + 3)}px;top:${mm(mid - 10.5)}px;width:${mm(15.8)}px}`,
    `<div class="pic w"></div><div class="pic n"></div>${plate("half", mm(across), mm(w - 52), mm(panel - across / 2 + 4))}${thing("book", mm(25), mm(at(0)), mm(mid - 9))}${thing("glasses", mm(25), mm(at(1)), mm(mid - 5), -7)}<div class="pic door">${DOOR}</div>`);
  const html = doc(`@page{size:${w}mm ${h}mm;margin:0}body{width:${w}mm;height:${h}mm;position:relative;overflow:hidden}body>*{position:absolute}svg{display:block}.ground{inset:0;width:100%;height:100%}
    .by{right:15mm;top:15mm;width:34mm}h1{left:14.5mm;top:12mm;font-size:86pt}.lead{left:15.5mm;top:${size === "a4" ? 82 : 77}mm;width:${size === "a4" ? 71 : 80}mm;font-size:17pt;line-height:1.33}.lead b{display:block;margin-top:4mm;font-weight:700;text-wrap:balance}
    ul{left:15mm;top:${panel}mm;width:${w - 30}mm;height:40mm;list-style:none;display:grid;grid-template-columns:repeat(3,1fr);align-items:center}li{padding:1mm ${(col - 58).toFixed(1)}mm 0 29mm;font-size:13.4pt;line-height:1.25;text-wrap:balance}li:last-child{padding-left:23mm}
    .do{left:15.5mm;top:${foot + 7}mm;width:124mm;color:#fff}h2{font-size:27pt;line-height:1.02}.do p{margin-top:3mm;font-size:13.4pt;line-height:1.32}.do .now{margin-top:4.5mm;border-left:1.1mm solid ${MARIGOLD};padding-left:3.4mm;font-weight:600}
    .fine{left:15.5mm;right:15mm;bottom:5.4mm;font-size:7.8pt;line-height:1.35;color:${MIST}}
    .code{right:15mm;top:${foot + 9}mm;width:34mm;border-radius:2.6mm;overflow:hidden}.scan{right:15mm;top:${foot + 44.5}mm;width:60mm;text-align:right;color:#fff;font-size:11.4pt;line-height:1.28}.scan b{font-weight:600}`,
    `<img class="ground" src="${ground}" alt="A dinner plate from above. The food on its right half has been eaten. The food on its left half hasn’t been touched.">
     <div class="by">${logo(NIGHT, WHITE)}</div><h1 class="d">Only half<br>the plate?</h1>
     <p class="lead">After a stroke, some people stop noticing one side of the world: half the plate, a doorway, even you. Their eyes work. Their attention doesn’t reach that side. <b>It’s called spatial neglect.</b></p>
     <ul><li>The first words of every line go missing.</li><li>Things on that side can’t be found.</li><li>A shoulder catches the door, always the same one.</li></ul>
     <div class="do"><h2 class="d">Seen it? Tell their<br>doctor or therapist.</h2><p>Say what you saw, and on which side.</p><p class="now">A drooping face, a weak arm, sudden trouble speaking: it can be a stroke. ${call}</p></div>
     <div class="code">${qr(`${SITE}/guides`)}</div><p class="scan">What helps at home<br><b>${HOST}/guides</b></p>
     <p class="fine">Signs from Kessler Foundation’s guide for families and StrokEngine, in our words. Not yet reviewed by a clinician. From Purna, free home practice for spatial neglect. ${HONEST}</p>`, "Only half the plate? A poster about spatial neglect");
  await pdf(html, w, h, `${OUT}/purna-poster-${size}.pdf`);
  console.log(finish("scan", [{ pdf: `${OUT}/purna-poster-${size}.pdf`, says: `${SITE}/guides` }]));
  await preview(`poster-${size}`, html, w, h, 640);
}

// ---- a leaflet for families: useful to someone who never opens Purna
async function leaflet() {
  // The picture of the table fades at its edges. Four pieces of cloth cover what's cut in half there: a hand and its shadow, a phone, a
  // bowl and a book. Drawn in the picture's own measure (1200 wide), round the things that stay.
  const cloth = `<svg class="pic h" viewBox="0 0 1200 1125"><g fill="${MARIGOLD}" style="filter:blur(2.4px)"><path d="M40 -30H445V70L436 82L396 72H352L345 99L300 101H245L205 177L160 181L130 194L104 213L78 250H40Z"/><path d="M545 -30H649V84L640 101H545Z"/><path d="M848 -30H1045V150H935L905 133L880 122L848 96Z"/><path d="M978 160H1240V420H978Z"/></g></svg>`;
  const cover = await paint("leaflet-cover", 148.5, 210, `body{background:${MARIGOLD}}.h{width:${mm(196)}px;left:${mm(-17)}px;top:${mm(52)}px}.logo{left:${mm(72)}px;top:${mm(190)}px;width:${mm(34)}px}`, `<img class="pic h" src="${pic("story/hands.webp")}">${cloth}<div class="pic logo">${logo(NIGHT, WHITE)}</div>`);
  const plates = await paint("leaflet-plate", 74, 74, `body{background:#fff}`, plate("half", mm(54), mm(33), mm(34)));
  const PAGES = [
    `<section class="p one"><img src="${cover}" alt="A table from above, with a marigold cloth. A woman’s hand reaches from the left for the hand of the man sitting there."><h1 class="d">When they stop<br>noticing one side</h1><p>For families, after a stroke</p></section>`,
    `<section class="p two"><h2 class="d">It has a name</h2>
      <p>After a stroke, a person can stop noticing one side of the world, most often the left. It’s called <b>spatial neglect</b>.</p>
      <p>Their eyes work. Their attention doesn’t go to that side, so to them nothing is missing. They aren’t ignoring you, and they can’t fix it by trying harder.</p>
      <h2 class="d">What you might see</h2>
      <img src="${plates}" alt="A plate with only its right half eaten.">
      <ul><li>Food left on one half of the plate</li><li>A shoulder that catches the door, always the same one</li><li>Half of the face unshaved, or without make-up</li><li>The first words of every line missed</li><li>Eyes that don’t turn to you when you stand on that side</li></ul>
      <p class="last">One of these alone can mean many things. Several, always on the same side, are worth a call to their doctor or therapist.</p></section>`,
    `<section class="p three"><h2 class="d">What helps today</h2>
      <ol><li><b>Sit on the side they miss.</b> Talk to them from there. Say “I’m over here”, not “look left”: what “left” means to them may have changed.</li>
      <li><b>Give that side something good.</b> The TV, a family photo, flowers, your chair.</li>
      <li><b>Keep what they need on the other side.</b> Glasses, phone, the call button, and a drink, if they’re allowed one by themselves.</li>
      <li><b>Turn the plate.</b> Half way round, near the end of the meal.</li>
      <li><b>Make that side safe.</b> Move hot drinks and low tables. In a wheelchair, check both brakes.</li>
      <li><b>Pick a quiet moment.</b> Rested, with the TV off, one thing at a time.</li></ol>
      <p class="last"><b>And you?</b> Ask for help before you need it. Take time off, and don’t feel guilty about it.</p></section>`,
    `<section class="p four"><h2 class="d">Ask their therapist</h2>
      <ul><li>Is it neglect, a missing part of their sight, or both?</li><li>What can we do at home until next time?</li><li>What isn’t safe yet: the stove, the stairs, going out, driving?</li><li>What would you change in our home first?</li></ul>
      <div class="write"><p>The side they miss</p><p>Who to call, and the number</p></div>
      <div class="now"><h2 class="d">Call for help at once</h2><p>If a face droops, an arm goes weak, or speech, sight or balance suddenly change, it can be a stroke. Call 112 in India and the EU, 999 in the UK, 911 in the US and Canada.</p></div>
      <div class="more">${qr(`${SITE}/for-families`)}<p><b>More that helps, and free practice for home</b>${HOST}/for-families</p></div>
      <p class="fine">From Kessler Foundation’s guide for families and StrokEngine, in our words. Turning the plate is our own suggestion. Not yet reviewed by a clinician. Made by Purna. ${HONEST}</p></section>`,
  ];
  const css = `svg{display:block}.p{position:relative;width:148mm;height:210mm;overflow:hidden;padding:12.5mm 13mm 11mm;font-size:13.4pt;line-height:1.36;background:#fff;break-inside:avoid}.p>p+p{margin-top:2.8mm}b{font-weight:700}h2{font-size:27pt}h2+p{margin-top:3.4mm}ul,ol{list-style:none}
    .one{background:${MARIGOLD};padding:0}.one img{position:absolute;inset:0;width:100%;height:100%}.one h1{position:absolute;left:12.5mm;top:11mm;font-size:47pt}.one p{position:absolute;left:13.5mm;top:45.5mm;font-size:17pt}
    .two p+h2{margin-top:9.5mm}.two img{position:absolute;left:78mm;top:100mm;width:74mm;mix-blend-mode:multiply}.two ul{margin-top:4.6mm;width:70mm;display:grid;gap:3.4mm;text-wrap:balance}.two li,.four li{position:relative;padding-left:7mm}.two li:before,.four li:before{content:"";position:absolute;left:0;top:1.5mm;width:3.4mm;height:3.4mm;border-radius:50%;background:${MARIGOLD}}
    .last{position:absolute;left:13mm;right:13mm;bottom:12mm;text-wrap:pretty}
    .three{background:${PETAL}}.three ol{margin-top:6mm;display:grid;gap:5.2mm;counter-reset:n}.three li{text-wrap:pretty;counter-increment:n;position:relative;padding-left:14.5mm}.three li b{display:block;font-size:16pt;line-height:1.2}.three li:before{content:counter(n);position:absolute;left:0;top:-.2mm;width:9.8mm;height:9.8mm;border-radius:50%;background:${MARIGOLD};display:grid;place-items:center;font:800 15.5pt/1 Gabarito}
    .four ul{margin-top:4.4mm;display:grid;gap:2.5mm;text-wrap:pretty}.write{display:grid;gap:4mm;margin-top:7mm}.write p{border-bottom:.35mm solid ${NIGHT};padding-bottom:9mm;font-weight:600;font-size:12.4pt;line-height:1.2}
    .now{margin-top:8mm;background:${MARIGOLD};border-radius:6mm;padding:5mm 6mm 5.6mm}.now h2{font-size:19pt}.now p{text-wrap:pretty;margin-top:1.6mm;font-size:12.8pt;line-height:1.33}
    .more{position:absolute;left:13mm;right:13mm;bottom:24.5mm;display:flex;align-items:center;gap:3.5mm;font-size:12.4pt;line-height:1.3}.more svg{width:26mm;margin:-2.4mm 0 -2.4mm -3mm;flex:none}.more b{display:block}.fine{position:absolute;left:13mm;right:13mm;bottom:8.5mm;font-size:8.2pt;line-height:1.35;color:${SOFT}}`;
  // To read on a screen, page after page; and to print on both sides of one sheet and fold: the back and the front, then the inside.
  await pdf(doc(`@page{size:148mm 210mm;margin:0}.p{break-after:page}.p:last-child{break-after:auto}${css}`, PAGES.join(""), "When they stop noticing one side. For families, after a stroke"), 148, 210, `${OUT}/purna-leaflet-to-read.pdf`);
  const sheet = (a: number, b: number) => `<div class="sheet">${PAGES[a]}${PAGES[b]}</div>`;
  await pdf(doc(`@page{size:297mm 210mm;margin:0}.sheet{width:297mm;height:210mm;display:flex;justify-content:space-between;break-after:page}.sheet:last-child{break-after:auto}.sheet .p{width:148.5mm}${css.replace("width:148mm", "width:148.5mm")}`, sheet(3, 0) + sheet(1, 2), "When they stop noticing one side. A leaflet to print and fold"), 297, 210, `${OUT}/purna-leaflet-to-fold.pdf`);
  console.log(finish("scan", ["read", "fold"].map((x) => ({ pdf: `${OUT}/purna-leaflet-to-${x}.pdf`, says: `${SITE}/for-families` }))));
  for (const [i, p] of PAGES.entries()) await preview(`leaflet-${i + 1}`, doc(css, p), 148, 210, 480);
}

// ---- Harsh's card: the front has the logo with its lit side cut away by the edge of the card. It's on the back.
/** 89 x 51 mm when cut, the usual size in India and the US, with 3 mm of colour over the edge and marks that show where to cut. */
const CARD = { w: 89, h: 51, bleed: 3, room: 10 };
async function card() {
  const { w, h, bleed, room } = CARD, W = w + room * 2, H = h + room * 2, k = (w - 8.5) / 3068, flower = 960 * k;                                        // logo units to millimetres: its middle on the edge, its end 8.5 mm from the other
  const edge = room - bleed, cut = [...[room, room + w].flatMap((x) => [`M${x} 1.6V${edge}`, `M${x} ${H - edge}V${H - 1.6}`]), ...[room, room + h].flatMap((y) => [`M1.6 ${y}H${edge}`, `M${W - edge} ${y}H${W - 1.6}`])].join("");
  const word = /<path d="(M325[^"]+)"/.exec(logo(NIGHT, WHITE))![1];
  const marks = `<svg class="marks" viewBox="0 0 ${W} ${H}"><path d="${cut}" fill="none" stroke="#000001" stroke-width=".09"/></svg>`;
  const face = (ground: string, inside: string) => `<section class="face"><div class="ink" style="background:${ground}"></div><div class="trim">${inside}</div>${marks}</section>`;
  const FRONT = face(MARIGOLD, `<div class="half" style="left:0">${halfMark("R", NIGHT)}</div><svg class="word" viewBox="0 -729 3548 960"><path d="${word}" fill="${NIGHT}" transform="translate(1126 0)"/></svg>`);
  const BACK = face(NIGHT, `<h1 class="d">Harsh Bhanushali</h1><p class="role">Founder</p><p class="what">Free home practice for people who stop noticing one side after a stroke</p><p class="at">${HOST}<br>${CONTACT}</p><div class="half" style="right:0">${halfMark("L", MARIGOLD)}</div>`);
  const css = `@page{size:${W}mm ${H}mm;margin:0}svg{display:block}.face{position:relative;width:${W}mm;height:${H}mm;overflow:hidden;break-after:page}.face:last-child{break-after:auto}.ink{position:absolute;inset:${room - bleed}mm}.trim{position:absolute;left:${room}mm;top:${room}mm;width:${w}mm;height:${h}mm}.trim>*{position:absolute}.marks{position:absolute;inset:0;width:100%;height:100%}
    .half{top:${(h - flower) / 2}mm;width:${flower / 2}mm;height:${flower}mm}.half svg{width:100%;height:100%}.word{left:${-flower / 2}mm;top:${(h - flower) / 2}mm;width:${3548 * k}mm;height:${flower}mm;overflow:visible}
    h1{left:7mm;top:6.2mm;color:#fff;font-size:15.5pt}.role{left:7.1mm;top:13mm;color:${MIST};font-size:9.4pt}.what{left:7.1mm;top:22.2mm;width:52mm;color:#fff;font-size:8.2pt;line-height:1.32}.at{left:7.1mm;bottom:6mm;color:#fff;font-size:8.8pt;line-height:1.4;font-weight:600}`;
  await pdf(doc(css, FRONT + BACK, "Harsh Bhanushali, Purna: business card"), W, H, `${WORK}/card.pdf`);
  // Printing inks in place of screen colours, and the boxes a printer's software looks for: where the colour ends, and where to cut.
  finish("card", { from: `${WORK}/card.pdf`, to: `${OUT}/purna-business-card.pdf`, trim: [room, room, w, h], bleed });
  for (const [side, html] of [["front", FRONT], ["back", BACK]]) await preview(`card-${side}`, doc(css, html), W, H, 900, [room, room, w, h]);
}

// ---- the letterhead, with a starting line down its left edge, the way the site's own print has
async function letter() {
  const html = doc(`@page{size:A4;margin:0}body{width:210mm;height:297mm;position:relative}body>*{position:absolute}svg{display:block}.line{left:9mm;top:0;width:3.2mm;height:297mm;background:${MARIGOLD}}.logo{left:24mm;top:15mm;width:39mm}.foot{left:24mm;right:20mm;bottom:12mm;display:flex;justify-content:space-between;font-size:9pt;line-height:1.45;color:${SOFT}}.foot p+p{text-align:right}.foot b{color:${NIGHT};font-weight:600}`,
    `<div class="line"></div><div class="logo">${logo(NIGHT, MARIGOLD)}</div><div class="foot"><p><b>Harsh Bhanushali</b>, Founder<br>${CONTACT}</p><p><b>${HOST}</b><br>A practice tool, not a medical device</p></div>`, "Purna letterhead");
  await pdf(html, 210, 297, `${OUT}/purna-letterhead.pdf`);
  await preview("letterhead", html, 210, 297, 560);
  await png(doc(`body{width:1600px;height:433px}svg{display:block;width:100%}`, logo(NIGHT, MARIGOLD)), 1600, 433, `${WORK}/logo.png`, true);
  await png(doc(`body{background:${MARIGOLD}}`, ""), 200, 200, `${WORK}/line.png`);
  letterhead(`${OUT}/purna-letterhead.docx`, { logo: `${WORK}/logo.png`, line: `${WORK}/line.png`, name: "Harsh Bhanushali", contact: CONTACT, host: HOST, site: SITE });
}

// ---- the email signature: a table with its styles in every cell, because Gmail throws away everything else
async function signature() {
  // The mark brings its own dark ground, so it looks the same in a light and a dark inbox. It's asked for from the site.
  await png(doc(`body{width:192px;height:192px}.t{width:192px;height:192px;border-radius:46px;background:${NIGHT};padding:27px}svg{display:block;width:100%}`, `<div class="t">${mark(WHITE, MARIGOLD)}</div>`), 192, 192, `${PUBLIC}/logos/purna-mark-email.png`, true);
  const a = (href: string, text: string) => `<a href="${href}" style="color:#5b2f8f;text-decoration:none">${text}</a>`, cell = "font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;color:#2a1140";
  const table = (from: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>
<td valign="top" style="padding:3px 16px 0 0"><a href="${SITE}"><img src="${from}/logos/purna-mark-email.png" width="56" height="56" alt="Purna" style="display:block;width:56px;height:56px;border:0"></a></td>
<td valign="top" style="${cell}"><b style="font-size:16px">Harsh Bhanushali</b><br>Founder, Purna<br>${a(SITE, HOST)}<br>${a(`mailto:${CONTACT}`, CONTACT)}<br><span style="font-size:13px;color:#5f4c72">${en.tagline} A practice tool, not a medical device.</span></td>
</tr></table>`;
  writeFileSync(`${OUT}/purna-email-signature.html`, `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Harsh Bhanushali, Purna: email signature</title></head><body>\n${table(SITE)}\n</body></html>\n`);
  await preview("signature", doc(`body{background:#fff;padding:36px 34px}`, table(`file://${PUBLIC}`)), 153.6, 45.7, 860);
}

export async function paper(only?: string) {
  for (const d of [`${OUT}/small`, WORK]) mkdirSync(d, { recursive: true });
  const all: Record<string, () => Promise<unknown>> = { poster: async () => { await poster("a4"); await poster("letter"); }, leaflet, card, letter, signature };
  for (const [k, f] of Object.entries(all)) if (!only || only === k) await f();
}
