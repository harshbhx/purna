// The headsets and glasses you can look through on /look: what each one shows of a round, and what people press with there.
// The numbers are the ones the tests pretend with (e2e/headsets/devices.ts, with the page each comes from), and
// web-test/look-through.test.ts holds the two together. Phones aren't here: anybody can try that for real.
export interface Reach { left: number; right: number; up: number; down: number }
export interface LookDevice {
  id: string; name: string; /** For under its picture. */ short: string;
  /** What's round the table: their own room through cameras or through clear lenses, or a room of Purna's. */
  room: "cameras" | "clear" | "evening";
  /** What each eye's picture covers, in degrees out from straight ahead; and what people really see of it, where that's less. */
  view: Reach; seen?: Reach;
  input: "hands" | "controllers" | "eyes"; also?: "hands" | "controllers";
  browser: string;
  /** It doesn't tell a website where the table is, so the outline is laid on it by eye. */
  byEye?: boolean;
  /** Its cameras see without colour. */
  grey?: boolean;
  oneHanded?: boolean;
  /** What only a real one can tell. */
  notes: string[];
}

const even = (wide: number, high: number): Reach => ({ left: wide / 2, right: wide / 2, up: high / 2, down: high / 2 });
/** A view given only from corner to corner, for a picture `wide` by `high`. */
const across = (corner: number, wide: number, high: number): Reach => {
  const t = Math.tan((corner * Math.PI) / 360) / Math.hypot(wide, high), half = (v: number) => (Math.atan(t * v) * 180) / Math.PI;
  return { left: half(wide), right: half(wide), up: half(high), down: half(high) };
};

const QUEST = { room: "cameras", input: "hands", also: "controllers", browser: "Meta Quest Browser" } as const, ANDROID_XR = "Chrome on Android XR", LENS = "the Browser Lens";
export const LOOK_DEVICES: LookDevice[] = [
  { ...QUEST, id: "quest-3", name: "Meta Quest 3", short: "Quest 3", view: even(110, 96), notes: ["Whether it finds the table by itself, and how soon.", "Whether a pinch is seen while the hand rests in a lap."] },
  { ...QUEST, id: "quest-3s", name: "Meta Quest 3S", short: "Quest 3S", view: even(96, 90), notes: ["Whether it finds the table by itself, and how soon.", "Whether small words are sharp away from the middle of the view."] },
  { ...QUEST, id: "quest-2", name: "Meta Quest 2", short: "Quest 2", view: even(96, 96), grey: true, notes: ["Whether the lamps can be told apart on a table seen in grey.", "Whether it keeps up through a whole sitting."] },
  { ...QUEST, id: "quest-pro", name: "Meta Quest Pro", short: "Quest Pro", view: even(106, 96), notes: ["Whether it finds the table once the room has been set up by hand."] },
  { ...QUEST, id: "meta-vr-glasses", name: "Meta VR Glasses", short: "Meta VR Glasses", view: { left: 37, right: 37, up: 25, down: 43 }, seen: { left: 29, right: 29, up: 22, down: 32 }, notes: ["Whether people turn far enough, in a narrower view, to find the lamps at both ends of the table.", "How its own browser behaves: it isn’t out yet."] },
  { id: "galaxy-xr", name: "Samsung Galaxy XR", short: "Galaxy XR", room: "cameras", input: "hands", also: "controllers", browser: ANDROID_XR, view: even(109, 100), notes: ["How it asks for the room and the hands, and whether that can be followed.", "How soon it finds the table."] },
  { id: "pico-4-ultra", name: "PICO 4 Ultra", short: "PICO 4 Ultra", room: "cameras", input: "controllers", also: "hands", browser: "PICO Browser", byEye: true, view: across(105, 1, 1), notes: ["Whether the lamps stand right on the table: it doesn’t tell websites where the table is, so the outline is set by eye."] },
  { id: "spectacles", name: "Snap Spectacles (2024)", short: "Spectacles", room: "clear", input: "hands", browser: LENS, view: across(46, 53, 77), notes: ["How bright the lamps look by day.", "What the button on the palm does to a round.", "Whether the outline lies on the table: finding surfaces is only imitated there."] },
  { id: "specs", name: "Snap SPECS", short: "SPECS", room: "clear", input: "hands", browser: LENS, view: across(51, 53, 77), notes: ["Whether its browser does what the 2024 glasses’ does.", "Whether a look down at a closed hand in the lap brings up the glasses’ own menu.", "How bright the lamps look by day."] },
  { id: "xreal-aura", name: "XREAL Aura", short: "XREAL Aura", room: "clear", input: "hands", browser: ANDROID_XR, view: across(70, 16, 10), notes: ["How bright the lamps look by day, and how much dimming the lenses helps.", "Whether its browser says that the lenses are clear."] },
  { id: "magic-leap-2", name: "Magic Leap 2", short: "Magic Leap 2", room: "clear", input: "controllers", also: "hands", oneHanded: true, browser: "Magic Leap’s own browser", view: even(44.6, 53.6), notes: ["How bright the lamps look on a light table, and how much dimming the lenses helps."] },
  { id: "hololens-2", name: "Microsoft HoloLens 2", short: "HoloLens 2", room: "clear", input: "hands", browser: "Microsoft Edge", view: across(52, 3, 2), notes: ["Whether the browser on it still opens a headset page. Microsoft no longer mends that part.", "How bright the lamps look by day."] },
  { id: "vision-pro", name: "Apple Vision Pro", short: "Vision Pro", room: "evening", input: "eyes", browser: "Safari", view: even(100, 73), notes: ["Whether a look and a pinch pick the lamp that’s meant, with lamps this close together.", "How wide its view is. Apple gives no figure."] },
  { id: "pc-headset", name: "A PC headset (SteamVR, Quest Link)", short: "PC headsets", room: "evening", input: "controllers", also: "hands", browser: "Chrome or Edge on Windows", view: even(96, 96), notes: ["Whether the computer keeps up, and what each headset’s view is like. There are many."] },
  { id: "vive-focus-vision", name: "HTC Vive Focus Vision", short: "Focus Vision", room: "evening", input: "controllers", also: "hands", browser: "VIVE Browser", view: across(120, 1, 1), notes: ["Whether its browser can show your own room by now. In 2023 it couldn’t.", "Whether hands work in it as well as the controllers."] },
  { id: "steam-frame", name: "Steam Frame", short: "Steam Frame", room: "evening", input: "controllers", browser: "Chromium 157 or later", view: even(110, 110), notes: ["Whether it can show a website in your own room. Nobody says yet.", "Whether the round keeps up in its browser."] },
];
export const lookDevice = (id: string | null | undefined): LookDevice => LOOK_DEVICES.find((d) => d.id === id) ?? LOOK_DEVICES[0];
/** What people see of it: how far to each side. */
export const seenOf = (d: LookDevice): Reach => d.seen ?? d.view;
