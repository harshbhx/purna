// Purna's table objects in three.js, shared by the glasses view on /play and the headset view on /xr, so both draw the
// same diyas, cups and apples. Units are centimetres, as in Assets/Scripts/Core; the caller scales them.
import {
  CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2,
} from "three";
import type { Item, Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** A soft round shadow that sits each diya on the table. */
export function shadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  r.addColorStop(0, "rgba(40,20,8,0.55)");
  r.addColorStop(1, "rgba(40,20,8,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** A soft vertical glow for the beam: bright at the table, fading upward. */
export function beamTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createLinearGradient(0, 128, 0, 0);
  r.addColorStop(0, "rgba(255,190,90,0.95)");
  r.addColorStop(0.35, "rgba(255,170,70,0.45)");
  r.addColorStop(1, "rgba(255,160,60,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 8, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A pale, soft puff for steam over a filled cup. */
export function steamTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,250,240,0.75)");
  r.addColorStop(1, "rgba(255,250,240,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function glowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,190,80,0.95)");
  r.addColorStop(0.35, "rgba(255,160,60,0.45)");
  r.addColorStop(1, "rgba(255,140,40,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A clay bowl as a lathe; `gap` (radians) leaves a wedge open on the left or the right, like a chipped diya. */
export function bowl(radius: number, side: "L" | "R" | null): LatheGeometry {
  const s = radius / 3;
  const pts = [[0.01, 0], [1.6, 0.05], [2.5, 0.5], [2.95, 1.2], [3.05, 1.75], [2.85, 1.85], [2.55, 1.4], [1.8, 0.7], [0.01, 0.55]]
    .map(([x, y]) => new Vector2(x * s, y * s));
  if (!side) return new LatheGeometry(pts, 40);
  // As in the Lens (DiyaMesh.ts): about 140° of the rim gone, so whole and broken differ at a glance from the seat,
  // and the gap turned 20° toward the viewer (+z, φ = 0) so its open bite faces the eyes. 1.2 + 0.35 < π/2 keeps the
  // whole gap on its own side of the lamp.
  const gap = 2.4;
  const toward = 0.35;
  const centre = side === "L" ? (3 * Math.PI) / 2 + toward : Math.PI / 2 - toward; // sin(φ) = −1 points to −x (left)
  return new LatheGeometry(pts, 36, centre + gap / 2, 2 * Math.PI - gap);
}

/** A handleless tea cup as a lathe (no handle, so nothing but the chip points left or right). */
export function cup(radius: number, side: "L" | "R" | null): LatheGeometry {
  const s = radius / 3;
  const pts = [[0.01, 0], [2.0, 0], [2.15, 0.15], [2.75, 3.3], [2.55, 3.35], [1.95, 0.4], [0.01, 0.35]].map(([x, y]) => new Vector2(x * s, y * s));
  if (!side) return new LatheGeometry(pts, 40);
  const gap = 1.05;
  const centre = side === "L" ? (3 * Math.PI) / 2 : Math.PI / 2;
  return new LatheGeometry(pts, 36, centre + gap / 2, 2 * Math.PI - gap);
}

/** An apple; a bitten one has a wedge missing on the left or the right (lined with the same skin). */
export function apple(radius: number, side: "L" | "R" | null): SphereGeometry {
  const r = radius * 0.92;
  if (!side) return new SphereGeometry(r, 32, 20);
  const gap = 1.15;
  // SphereGeometry puts phi = 0 at −x (left) and phi = π at +x (right).
  const centre = side === "L" ? 0 : Math.PI;
  return new SphereGeometry(r, 32, 20, centre + gap / 2, 2 * Math.PI - gap);
}

/** The materials and textures every table object uses. Make one kit per renderer and dispose it with the scene. */
export interface TableKit {
  clay: MeshStandardMaterial;
  clayLit: MeshStandardMaterial;
  flame: MeshBasicMaterial;
  ceramic: MeshStandardMaterial;
  ceramicLit: MeshStandardMaterial;
  tea: MeshStandardMaterial;
  skin: MeshStandardMaterial;
  skinLit: MeshStandardMaterial;
  stem: MeshStandardMaterial;
  shadow: MeshBasicMaterial;
  hit: MeshBasicMaterial;
  glow: CanvasTexture;
  steam: CanvasTexture;
  dispose: () => void;
}

export function makeTableKit(): TableKit {
  const glow = glowTexture();
  const steam = steamTexture();
  const shadowTex = shadowTexture();
  const kit: Omit<TableKit, "dispose"> = {
    clay: new MeshStandardMaterial({ color: "#b8754a", roughness: 0.7, side: DoubleSide }),
    clayLit: new MeshStandardMaterial({ color: "#d9853f", roughness: 0.55, emissive: new Color("#7a3208"), emissiveIntensity: 0.55, side: DoubleSide }),
    flame: new MeshBasicMaterial({ color: "#ffc04d" }),
    ceramic: new MeshStandardMaterial({ color: "#ece6dc", roughness: 0.35, side: DoubleSide }),
    ceramicLit: new MeshStandardMaterial({ color: "#f6efe4", roughness: 0.3, emissive: new Color("#6a4a20"), emissiveIntensity: 0.35, side: DoubleSide }),
    tea: new MeshStandardMaterial({ color: "#a8561f", roughness: 0.2, emissive: new Color("#3a1604"), emissiveIntensity: 0.4 }),
    skin: new MeshStandardMaterial({ color: "#b3332b", roughness: 0.45, side: DoubleSide }),
    skinLit: new MeshStandardMaterial({ color: "#e0a83a", roughness: 0.35, emissive: new Color("#7a4a08"), emissiveIntensity: 0.5, side: DoubleSide }),
    stem: new MeshStandardMaterial({ color: "#5b3a1e", roughness: 0.8 }),
    shadow: new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    hit: new MeshBasicMaterial({ visible: false }),
    glow,
    steam,
  };
  return {
    ...kit,
    dispose: () => {
      for (const v of Object.values(kit)) (v as { dispose?: () => void }).dispose?.();
      shadowTex.dispose();
    },
  };
}

/** One object on the table, at its place in centimetres (x across, table height −30, 65 cm ahead plus its depth). */
export interface TableObject {
  group: Group;
  body: Mesh;
  /** The flame, tea and steam, or glow: shown once the object is lit. */
  flame: Group;
  /** An invisible sphere a little larger than the object, for pointing at it. `userData.id` is the item's id. */
  hit: Mesh;
  base: MeshStandardMaterial;
  litMat: MeshStandardMaterial;
}

export function buildTableObject(it: Item, sizeCm: number, theme: Theme, kit: TableKit): TableObject {
  const g = new Group();
  g.position.set(it.x, -30, -65 + it.u);
  const shadow = new Mesh(new PlaneGeometry(sizeCm * 1.5, sizeCm * 1.5), kit.shadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  g.add(shadow);
  const chip = it.kind === "chipped" ? it.chip : null;
  let base: MeshStandardMaterial, litMat: MeshStandardMaterial, body: Mesh;
  const flame = new Group();
  if (theme === "cups") {
    base = kit.ceramic; litMat = kit.ceramicLit;
    body = new Mesh(cup(sizeCm / 2, chip), base);
    // Filled: tea inside and a little steam (a slow drift, never a flicker).
    const k6 = sizeCm / 6; // the cup's lathe is 3.35 units tall at size 6
    const t = new Mesh(new CylinderGeometry(2.55 * k6, 2.55 * k6, 0.15, 24), kit.tea);
    t.position.y = 2.95 * k6;
    flame.add(t);
    for (let k = 0; k < 2; k++) {
      const puff = new Sprite(new SpriteMaterial({ map: kit.steam, transparent: true, depthWrite: false, opacity: 0.55 }));
      puff.scale.set(3.4, 4.2, 1);
      puff.position.set((k - 0.5) * 1.2, 4.6 * k6 + k * 1.6, 0);
      flame.add(puff);
    }
  } else if (theme === "apples") {
    base = kit.skin; litMat = kit.skinLit;
    body = new Mesh(apple(sizeCm / 2, chip), base);
    body.scale.set(1, 0.9, 1);
    body.position.y = sizeCm * 0.42;
    if (chip) {
      // The bite is lined with the same skin, so a bitten apple differs from a whole one only in shape.
      const inner = new Mesh(new SphereGeometry(sizeCm * 0.44, 24, 16), kit.skin);
      inner.scale.set(1, 0.9, 1);
      inner.position.y = sizeCm * 0.42;
      g.add(inner);
    }
    const st = new Mesh(new CylinderGeometry(0.12, 0.16, 1.2, 8), kit.stem);
    st.position.y = sizeCm * 0.85 + 0.4;
    g.add(st);
    const sp = new Sprite(new SpriteMaterial({ map: kit.glow, transparent: true, depthWrite: false, opacity: 0.7 }));
    sp.scale.set(9, 9, 1);
    sp.position.y = sizeCm * 0.5;
    flame.add(sp);
  } else {
    // Whole and chipped share one clay: they differ only in shape (the open wedge), never in colour, so
    // finding the chipped ones takes attention to each side of each lamp, not telling colours apart.
    base = kit.clay; litMat = kit.clayLit;
    body = new Mesh(bowl(sizeCm / 2, chip), base);
    const cone = new Mesh(new ConeGeometry(0.75, 2.6, 16), kit.flame);
    cone.position.y = 2.9;
    flame.add(cone);
    const sp = new Sprite(new SpriteMaterial({ map: kit.glow, transparent: true, depthWrite: false, opacity: 0.9 }));
    sp.scale.set(9, 9, 1);
    sp.position.y = 2.8;
    flame.add(sp);
  }
  g.add(body);
  flame.visible = false;
  g.add(flame);
  const hit = new Mesh(new SphereGeometry(sizeCm / 2 + 1.2, 10, 8), kit.hit);
  hit.position.y = 1;
  hit.userData.id = it.id;
  g.add(hit);
  return { group: g, body, flame, hit, base, litMat };
}
