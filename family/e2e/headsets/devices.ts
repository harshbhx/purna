// Every headset, pair of glasses and phone /xr should open on, as the tests pretend to be them (pretend.ts). What's here is what
// its maker or its browser's maker has written down, with the page it comes from; where nobody has, it says "not published" and
// takes the strictest reading. None of this has been measured by us, and none of these has been held by us.

/** How somebody presses. `eyes`: what they look at when their fingers close. `head`: the head points, and any press counts. */
export type Input = "hands" | "controllers" | "eyes" | "head" | "taps";

export interface Device {
  id: string;
  name: string;
  /** The browser it opens in, and how that browser names itself. */
  browser: string;
  ua: string;
  /** How it shows somebody's own room: through cameras, through clear lenses (which can only add light), or not at all. */
  ownRoom: "cameras" | "clear" | null;
  /** Whether it can show a virtual room. */
  virtual: boolean;
  /** WebXR features its browser gives when they're asked for. */
  features: string[];
  /** Pictures go to it as WebXR layers: only Purna's way with Meta's browser and Pico's (lib/xr-support.ts, takesLayers). */
  layers?: boolean;
  /** What people press with first, and the other way that has to work too. */
  input: Input;
  also?: Input;
  /** Only one controller. */
  oneHanded?: boolean;
  /** What each eye's picture covers, in degrees out from straight ahead. */
  view: View;
  /** Points in each eye's picture. */
  pixels: [wide: number, high: number];
  /** What people really see of it, where the maker says that's less. */
  seen?: View;
  /** Pictures a second: what it runs at, and what it can be asked for. */
  hz: number;
  rates: number[];
  /** Its browser says nothing about its lenses, its features or its pictures a second. */
  bare?: boolean;
  /** Its controllers know where the fingers lie on them, and its browser gives them the joints of a hand. */
  fingers?: boolean;
  /** What kind of thing its browser says it runs on, where it does. */
  forms?: string[];
  /** A phone held in the hand shows one picture; everything else two. */
  oneView?: boolean;
  /** It knows which way the head turns, but not where it goes. */
  turnsOnly?: boolean;
  /** Seconds until it knows of any surface, and until it knows where the head is. */
  findsAfter?: number;
  blind?: number;
  /** Something of its own that covers the view as a session opens (seconds). */
  notice?: number;
  /** What Purna should open there. */
  opens: "immersive-ar" | "immersive-vr";
  /** The person has to pick the virtual room in Settings first. */
  picksRoom?: boolean;
  /** How wide and high the browser's window is, in CSS pixels. */
  window: [wide: number, high: number];
  /** What isn't known, or was read strictly. */
  unsure?: string[];
  /** What only a real one can tell, in plain sentences for the Devices page. */
  notes: string[];
  sources: string[];
}

export interface View { left: number; right: number; up: number; down: number }

const PLAYCANVAS = "https://developer.playcanvas.com/user-manual/xr/platforms/", META_VIEW = "https://developers.meta.com/vr/resources/compare-devices/", META_BROWSER = "https://developers.meta.com/vr/documentation/web/browser-specs/";
/** Half of what a maker gives for the whole view, to each side. */
const even = (wide: number, high: number) => ({ left: wide / 2, right: wide / 2, up: high / 2, down: high / 2 });
/** A view given only from corner to corner, for a picture `wide` by `high`. */
const across = (corner: number, wide: number, high: number) => {
  const t = Math.tan((corner * Math.PI) / 360) / Math.hypot(wide, high), half = (v: number) => (Math.atan(t * v) * 180) / Math.PI;
  return { left: half(wide), right: half(wide), up: half(high), down: half(high) };
};
/** A picture with so many points to a degree, straight ahead. Makers give 20 to 37 for their lenses and a browser draws fewer;
 *  all Purna asks is whether it's under 13 (lib/xr-view.ts), so wide views get 14 here and narrow ones 20, which this can draw. */
