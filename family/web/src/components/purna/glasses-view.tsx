// The glasses view on /play: a 3D dining table seen from the chair, with Purna's diyas drawn only inside the part of the
// view the Spectacles display covers (about 32° wide and 37° tall), like real augmented reality. The room and the table are
// always visible; the diyas appear only where the glasses can draw them, so you have to turn your head to find them all.
// Loaded lazily (three.js only downloads when this view opens). Units are centimetres, as in Assets/Scripts/Core.
import { useEffect, useRef, useState } from "react";
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight,
  LatheGeometry, Mesh, Plane, Vector3, RingGeometry, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster,
  Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, WebGLRenderer, AdditiveBlending, CylinderGeometry,
  type Material,
} from "three";
import type { Item, Side, Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { seenFraction, shadeGradient } from "@/lib/feel-neglect";

export interface GlassesViewProps {
  items: Item[];
  lit: Set<number>;
  /** The diya picked with the keyboard, shown with a ring. */
  selected?: number | null;
  yawDeg: number;
  beam: number;
  cue: "none" | "hint1" | "hint2";
  neglect: boolean;
  sizeCm: number;
  onPinch: (it: Item) => void;
  /** Turn the head by this many centimetres along the table (negative = left). */
  onTurn: (dxCm: number) => void;
  /** What sits on the table: lamps (diyas), cups or apples. */
  theme?: Theme;
  /** The neglected side: the beam glows on this edge and "feel neglect" fades this side. */
  side?: Side;
  /** Strong Feel neglect also cuts away the neglected half of every object (object-centred neglect). */
  neglectLevel?: "off" | "mild" | "strong";
  /** Large and clear: brighter light and lighter, higher-contrast materials. */
  large?: boolean;
  /** Look to light: called with the item under the pointer (the "gaze" here), or null. */
  onHover?: (id: number | null) => void;
  /** Look to light progress, 0..1, drawn on the ring. */
  dwell?: number;
}

const NOUN: Record<Theme, string> = { lamps: "a diya", cups: "a cup", apples: "an apple" };
const VERB: Record<Theme, string> = { lamps: "light", cups: "fill", apples: "pick" };

/** Field of view of the room camera, and of the glasses' display inside it (degrees). */
const ROOM_FOV = 58;
const AR_W = 32, AR_H = 37;
/** The head looks down at the table: its centre is 30 cm below the eyes and 65 cm ahead. */
const PITCH = Math.atan2(30, 65);
const BEAM_OPACITY = [0, 0.28, 0.5, 0.75];

/** The rectangle of the canvas that the glasses can draw on, centred, in CSS pixels. */
/** The room camera's horizontal field of view for a canvas of this shape (degrees). */
export function horizontalFov(w: number, h: number) {
  return (2 * Math.atan(Math.tan(((ROOM_FOV / 2) * Math.PI) / 180) * (w / Math.max(1, h))) * 180) / Math.PI;
}

export function arRect(w: number, h: number) {
  const tv = Math.tan(((ROOM_FOV / 2) * Math.PI) / 180);
  const th = tv * (w / h);
  const rw = Math.min(w, (w * Math.tan(((AR_W / 2) * Math.PI) / 180)) / th);
  const rh = Math.min(h, (h * Math.tan(((AR_H / 2) * Math.PI) / 180)) / tv);
  return { x: (w - rw) / 2, y: (h - rh) / 2, w: rw, h: rh };
}

/** A soft round shadow that sits each diya on the table. */
function shadowTexture(): CanvasTexture {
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
function beamTexture(): CanvasTexture {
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
function steamTexture(): CanvasTexture {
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

function glowTexture(): CanvasTexture {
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
function bowl(radius: number, side: "L" | "R" | null): LatheGeometry {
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
function cup(radius: number, side: "L" | "R" | null): LatheGeometry {
  const s = radius / 3;
  const pts = [[0.01, 0], [2.0, 0], [2.15, 0.15], [2.75, 3.3], [2.55, 3.35], [1.95, 0.4], [0.01, 0.35]].map(([x, y]) => new Vector2(x * s, y * s));
  if (!side) return new LatheGeometry(pts, 40);
  const gap = 1.05;
  const centre = side === "L" ? (3 * Math.PI) / 2 : Math.PI / 2;
  return new LatheGeometry(pts, 36, centre + gap / 2, 2 * Math.PI - gap);
}

/** An apple; a bitten one has a wedge missing on the left or the right (lined with the same skin). */
function apple(radius: number, side: "L" | "R" | null): SphereGeometry {
  const r = radius * 0.92;
  if (!side) return new SphereGeometry(r, 32, 20);
  const gap = 1.15;
  // SphereGeometry puts phi = 0 at −x (left) and phi = π at +x (right).
  const centre = side === "L" ? 0 : Math.PI;
  return new SphereGeometry(r, 32, 20, centre + gap / 2, 2 * Math.PI - gap);
}

export default function GlassesView(props: GlassesViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const el = host.current!;
    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.localClippingEnabled = true;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.autoClear = false;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    el.prepend(renderer.domElement);

    const camera = new PerspectiveCamera(ROOM_FOV, 16 / 9, 1, 3000);
    camera.rotation.order = "YXZ";

    // The room: a warm evening dining room with a wooden table. Always visible, like the real world through the glasses.
    const room = new Scene();
    room.background = new Color("#140f0b");
    room.add(new HemisphereLight("#ffe3c4", "#2a1c12", 0.9));
    const sun = new DirectionalLight("#ffd9ae", 1.6);
    sun.position.set(80, 160, 40);
    room.add(sun);
    room.add(new AmbientLight("#ffffff", 0.15));
    const wood = new MeshStandardMaterial({ color: "#6b4630", roughness: 0.65, metalness: 0.05 });
    const top = new Mesh(new BoxGeometry(130, 3, 90), wood);
    top.position.set(0, -31.5, -70);
    room.add(top);
    for (const [x, z] of [[-60, -30], [60, -30], [-60, -110], [60, -110]]) {
      const leg = new Mesh(new BoxGeometry(5, 72, 5), wood);
      leg.position.set(x, -69, z);
      room.add(leg);
    }
    const cloth = new Mesh(new PlaneGeometry(70, 45), new MeshStandardMaterial({ color: "#d9cbb6", roughness: 0.95 }));
    cloth.rotation.x = -Math.PI / 2;
    cloth.position.set(0, -29.9, -65);
    room.add(cloth);
    const floor = new Mesh(new PlaneGeometry(800, 800), new MeshStandardMaterial({ color: "#2b1f17", roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -105;
    room.add(floor);
    const wall = new Mesh(new PlaneGeometry(800, 400), new MeshStandardMaterial({ color: "#3a2a1f", roughness: 1 }));
    wall.position.set(0, 50, -230);
    room.add(wall);
    const sideWall = new Mesh(new PlaneGeometry(600, 400), new MeshStandardMaterial({ color: "#33251b", roughness: 1 }));
    sideWall.rotation.y = Math.PI / 2;
    sideWall.position.set(-220, 50, -80);
    room.add(sideWall);
    const sideWall2 = sideWall.clone();
    sideWall2.rotation.y = -Math.PI / 2;
    sideWall2.position.x = 220;
    room.add(sideWall2);

    // What the glasses draw: diyas, flames, the beam. Rendered only inside the display rectangle.
    const ar = new Scene();
    const arHemi = new HemisphereLight("#fff1dd", "#3a2516", 1.1);
    ar.add(arHemi);
    const arSun = new DirectionalLight("#ffe2bd", 1.2);
    arSun.position.set(40, 120, 60);
    ar.add(arSun);
    const flameLight = new PointLight("#ffb347", 0, 60, 1.6);
    flameLight.position.set(0, -20, -65);
    ar.add(flameLight);
    const glow = glowTexture();
    const clay = new MeshStandardMaterial({ color: "#b8754a", roughness: 0.7, side: DoubleSide });
    const clayLit = new MeshStandardMaterial({ color: "#d9853f", roughness: 0.55, emissive: new Color("#7a3208"), emissiveIntensity: 0.55, side: DoubleSide });
    const flameMat = new MeshBasicMaterial({ color: "#ffc04d" });
    const ceramic = new MeshStandardMaterial({ color: "#ece6dc", roughness: 0.35, side: DoubleSide });
    const ceramicLit = new MeshStandardMaterial({ color: "#f6efe4", roughness: 0.3, emissive: new Color("#6a4a20"), emissiveIntensity: 0.35, side: DoubleSide });
    const tea = new MeshStandardMaterial({ color: "#a8561f", roughness: 0.2, emissive: new Color("#3a1604"), emissiveIntensity: 0.4 });
    const skin = new MeshStandardMaterial({ color: "#b3332b", roughness: 0.45, side: DoubleSide });
    const skinLit = new MeshStandardMaterial({ color: "#e0a83a", roughness: 0.35, emissive: new Color("#7a4a08"), emissiveIntensity: 0.5, side: DoubleSide });
    const stem = new MeshStandardMaterial({ color: "#5b3a1e", roughness: 0.8 });
    const steamTex = steamTexture();
    const hitMat = new MeshBasicMaterial({ visible: false });
    const beamTex = beamTexture();
    const beamMat = new MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending });
    const beam = new Mesh(new PlaneGeometry(45, 22), beamMat);
    beam.rotation.y = Math.PI / 2;
    beam.position.set(-35, -19, -65);
    const shadowMat = new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
    ar.add(beam);

    const ring = new Mesh(new RingGeometry(1, 1.25, 40), new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, side: DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    ar.add(ring);

    interface DiyaObj { group: Group; body: Mesh; flame: Group; hit: Mesh; id: number; phase: number; base: MeshStandardMaterial; litMat: MeshStandardMaterial; fades: { m: Material; o: number }[] }
    let diyas: DiyaObj[] = [];
    let builtFor: Item[] | null = null;
    let builtTheme: Theme | undefined;
    let builtCut = "";
    const pickables: Mesh[] = [];

    function build(items: Item[], sizeCm: number, theme: Theme = "lamps") {
      for (const d of diyas) ar.remove(d.group);
      diyas = [];
      pickables.length = 0;
      for (const it of items) {
        const g = new Group();
        g.position.set(it.x, -30, -65 + it.u);
        const shadow = new Mesh(new PlaneGeometry(sizeCm * 1.5, sizeCm * 1.5), shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.05;
        g.add(shadow);
        const chip = it.kind === "chipped" ? it.chip : null;
        let base: MeshStandardMaterial, litMat: MeshStandardMaterial, body: Mesh;
        const flame = new Group();
        if (theme === "cups") {
          base = ceramic; litMat = ceramicLit;
          body = new Mesh(cup(sizeCm / 2, chip), base);
          // Filled: tea inside and a little steam (a slow drift, never a flicker).
          const k6 = sizeCm / 6; // the cup's lathe is 3.35 units tall at size 6
          const t = new Mesh(new CylinderGeometry(2.55 * k6, 2.55 * k6, 0.15, 24), tea);
          t.position.y = 2.95 * k6;
          flame.add(t);
          for (let k = 0; k < 2; k++) {
            const puff = new Sprite(new SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.55 }));
            puff.scale.set(3.4, 4.2, 1);
            puff.position.set((k - 0.5) * 1.2, 4.6 * k6 + k * 1.6, 0);
            flame.add(puff);
          }
        } else if (theme === "apples") {
          base = skin; litMat = skinLit;
          body = new Mesh(apple(sizeCm / 2, chip), base);
          body.scale.set(1, 0.9, 1);
          body.position.y = sizeCm * 0.42;
          if (chip) {
            // The bite is lined with the same skin, so a bitten apple differs from a whole one only in shape.
            const inner = new Mesh(new SphereGeometry(sizeCm * 0.44, 24, 16), skin);
            inner.scale.set(1, 0.9, 1);
            inner.position.y = sizeCm * 0.42;
            g.add(inner);
          }
          const st = new Mesh(new CylinderGeometry(0.12, 0.16, 1.2, 8), stem);
          st.position.y = sizeCm * 0.85 + 0.4;
          g.add(st);
          const sp = new Sprite(new SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.7 }));
          sp.scale.set(9, 9, 1);
          sp.position.y = sizeCm * 0.5;
          flame.add(sp);
        } else {
          // Whole and chipped share one clay: they differ only in shape (the open wedge), never in colour, so
          // finding the chipped ones takes attention to each side of each lamp, not telling colours apart.
          base = clay; litMat = clayLit;
          body = new Mesh(bowl(sizeCm / 2, chip), base);
          const cone = new Mesh(new ConeGeometry(0.75, 2.6, 16), flameMat);
          cone.position.y = 2.9;
          flame.add(cone);
          const sp = new Sprite(new SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.9 }));
          sp.scale.set(9, 9, 1);
          sp.position.y = 2.8;
          flame.add(sp);
        }
        // Strong Feel neglect: everything on the neglected side of this object's middle is cut away.
        const cut = latest.current.neglectLevel === "strong";
        if (cut) {
          const left = (latest.current.side ?? "L") === "L";
          const edge = it.x + (left ? -1 : 1) * sizeCm * 0.06;
          const plane = left ? new Plane(new Vector3(1, 0, 0), -edge) : new Plane(new Vector3(-1, 0, 0), edge);
          const clip = (m: MeshStandardMaterial) => { const c = m.clone(); c.clippingPlanes = [plane]; return c; };
          base = clip(base);
          litMat = clip(litMat);
          body.material = base;
          g.traverse((o) => { if (o !== body && (o as Mesh).isMesh && (o as Mesh).material instanceof MeshStandardMaterial) (o as Mesh).material = clip((o as Mesh).material as MeshStandardMaterial); });
        }
        g.add(body);
        flame.visible = false;
        g.add(flame);
        // Feel neglect fades each object on its own (as the Lens does), so it needs its own see-through materials.
        const fades: { m: Material; o: number }[] = [];
        if ((latest.current.neglectLevel ?? "off") !== "off") {
          const own = <M extends Material>(m: M): M => { const c = m.clone() as M; c.transparent = true; fades.push({ m: c, o: m.opacity }); return c; };
          base = own(base);
          litMat = own(litMat);
          body.material = base;
          g.traverse((o) => {
            const mesh = o as Mesh | Sprite;
            if (o === body || !(mesh as Mesh).isMesh && !(mesh as Sprite).isSprite) return;
            if (mesh.material === hitMat) return;
            mesh.material = own(mesh.material as Material) as never;
          });
        }
        const hit = new Mesh(new SphereGeometry(sizeCm / 2 + 1.2, 10, 8), hitMat);
        hit.position.y = 1;
        hit.userData.id = it.id;
        g.add(hit);
        pickables.push(hit);
        ar.add(g);
        diyas.push({ group: g, body, flame, hit, id: it.id, phase: Math.random() * 6, base, litMat, fades });
      }
    }

    const ray = new Raycaster();
    function pinchAt(clientX: number, clientY: number) {
      const r = renderer.domElement.getBoundingClientRect();
      const px = clientX - r.left, py = clientY - r.top;
      const a = arRect(r.width, r.height);
      if (px < a.x || px > a.x + a.w || py < a.y || py > a.y + a.h) return; // the glasses can't draw there
      ray.setFromCamera(new Vector2((px / r.width) * 2 - 1, -(py / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      if (!hit) return;
      const it = latest.current.items.find((i) => i.id === hit.object.userData.id);
      if (it) latest.current.onPinch(it);
    }
    // Drag to look around (like turning your head), tap or click to pinch. Resting the pointer near an edge also turns.
    let down: { x: number; y: number; last: number; moved: number } | null = null;
    let hoverEdge = 0; // −1 left edge, +1 right edge, 0 none
    const CM_PER_PX = 0.09;
    function onDown(e: PointerEvent) {
      down = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0 };
      renderer.domElement.setPointerCapture?.(e.pointerId);
    }
    let lastHover: number | null = null;
    function hoverAt(clientX: number, clientY: number) {
      const cb = latest.current.onHover;
      if (!cb) return;
      const r = renderer.domElement.getBoundingClientRect();
      const px = clientX - r.left, py = clientY - r.top;
      const a = arRect(r.width, r.height);
      let id: number | null = null;
      if (px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h) {
        ray.setFromCamera(new Vector2((px / r.width) * 2 - 1, -(py / r.height) * 2 + 1), camera);
        const hit = ray.intersectObjects(pickables, false)[0];
        if (hit) id = hit.object.userData.id as number;
      }
      if (id !== lastHover) { lastHover = id; cb(id); }
    }
    function onMove(e: PointerEvent) {
      const r = renderer.domElement.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width;
      if (!down) hoverAt(e.clientX, e.clientY);
      hoverEdge = !down && e.pointerType === "mouse" ? (fx < 0.12 ? -1 : fx > 0.88 ? 1 : 0) : 0;
      if (!down) return;
      const dx = e.clientX - down.last;
      down.last = e.clientX;
      down.moved += Math.abs(dx) + 0;
      // Drag the room: drag right to look left, as when you turn your head.
      if (down.moved > 6) latest.current.onTurn(-dx * CM_PER_PX);
    }
    function onUp(e: PointerEvent) {
      if (down && down.moved <= 6 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) pinchAt(e.clientX, e.clientY);
      down = null;
    }
    function onLeave() { hoverEdge = 0; if (lastHover !== null) { lastHover = null; latest.current.onHover?.(null); } }
    const cv = renderer.domElement;
    cv.style.touchAction = "none";
    cv.style.cursor = "grab";
    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", onUp);
    cv.addEventListener("pointerleave", onLeave);

    let w = 0, h = 0;
    function resize() {
      const r = el.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      el.style.setProperty("--ar-x", `${arRect(w, h).x}px`);
      el.style.setProperty("--ar-y", `${arRect(w, h).y}px`);
      el.style.setProperty("--ar-w", `${arRect(w, h).w}px`);
      el.style.setProperty("--ar-h", `${arRect(w, h).h}px`);
      setSize([w, h]);
    }
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    resize();

    let yaw = 0;
    let raf = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastT = 0;
    function frame(t: number) {
      const p = latest.current;
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0;
      lastT = t;
      if (hoverEdge) p.onTurn(hoverEdge * 22 * dt); // about 22 cm a second along the table
      const cutKey = (p.neglectLevel ?? "off") + (p.side ?? "L") + p.sizeCm;
      if (builtFor !== p.items || builtTheme !== p.theme || builtCut !== cutKey) { build(p.items, p.sizeCm, p.theme); builtFor = p.items; builtTheme = p.theme; builtCut = cutKey; }
      arHemi.intensity = p.large ? 1.7 : 1.1;
      beam.position.x = p.side === "R" ? 35 : -35;
      // Ease the head toward the target, like a real head turn.
      const target = (p.yawDeg * Math.PI) / 180;
      yaw += (target - yaw) * (reduce ? 1 : 0.18);
      camera.rotation.set(-PITCH, yaw, 0);
      let litCount = 0;
      const level = p.neglectLevel ?? (p.neglect ? "mild" : "off");
      const toSide = p.side === "R" ? -1 : 1;
      for (const d of diyas) {
        // Feel neglect: how much of this object is noticed, by its angle from where the head points.
        if (d.fades.length) {
          const bearing = Math.atan2(-d.group.position.x, -d.group.position.z);
          const seen = seenFraction(((bearing - yaw) * 180 / Math.PI) * toSide, level);
          for (const f of d.fades) f.m.opacity = f.o * seen;
          d.group.visible = seen > 0.01;
        }
        const on = p.lit.has(d.id);
        d.flame.visible = on;
        d.body.material = on ? d.litMat : d.base;
        if (on) {
          litCount++;
          // A slow sway, never a flicker of brightness (the Lens's flash rule).
          const s = reduce ? 1 : 1 + 0.06 * Math.sin(t / 380 + d.phase);
          if (p.theme !== "apples") d.flame.scale.set(1, s, 1);
        }
      }
      flameLight.intensity = Math.min(3, litCount * 0.35);
      const pickedObj = p.selected == null ? undefined : diyas.find((d) => d.id === p.selected);
      ring.visible = !!pickedObj;
      if (pickedObj) {
        // Look to light: the ring grows from small to full size as the hold completes.
        const r = (p.sizeCm / 2 + 1.4) * (p.dwell && p.dwell > 0 ? 0.55 + 0.45 * p.dwell : 1);
        ring.scale.set(r, r, 1);
        ring.position.set(pickedObj.group.position.x, -29.7, pickedObj.group.position.z);
      }
      const pulse = p.cue === "hint1" && !reduce ? 0.55 + 0.45 * Math.sin(t / 95) : 1;
      beamMat.opacity = p.cue !== "none" ? 0.85 * pulse : BEAM_OPACITY[p.beam] ?? 0;

      renderer.setScissorTest(false);
      renderer.clear();
      renderer.render(room, camera);
      const a = arRect(w, h);
      renderer.setScissorTest(true);
      renderer.setScissor(a.x, h - a.y - a.h, a.w, a.h);
      renderer.clearDepth();
      renderer.render(ar, camera);
      renderer.setScissorTest(false);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerup", onUp);
      cv.removeEventListener("pointercancel", onUp);
      cv.removeEventListener("pointerleave", onLeave);
      beamTex.dispose();
      renderer.dispose();
      glow.dispose();
      steamTex.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div ref={host} className="glasses-view relative h-full w-full">
      {props.neglect && (
        // Feel neglect shades the whole view, room included: attention, not the display, is what fades.
        <div
          className="feel-shade pointer-events-none"
          aria-hidden="true"
          data-level={props.neglectLevel ?? "mild"}
          style={{ background: shadeGradient(props.neglectLevel ?? "mild", props.side ?? "L", size[0], horizontalFov(size[0], size[1])) }}
        />
      )}
      <div className="ar-frame pointer-events-none" aria-hidden="true">
        <span className="ar-label">What the glasses can draw</span>
      </div>
      <div className="ar-vignette pointer-events-none" aria-hidden="true" />
      <span className="look-edge look-left pointer-events-none" aria-hidden="true">‹</span>
      <span className="look-edge look-right pointer-events-none" aria-hidden="true">›</span>
      <p className="look-help pointer-events-none" aria-hidden="true"><span className="hidden sm:inline">Drag, or rest at an edge, to turn your head. Click {NOUN[props.theme ?? "lamps"]} to {VERB[props.theme ?? "lamps"]} it.</span><span className="sm:hidden">Drag to turn. Tap {NOUN[props.theme ?? "lamps"]} to {VERB[props.theme ?? "lamps"]} it.</span></p>
    </div>
  );
}
