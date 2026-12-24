// The room people sit in while they look through a headset on /look: a photo all round them and a wooden table in front, seen
// from their eyes. It's drawn again only when the head has moved.
import { Color, DirectionalLight, ExtrudeGeometry, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, RepeatWrapping, Scene, Shape, SphereGeometry, SRGBColorSpace, Texture, WebGLRenderer, BackSide } from "three";
import { EYES, TABLE, TOP, UP } from "@/lib/look-around";

const DIR = "/media/look/", RAD = Math.PI / 180;
/** The part of the photo that's kept: how far it reaches to both sides together, and from which angle under the zenith down. */
const PHOTO = { wide: 200 * RAD, from: 45 * RAD, deep: 115 * RAD };

async function picture(name: string): Promise<Texture> {
  const type = await avif() ? "avif" : "webp", r = await fetch(`${DIR}${name}.${type}`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const t = new Texture(await createImageBitmap(await r.blob(), { imageOrientation: "flipY" }) as unknown as HTMLImageElement);
  t.flipY = false;
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
/** Whether this browser reads the smaller kind of picture. */
let reads: Promise<boolean> | null = null;
const avif = () => (reads ??= new Promise<boolean>((ok) => { const i = new Image(); i.onload = () => ok(i.width > 0); i.onerror = () => ok(false); i.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKG1kYXQSAAoIGAA2iAhoNCAyEh/3h4UV3///4sAAAJA1jjx9ZA=="; }));

export interface LivingRoom { size: (w: number, h: number, ratio: number) => void; draw: (yaw: number, pitch: number) => void; close: () => void }

/** Puts the room on a canvas. `sharp`: the larger photo, for a wide screen. */
export async function livingRoom(canvas: HTMLCanvasElement, sharp: boolean): Promise<LivingRoom> {
  const [photo, wood] = await Promise.all([picture(sharp ? "room" : "room-s"), picture("table")]);
  const r = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" }), scene = new Scene(), camera = new PerspectiveCamera(2 * Math.atan(UP) / RAD, 1, 0.05, 30);
  camera.rotation.order = "YXZ";
  camera.position.set(0, EYES, 0);
  scene.background = new Color("#241a14");
  wood.wrapS = wood.wrapT = RepeatWrapping;
  wood.anisotropy = 8;
  photo.generateMipmaps = wood.generateMipmaps = true;
  // A piece of a ball round the eyes, its middle straight ahead.
  const sky = new Mesh(new SphereGeometry(12, 80, 48, 0, PHOTO.wide, PHOTO.from, PHOTO.deep), new MeshBasicMaterial({ map: photo, side: BackSide }));
  sky.scale.x = -1;
  sky.position.y = EYES;
  sky.rotation.y = PHOTO.wide / 2 + Math.PI / 2;
  // The table: 1.7 m wide, with round corners and an edge that catches the light.
  const { wide: W, far: FAR, near: NEAR } = TOP, R = 0.04, s = new Shape();
  s.moveTo(-W + R, FAR); s.lineTo(W - R, FAR); s.absarc(W - R, FAR + R, R, -Math.PI / 2, 0); s.lineTo(W, NEAR - R); s.absarc(W - R, NEAR - R, R, 0, Math.PI / 2); s.lineTo(-W + R, NEAR); s.absarc(-W + R, NEAR - R, R, Math.PI / 2, Math.PI); s.lineTo(-W, FAR + R); s.absarc(-W + R, FAR + R, R, Math.PI, Math.PI * 1.5);
  const g = new ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }).rotateX(Math.PI / 2), uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 0.56 + 0.5, pos.getZ(i) * 0.56 + pos.getY(i));
  const table = new Mesh(g, new MeshStandardMaterial({ map: wood, roughness: 0.55 }));
  table.position.y = TABLE;
  const sun = new DirectionalLight("#fff1dc", 1.7);
  sun.position.set(-1.6, 2.4, -1.2);
  scene.add(sky, table, new HemisphereLight("#fff6e8", "#8d7a66", 1.5), sun);
  let last = "";
  return {
    size(w, h, ratio) { r.setPixelRatio(ratio); r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); last = ""; },
    draw(yaw, pitch) {
      const now = `${yaw.toFixed(4)} ${pitch.toFixed(4)}`;
      if (now === last) return;
      last = now;
      camera.rotation.set(pitch, yaw, 0);
      r.render(scene, camera);
    },
    close() { photo.dispose(); wood.dispose(); g.dispose(); r.dispose(); r.forceContextLoss(); },
  };
}