const drawn = (v: View, sharp = v.left + v.right > 60 ? 14 : 20): [number, number] => { const t = (a: number) => Math.tan((a * Math.PI) / 180), k = (sharp * 180) / Math.PI; return [Math.round((t(v.left) + t(v.right)) * k), Math.round((t(v.up) + t(v.down)) * k)]; };
const look = (view: View) => ({ view, pixels: drawn(view) });
const FRAMES = "https://developers.meta.com/vr/documentation/web/webxr-frames/";
/** Meta's own example, with the number its browser has had since 14 December 2026: it's numbered like Chromium now. */
const quest = (token: string) => `Mozilla/5.0 (X11; Linux x86_64; ${token}) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/158.0 Chrome/158.0.0.0 VR Safari/537.36`;
/** What a computer's Chrome calls itself. Android XR's does the same (seen on an Aura by ZeroXR), and only its "XR" gives it away. */
const DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
/** Quest's window as it opens (Meta's browser page): 1280 by 670. */
const PANEL: [number, number] = [1280, 670];
const HEADSET = ["hand-tracking", "anchors", "plane-detection"];

const QUEST = {
  browser: "Meta Quest Browser", ownRoom: "cameras", virtual: true, features: [...HEADSET, "hit-test"], layers: true, input: "hands", also: "controllers", hz: 72, rates: [72, 80, 90, 120], opens: "immersive-ar", window: PANEL,
} as const;

