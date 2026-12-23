// The things on the table as real models, made in Blender by code: each whole, broken on the left and
// broken on the right, from one set of points and one set of pictures, so only the shape tells them apart. A thing without a
// model yet, or one that doesn't arrive, is drawn from the shapes made in code (table/shapes.ts): nobody waits for a file.
import { ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace, Texture, type BufferGeometry, type Mesh } from "three";
import { GLTFLoader, type GLTFParser, type GLTFLoaderPlugin } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export type Kind = Theme | "mat";
export interface Model {
  /** By the side a piece is missing from; "" is the whole one. */
  shapes: Record<"" | Side, BufferGeometry>;
  /** Colour (with soft shade in it), relief, and shade, roughness and metal in red, green and blue. */
  base: Texture; relief: Texture; rough: Texture;
  /** How wide the whole one is in its file (metres), so it can be drawn at any size. */
  wide: number;
}

/** The files that are in place, in public/models. `clear`: its broken ones can be told from the whole ones at a glance, at the
 *  size they have in a round; until then a round uses the shapes made in code, and the model is only for choosing. */
const FILES: Partial<Record<Kind, { file: string; clear: boolean }>> = {
  lamps: { file: "lamp", clear: true }, flowers: { file: "daisy", clear: true }, cups: { file: "cup", clear: true }, apples: { file: "apple", clear: true }, biscuits: { file: "biscuit", clear: true }, mat: { file: "mat", clear: true },
};
/** The evening room, for the virtual one: a picture all round (.avif, or .webp where that can't be read) and the cast it hangs on
 *  (.bin), all three made by design/blender/room. Until they arrive, or without them, the headset's own sketch stays (evening.ts). */
export const ROOM: string | null = "/models/room";
/** Reads a model's pictures straight from its file. three.js would hand them to the browser as blob: addresses, which this
 *  site's security policy doesn't let in. */
function pictures(parser: GLTFParser): GLTFLoaderPlugin & { name: string } {
  return {
    name: "EXT_texture_webp",
    loadTexture(i: number) {
      const { textures, images } = parser.json as { textures: { extensions?: { EXT_texture_webp?: { source: number } }; source?: number }[]; images: { bufferView: number; mimeType: string }[] };
      const image = images[textures[i].extensions?.EXT_texture_webp?.source ?? textures[i].source ?? 0];
      return parser.getDependency("bufferView", image.bufferView).then(async (bytes: ArrayBuffer) => {
        const whole = await createImageBitmap(new Blob([bytes], { type: image.mimeType }), { colorSpaceConversion: "none" });
        const t = new Texture(whole as unknown as HTMLImageElement);
        t.flipY = false;
        t.wrapS = t.wrapT = ClampToEdgeWrapping;
        t.minFilter = LinearMipmapLinearFilter;
        t.magFilter = LinearFilter;
        t.anisotropy = 4;
        t.needsUpdate = true;
        return t;
      });
    },
  } as GLTFLoaderPlugin & { name: string };
}

async function fetchModel(kind: Kind, file: string): Promise<Model> {
  const loader = new GLTFLoader().register(pictures), gltf = await loader.loadAsync(`/models/${file}.glb`), found: Record<string, BufferGeometry> = {};
  gltf.scene.traverse((o) => { if ((o as Mesh).isMesh) found[o.name] = (o as Mesh).geometry; });
  const whole = found[`${file}_whole`] ?? found[file], [base, relief, rough] = await Promise.all([0, 1, 2].map((i) => gltf.parser.getDependency("texture", i) as Promise<Texture>));
  if (!whole) throw new Error(`no ${kind} in ${file}.glb`);
  base.colorSpace = SRGBColorSpace;
  relief.colorSpace = rough.colorSpace = NoColorSpace;
  whole.computeBoundingBox();
  const { min, max } = whole.boundingBox!;
  return { shapes: { "": whole, L: found[`${file}_broken_left`] ?? whole, R: found[`${file}_broken_right`] ?? whole }, base, relief, rough, wide: Math.max(max.x - min.x, max.z - min.z) };
}

const asked = new Map<Kind, Promise<Model | null>>(), here = new Map<Kind, Model>();
/** Fetches every model there is, once. The page asks as soon as it knows there's a headset, long before Start is pressed. */
export function fetchModels(): Promise<unknown> {
  for (const [kind, { file }] of Object.entries(FILES) as [Kind, { file: string }][]) {
    if (!asked.has(kind)) asked.set(kind, fetchModel(kind, file).then((m) => { here.set(kind, m); return m; }, () => null));     // offline, or an old browser: the shapes made in code
  }
  return Promise.all(asked.values());
}
/** A model that has arrived. `among`: it stands among broken ones, so it has to be one that's clear enough. */
export const modelOf = (kind: Kind, among = false): Model | null => (among && !FILES[kind]?.clear ? null : here.get(kind) ?? null);
