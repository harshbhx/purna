// Purna's table objects in three.js, shared by the glasses view on /play and the headset view on /xr, so both draw the
// same diyas, cups and apples. Units are centimetres, as in Assets/Scripts/Core; the caller scales them.
import {
  BufferAttribute, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2,
} from "three";
import type { Item, Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** A small seeded random source, so every texture looks the same on every load. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fired clay: fine speckle and faint rings from the potter's wheel. Near white, so the material's colour shows through. */
export function clayTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  const rnd = seeded(7);
  g.fillStyle = "#f4ede6";
  g.fillRect(0, 0, 256, 128);
  // Wheel rings run around the pot: rows of the texture.
  for (let y = 0; y < 128; y += 2) {
    g.fillStyle = `rgba(90,50,30,${0.02 + rnd() * 0.05})`;
    g.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 2600; i++) {
    const d = rnd() < 0.7;
    g.fillStyle = d ? `rgba(70,35,20,${0.08 + rnd() * 0.18})` : `rgba(255,240,225,${0.1 + rnd() * 0.2})`;
    g.fillRect(rnd() * 256, rnd() * 128, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Apple skin: deep red with fine yellow streaks running from stem to base. */
export function appleTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  const rnd = seeded(11);
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#8f1f1a");
  grad.addColorStop(0.45, "#c0392b");
  grad.addColorStop(1, "#9c2a1e");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 256;
    g.strokeStyle = `rgba(240,190,80,${0.05 + rnd() * 0.16})`;
    g.lineWidth = 0.6 + rnd() * 1.6;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (rnd() - 0.5) * 8, 40, x + (rnd() - 0.5) * 8, 90, x + (rnd() - 0.5) * 6, 128);
    g.stroke();
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(255,230,170,${0.15 + rnd() * 0.25})`;
    g.fillRect(rnd() * 256, rnd() * 128, 1, 1);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  return t;
}

/** Wood grain for the virtual room's table and floor: long wavy grain lines over a warm brown. */
export function woodTexture(base = "#6b4630", seed = 3): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const rnd = seeded(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    const y0 = rnd() * 512;
    const amp = 2 + rnd() * 6;
    const f = 0.004 + rnd() * 0.01;
    g.strokeStyle = rnd() < 0.6 ? `rgba(40,22,12,${0.06 + rnd() * 0.14})` : `rgba(255,220,180,${0.03 + rnd() * 0.06})`;
    g.lineWidth = 0.5 + rnd() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = y0 + Math.sin(x * f + i) * amp;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** A diya flame as a teardrop, with its colour running from a pale base to an orange tip (vertex colours). */
export function flameGeometry(height: number, colours: [string, string, string]): LatheGeometry {
  const prof = [[0.001, 0], [0.3, 0.06], [0.46, 0.2], [0.5, 0.36], [0.45, 0.55], [0.32, 0.74], [0.16, 0.9], [0.001, 1]];
  const geo = new LatheGeometry(prof.map(([r, y]) => new Vector2(r * height * 0.42, y * height)), 24);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const [c0, c1, c2] = colours.map((h) => new Color(h));
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const k = pos.getY(i) / height;
    if (k < 0.4) c.copy(c0).lerp(c1, k / 0.4); else c.copy(c1).lerp(c2, (k - 0.4) / 0.6);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new BufferAttribute(cols, 3));
  return geo;
}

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

/** The ghee's surface: a disc, with the same wedge missing as the bowl when it's chipped. Lies in x-y; turn it flat. */
export function oilGeometry(radius: number, side: "L" | "R" | null): CircleGeometry {
  if (!side) return new CircleGeometry(radius, 32);
  const gap = 2.4, toward = 0.35;
  const centre = side === "L" ? (3 * Math.PI) / 2 + toward : Math.PI / 2 - toward;
  // A circle drawn at angle θ and turned flat lands where the bowl's lathe has φ = θ + π/2.
  return new CircleGeometry(radius, 32, centre + gap / 2 - Math.PI / 2, 2 * Math.PI - gap);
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
  oil: MeshStandardMaterial;
  wick: MeshStandardMaterial;
  flame: MeshBasicMaterial;
  flameCore: MeshBasicMaterial;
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
  const clayTex = clayTexture();
  const skinTex = appleTexture();
  const kit: Omit<TableKit, "dispose"> = {
    // Unglazed terracotta: matte, with speckle and wheel rings you can see up close.
    clay: new MeshStandardMaterial({ color: "#c07a4c", map: clayTex, bumpMap: clayTex, bumpScale: 0.6, roughness: 0.88, side: DoubleSide }),
    clayLit: new MeshStandardMaterial({ color: "#df8a45", map: clayTex, bumpMap: clayTex, bumpScale: 0.6, roughness: 0.7, emissive: new Color("#7a3208"), emissiveIntensity: 0.55, side: DoubleSide }),
    // Ghee in the bowl: dark, glossy, catching the light.
    oil: new MeshStandardMaterial({ color: "#6b3d0e", roughness: 0.12, metalness: 0.1, side: DoubleSide }),
    wick: new MeshStandardMaterial({ color: "#efe4cf", roughness: 0.95 }),
    flame: new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false }),
    flameCore: new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }),
    // Glazed tea cups: a clear coat over warm white.
    ceramic: new MeshPhysicalMaterial({ color: "#efe9df", roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12, side: DoubleSide }),
    ceramicLit: new MeshPhysicalMaterial({ color: "#f8f1e6", roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12, emissive: new Color("#6a4a20"), emissiveIntensity: 0.35, side: DoubleSide }),
    tea: new MeshStandardMaterial({ color: "#a8561f", roughness: 0.08, emissive: new Color("#3a1604"), emissiveIntensity: 0.4 }),
    skin: new MeshPhysicalMaterial({ color: "#ffffff", map: skinTex, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.35, side: DoubleSide }),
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
      clayTex.dispose();
      skinTex.dispose();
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
    // Ghee and a cotton wick in the middle. The wick stands straight up, so nothing but the gap points left or right.
    const k = sizeCm / 6; // the bowl's lathe is drawn at size 6
    const oil = new Mesh(oilGeometry(2.2 * k, chip), kit.oil);
    oil.rotation.x = -Math.PI / 2;
    oil.position.y = 1.08 * k;
    g.add(oil);
    const wick = new Mesh(new CylinderGeometry(0.09 * k, 0.12 * k, 0.75 * k, 8), kit.wick);
    wick.position.y = 1.08 * k + 0.32 * k;
    g.add(wick);
    const outer = new Mesh(flameGeometry(2.3 * k, ["#fff4c2", "#ffc24a", "#ff7a1a"]), kit.flame);
    outer.position.y = 1.5 * k;
    flame.add(outer);
    // The hot core: white, with the faint blue of a real oil flame at its foot.
    const core = new Mesh(flameGeometry(1.1 * k, ["#9cc7ff", "#fffbe9", "#fff1c4"]), kit.flameCore);
    core.position.y = 1.52 * k;
    core.renderOrder = 1;
    flame.add(core);
    const sp = new Sprite(new SpriteMaterial({ map: kit.glow, transparent: true, depthWrite: false, opacity: 0.9 }));
    sp.scale.set(9 * k, 9 * k, 1);
    sp.position.y = 2.6 * k;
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