/** The ones people are likeliest to own come first: the Devices page shows them in this order. */
export const DEVICES: Device[] = [
  { ...QUEST, id: "quest-3", name: "Meta Quest 3", ua: quest("Quest 3"), ...look(even(110, 96)), notes: ["Whether it finds the table by itself, and how soon.", "Whether a pinch is seen while the hand rests in a lap."], sources: [META_VIEW, META_BROWSER, FRAMES, PLAYCANVAS], features: [...QUEST.features], rates: [...QUEST.rates] },
  { ...QUEST, id: "quest-3s", name: "Meta Quest 3S", ua: quest("Quest 3"), ...look(even(96, 90)), notes: ["Whether it finds the table by itself, and how soon.", "Whether small words are sharp away from the middle of the view."], sources: [META_VIEW, META_BROWSER, PLAYCANVAS], features: [...QUEST.features], rates: [...QUEST.rates] },
  {
    ...QUEST, id: "quest-2", name: "Meta Quest 2", ua: quest("Quest 2"), hz: 90, ...look(even(96, 96)), features: [...QUEST.features], rates: [...QUEST.rates],
    notes: ["Whether the lamps can be told apart on a table seen in grey.", "Whether it keeps up through a whole sitting."], sources: ["https://roadtovr.com/quest-pro-vs-quest-2-specs-comparison/", META_BROWSER, FRAMES, PLAYCANVAS],
  },
  {
    // The picture is the camera's, cut to the screen's shape: a Pixel 8's sees 82 degrees from corner to corner of a 4 by 3 picture.
    id: "android-phone", name: "An Android phone", browser: "Chrome", ua: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
    ownRoom: "cameras", virtual: true, features: ["hit-test", "dom-overlay", "anchors", "plane-detection", "depth-sensing", "light-estimation", "camera-access"], input: "taps", oneView: true, view: phoneView(82, 412, 915), pixels: [824, 1830], hz: 30, rates: [30],
    findsAfter: 3, blind: 1.2, opens: "immersive-ar", window: [412, 915], unsure: ["the view: every phone's camera has its own", "how long it takes to find its bearings and a table: taken as one second and three"],
    notes: ["Whether an arm tires of holding it up.", "How soon each phone finds the table."], sources: [PLAYCANVAS, "https://www.w3.org/TR/webxr-dom-overlays-1", "https://www.androidauthority.com/google-pixel-8-series-3267400/"],
  },
  {
    // The same phone on its side in a holder with two lenses: half the screen for each eye, and the head turns the view but doesn't move it.
    id: "cardboard", name: "An Android phone in a cardboard viewer", browser: "Chrome", ua: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
    ownRoom: "cameras", virtual: true, features: ["hit-test", "dom-overlay"], input: "head", view: even(80, 80), pixels: [1200, 1080], hz: 60, rates: [60], turnsOnly: true, opens: "immersive-vr", picksRoom: true, window: [412, 915],
    unsure: ["how the viewer and the phone go together: every pair is its own"],
    notes: ["Whether the viewer's button works with the phone in it.", "Whether anyone feels sick when the view turns with the head but doesn't move with it."], sources: [PLAYCANVAS, "https://support.google.com/cardboard/manufacturers/answer/6323398?hl=en-GB", "https://immersive-web.github.io/webxr/input-explainer.html", "https://forum.babylonjs.com/t/detecting-headset-button-press-with-webxr-on-android-cardboard/8892"],
  },
  {
    // Hands are listed first and only give their shape; the pinch comes as a source of its own, after them, and goes with it.
    id: "vision-pro", name: "Apple Vision Pro", browser: "Safari", ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15",
    ownRoom: null, virtual: true, features: ["hand-tracking"], input: "eyes", ...look(even(100, 73)), hz: 90, rates: [90, 96, 100, 120], opens: "immersive-vr", window: [1280, 720],
    unsure: ["its view: not published; 100 degrees across is iFixit's rough measure, and the height is our reading of it"],
    notes: ["Whether a look and a pinch pick the lamp that's meant, with lamps this close together.", "How wide its view is. Apple gives no figure."], sources: ["https://webkit.org/blog/15162/introducing-natural-input-for-webxr-in-apple-vision-pro/", "https://developer.apple.com/forums/thread/826845", "https://support.apple.com/en-gb/125436", "https://www.ifixit.com/News/90409/vision-pro-teardown-part-2-whats-the-display-resolution", PLAYCANVAS],
  },
  {
    id: "galaxy-xr", name: "Samsung Galaxy XR", browser: "Chrome on Android XR", ua: DESKTOP, forms: ["XR"],
    ownRoom: "cameras", virtual: true, features: ["hand-tracking", "hit-test", "anchors", "depth-sensing", "light-estimation"], input: "hands", also: "controllers", ...look(even(109, 100)), hz: 72, rates: [60, 72, 90],
    opens: "immersive-ar", window: [1280, 800], unsure: ["how its browser names itself: taken as the Aura's does", "how big its browser's window is"],
    notes: ["How it asks for the room and the hands, and whether that can be followed.", "How soon it finds the table."], sources: ["https://developer.android.com/develop/xr/web", "https://news.samsung.com/za/introducing-galaxy-xr-opening-new-worlds", "https://github.com/facebook/immersive-web-sdk/issues/54", PLAYCANVAS],
  },
  {
    // Android's own pages give WebXR to "wired XR glasses" as they do to headsets, and say that their lenses only add light. 70
    // degrees from corner to corner: 1920 by 1200 at 32 points a degree comes to the same. Out since November 2026; ZeroXR opened a
    // page of theirs on one, in Japan, and wrote down what its browser calls itself and how many pictures a second it drew.
    id: "xreal-aura", name: "XREAL Aura", browser: "Chrome on Android XR", ua: DESKTOP, forms: ["XR"],
    ownRoom: "clear", virtual: true, features: ["hand-tracking", "hit-test", "anchors", "depth-sensing", "light-estimation"], input: "hands", ...look(across(70, 16, 10)), hz: 72, rates: [60, 72, 90, 120], opens: "immersive-ar", window: [1280, 800],
    unsure: ["whether its browser says that the lenses are clear", "how many pictures a second its browser draws: 64 to 72 were seen", "how big its browser's window is"],
    notes: ["How bright the lamps look by day, and how much dimming the lenses helps.", "Whether its browser says that the lenses are clear."],
    sources: ["https://www.roadtovr.com/google-ar-glasses-xreal-aura-release-date-price/", "https://developer.android.com/develop/xr/devices?hl=en", "https://developer.android.com/develop/xr/web", "https://0xr.space/m/how/does-xreal-aura-support-webxr"],
  },
  {
    // One figure, 105 degrees, with nothing about which way it was measured: taken as corner to corner. Hit testing is written down only for a later system than it runs.
    id: "pico-4-ultra", name: "PICO 4 Ultra", browser: "PICO Browser", ua: "Mozilla/5.0 (X11; Linux x86_64; PICO 4 Ultra OS5.20.0 like Quest) AppleWebKit/537.36 (KHTML, like Gecko) PicoBrowser/5.0.0 Chrome/125.0.6422.53 VR Safari/537.36 OculusBrowser/7.0",
    ownRoom: "cameras", virtual: true, features: ["hand-tracking"], input: "controllers", also: "hands", ...look(across(105, 1, 1)), hz: 90, rates: [72, 90], opens: "immersive-ar", window: PANEL,
    unsure: ["which way its 105 degrees were measured", "how big its browser's window is"],
    notes: ["Whether the lamps stand right on the table: it doesn't tell websites where the table is, so the outline is set by eye."], sources: ["https://www.picoxr.com/sg/products/pico4-ultra/specs", "https://whatmyuseragent.com/browser/browser-pico-browser", PLAYCANVAS],
  },
  {
    ...QUEST, id: "quest-pro", name: "Meta Quest Pro", ua: quest("Quest Pro"), hz: 72, ...look(even(106, 96)), features: [...QUEST.features], rates: [72, 90],
    notes: ["Whether it finds the table once the room has been set up by hand."], sources: ["https://roadtovr.com/quest-pro-vs-quest-2-specs-comparison/", META_BROWSER, PLAYCANVAS],
  },
  {
    id: "pc-headset", name: "A PC headset (SteamVR, Quest Link)", browser: "Chrome or Edge on Windows", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
    ownRoom: null, virtual: true, features: ["hand-tracking"], input: "controllers", also: "hands", ...look(even(96, 96)), hz: 90, rates: [90], opens: "immersive-vr", window: [1440, 900],
    unsure: ["the view: there are many, so taken as a Quest 2's on Link"], notes: ["Whether the computer keeps up, and what each headset's view is like. There are many."], sources: [PLAYCANVAS, "https://turbl.dev/blog/webxr-browser-support"],
  },
  {
    // Its browser is Wolvic, lightly changed, which is Firefox underneath. People on HTC's own forum found no way into their own room with it.
    id: "vive-focus-vision", name: "HTC Vive Focus Vision", browser: "VIVE Browser", ua: "Mozilla/5.0 (Android 10; Mobile VR; rv:105.0) Gecko/105.0 Firefox/105.0 Wolvic/1.3",
    ownRoom: null, virtual: true, features: ["hand-tracking"], input: "controllers", also: "hands", ...look(across(120, 1, 1)), hz: 90, rates: [90], bare: true, opens: "immersive-vr", window: [1280, 800],
    unsure: ["which way its 120 degrees were measured", "whether its browser can show somebody's own room by now", "what it says about itself: taken as nothing", "how big its browser's window is"],
    notes: ["Whether its browser can show your own room by now. In 2023 it couldn't.", "Whether hands work in it as well as the controllers."],
    sources: ["https://business.vive.com/us/product/vive-focus-vision/", "https://vale.rocks/posts/extended-reality-browsers", "https://forum.htc.com/topic/15347-vive-browser-not-reconizing-immersive-ar-as-a-valid-webxr-session/", "https://bkardell.com/blog/AFewGoodLies.html"],
  },
  {
    // It gives a page the joints of a hand, and they come from the controllers: it doesn't follow bare hands. That and the rest was
    // written down by somebody who built Chromium for it himself; his build shows the room too, and nobody says whether the usual one does.
    id: "steam-frame", name: "Steam Frame", browser: "Chromium 157 or later", ua: DESKTOP, forms: ["Desktop"],
    ownRoom: null, virtual: true, features: ["hand-tracking"], fingers: true, input: "controllers", ...look(even(110, 110)), hz: 72, rates: [72, 80, 90, 120, 144], opens: "immersive-vr", window: [1280, 800],
    unsure: ["whether it can show somebody's own room in the usual Chromium: nobody says, so taken as no"],
    notes: ["Whether it can show a website in your own room. Nobody says yet.", "Whether the round keeps up in its browser."], sources: ["https://vr.org/articles/steamos-0-5-steam-frame-all-users-47-changes-webxr-chromium-157-2026", "https://vr.org/steam-frame-specs", "https://steamcommunity.com/app/4165890/discussions/1/590690402783379841/", "https://github.com/yellkell/frameplayer/blob/main/docs/webxr/README.md"],
  },
  {
    id: "specs", name: "Snap SPECS", browser: "the Browser Lens", ua: "Mozilla/5.0 (Linux; Android 14; SPECS) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
    ownRoom: "clear", virtual: false, features: ["hand-tracking", "hit-test"], input: "hands", ...look(across(51, 53, 77)), hz: 60, rates: [60], notice: 3, opens: "immersive-ar", window: [600, 800],
    unsure: ["the shape of its view, taken as the 2024 glasses'", "how its browser names itself", "how many pictures a second its browser draws", "whether its browser does what the 2024 glasses' does: Snap's page on that is about those only"],
    notes: ["Whether its browser does what the 2024 glasses' does.", "Whether a look down at a closed hand in the lap brings up the glasses' own menu.", "How bright the lamps look by day."], sources: ["https://newsroom.snap.com/introducing-specs-augmented-reality-glasses", "https://developers.snap.com/spectacles/about-spectacles-features/webxr", "https://www.engadget.com/2334218/snap-specs-review/", "https://vr.org/articles/snap-specs-first-reviews-about-an-hour-of-ar-power-budget-2026"],
  },
  {
    // 53 by 77 cm at 1.1 m, and 46 degrees from corner to corner.
    id: "spectacles", name: "Snap Spectacles (2024)", browser: "the Browser Lens", ua: "Mozilla/5.0 (Linux; Android 12; Spectacles) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    ownRoom: "clear", virtual: false, features: ["hand-tracking", "hit-test"], input: "hands", ...look(across(46, 53, 77)), hz: 60, rates: [60], notice: 3, opens: "immersive-ar", window: [600, 800],
    unsure: ["how its browser names itself", "how many pictures a second its browser draws", "what a hit test gives while it's only emulated"],
    notes: ["How bright the lamps look by day.", "What the button on the palm does to a round.", "Whether the outline lies on the table: finding surfaces is only imitated there."], sources: ["https://developers.snap.com/spectacles/about-spectacles-features/webxr", "https://developers.snap.com/spectacles/best-practices/design-for-spectacles/introduction-to-spatial-design", "https://newsroom.snap.com/sps-2024-spectacles-snapos"],
  },
  {
    id: "magic-leap-2", name: "Magic Leap 2", browser: "Magic Leap's own browser", ua: "Mozilla/5.0 (Linux; Android 10; Magic Leap 2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    ownRoom: "clear", virtual: true, features: ["hand-tracking", "hit-test", "plane-detection"], input: "controllers", also: "hands", oneHanded: true, ...look(even(44.6, 53.6)), hz: 60, rates: [60, 120],
    opens: "immersive-ar", window: [1065, 616], unsure: ["how its browser names itself"],
    notes: ["How bright the lamps look on a light table, and how much dimming the lenses helps."], sources: ["https://developer-docs.magicleap.cloud/docs/guides/features/webxr-viewer/", "https://vale.rocks/posts/extended-reality-browsers", "https://www.magicleap.care/hc/en-us/article_attachments/33734272340493", PLAYCANVAS],
  },
  {
    // 52 degrees from corner to corner is Microsoft's own figure, on a picture three wide by two high. Microsoft has stopped mending its WebXR, and newer versions of Edge there may not open at all.
    id: "hololens-2", name: "Microsoft HoloLens 2", browser: "Microsoft Edge", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.2277.128",
    ownRoom: "clear", virtual: false, features: ["hand-tracking", "hit-test", "anchors"], input: "hands", ...look(across(52, 3, 2)), hz: 60, rates: [60], opens: "immersive-ar", window: [1280, 800],
    unsure: ["whether Edge there can open a virtual room: not written down, so taken as no", "how big its browser's window is"],
    notes: ["Whether the browser on it still opens a headset page. Microsoft no longer mends that part.", "How bright the lamps look by day."], sources: ["https://learn.microsoft.com/windows/mixed-reality/develop/javascript/webxr-overview", "https://learn.microsoft.com/hololens/hololens2-hardware", "https://uploadvr.com/hololens-2-field-of-view/", "https://learn.microsoft.com/en-us/answers/a/1510240"],
  },
  {
    // Meta gives 70 by 66 degrees; what its browser draws is 74 by 68 and reaches further down than up (IWER's profile, read from
    // the glasses). On nine faces out of ten 58 by 54 of it can be seen, and Meta asks for that to be tested: how it sits in the rest isn't said, so evenly.
    ...QUEST, id: "meta-vr-glasses", name: "Meta VR Glasses", ua: quest("Meta VR Glasses"), ...look({ left: 37, right: 37, up: 25, down: 43 }), seen: { left: 29, right: 29, up: 22, down: 32 }, features: [...QUEST.features], hz: 90, rates: [72, 90, 96, 100, 120],
    unsure: ["how its browser names itself"], notes: ["Whether people turn far enough, in a narrower view, to find the lamps at both ends of the table.", "How its own browser behaves: it isn't out yet."], sources: ["https://developers.meta.com/vr/essentials/field-of-view", META_VIEW, PLAYCANVAS],
  },
];

/** What a phone's screen shows of its camera's picture: as tall as the picture is long, and cut at the sides. */
function phoneView(corner: number, wide: number, high: number) {
  const long = Math.tan((corner * Math.PI) / 360) * 0.8, up = (Math.atan(long) * 180) / Math.PI, side = (Math.atan((long * wide) / high) * 180) / Math.PI;
  return { left: side, right: side, up, down: up };
}
export const deviceOf = (id: string): Device => { const d = DEVICES.find((x) => x.id === id); if (!d) throw new Error(`no device called ${id}`); return d; };
