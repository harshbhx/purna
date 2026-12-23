// The one place that hands triangles to Lens Studio, and the one table of what stands for each thing: "kind -> shape, size".
// A model made in Blender (Data/Models.ts, written by tools/scripts/models.py) is used where there is one; where there isn't, or
// it can't be read, the shape made in code (Shapes.ts) stands in, so the Lens always opens.

import { MODELS } from "./Data/Models";
import { Side, Theme } from "./Core/PurnaTypes";
import { readModel } from "./Models";
import { Shape, STRIDE, halves, thing } from "./Shapes";

const LAYOUT = [
  { name: "position", components: 3 },
  { name: "normal", components: 3, normalized: true },
  { name: "color", components: 4 },
];

export function toMesh(s: Shape): RenderMesh {
  const b = new MeshBuilder(LAYOUT);
  b.topology = MeshTopology.Triangles;
  b.indexType = MeshIndexType.UInt16;
  // In parts: a very long list can be more than one call may take.
  for (let i = 0; i < s.data.length; i += STRIDE * 400) b.appendVerticesInterleaved(s.data.slice(i, i + STRIDE * 400));
  b.appendIndices(s.index);
  const mesh = b.getMesh();
  b.updateMesh();
  return mesh;
}

const MADE: { [key: string]: RenderMesh } = {};
/** The mesh for a key, built the first time it's asked for and shared after that. */
export function mesh(key: string, make: () => Shape): RenderMesh {
  if (!MADE[key]) MADE[key] = toMesh(make());
  return MADE[key];
}

/** How a thing looks: whole, whole and found, or with a piece missing on its left or right. */
export type Look = "whole" | "found" | "brokenL" | "brokenR";
export function lookOf(gap: Side | null): Look {
  return gap === null ? "whole" : gap === "L" ? "brokenL" : "brokenR";
}

const SHAPES: { [key: string]: Shape } = {};
/** One thing's shape, 1 cm across and standing on 0: the Blender model, or the one made in code. */
export function thingShape(theme: Theme, look: Look): Shape {
  const key = theme + " " + look;
  if (SHAPES[key]) return SHAPES[key];
  let s: Shape | null = null;
  const packed = MODELS[theme];
  if (packed && packed[look]) {
    try {
      s = readModel(packed[look] as string);
    } catch (e) {
      print("[Purna] the model for " + key + " couldn't be read, so the plain shape stands in: " + e);
    }
  }
  if (!s) s = thing(theme, look === "brokenL" ? "L" : look === "brokenR" ? "R" : null, look === "found");
  SHAPES[key] = s;
  return s;
}
export function thingMesh(theme: Theme, look: Look): RenderMesh {
  return mesh("thing " + theme + " " + look, () => thingShape(theme, look));
}
/** One half of a thing, for Feel neglect at its strongest. */
export function halfMesh(theme: Theme, look: Look, side: Side): RenderMesh {
  return mesh("half " + theme + " " + look + " " + side, () => halves(thingShape(theme, look))[side]);
}

// ---- Paint ----

const PAINT: { [key: string]: Material } = {};
/** A shared material: everything that looks the same uses the same one, so the glasses draw it together. */
export function paintOf(base: Material, c: number[], alpha: number, solid: boolean): Material {
  const key = c.join(",") + "|" + alpha + "|" + solid;
  let m = PAINT[key];
  if (!m) {
    m = ownPaint(base, c, alpha, solid);
    PAINT[key] = m;
  }
  return m;
}
/** A material of its own, for something that fades. */
export function ownPaint(base: Material, c: number[], alpha: number, solid: boolean): Material {
  const m = base.clone();
  m.mainPass.blendMode = BlendMode.Normal;
  m.mainPass.depthWrite = solid;
  m.mainPass.baseColor = new vec4(c[0], c[1], c[2], alpha);
  return m;
}

// ---- Moving and fading ----
// Everything that moves or fades does it through these four. They use the same few objects every time (Lens Studio copies what it's
// given), so a frame makes nothing new that has to be cleared away later, and the glasses never pause to do it.

const COLOUR = new vec4(1, 1, 1, 1), AT = new vec3(0, 0, 0), SIZE = new vec3(1, 1, 1), TURN = quat.quatIdentity();
export function tint(m: Material, c: number[], alpha: number) {
  COLOUR.x = c[0]; COLOUR.y = c[1]; COLOUR.z = c[2]; COLOUR.w = alpha;
  m.mainPass.baseColor = COLOUR;
}
export function moveTo(o: SceneObject, x: number, y: number, z: number) {
  AT.x = x; AT.y = y; AT.z = z;
  o.getTransform().setLocalPosition(AT);
}
export function sizeTo(o: SceneObject, x: number, y = x, z = x) {
  SIZE.x = x; SIZE.y = y; SIZE.z = z;
  o.getTransform().setLocalScale(SIZE);
}
/** Turned `by` radians from straight, round the line that points right, up, or toward the person. */
export function turnTo(o: SceneObject, by: number, round: "right" | "up" | "near") {
  const s = Math.sin(by / 2);
  TURN.w = Math.cos(by / 2); TURN.x = round === "right" ? s : 0; TURN.y = round === "up" ? s : 0; TURN.z = round === "near" ? s : 0;
  o.getTransform().setLocalRotation(TURN);
}

/** A drawn object: a mesh with a material, on its own scene object. */
export function draw(parent: SceneObject, name: string, m: RenderMesh, material: Material, order = 0): { obj: SceneObject; visual: RenderMeshVisual } {
  const obj = global.scene.createSceneObject(name);
  obj.setParent(parent);
  const visual = obj.createComponent("Component.RenderMeshVisual");
  visual.mesh = m;
  visual.mainMaterial = material;
  if (order !== 0) visual.setRenderOrder(order);
  return { obj, visual };
}
