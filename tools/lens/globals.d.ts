// The parts of Lens Studio 5.25 that the Lens's own scripts use, as types. Lens Studio makes the full list itself
// (Support/StudioLib.d.ts) when it opens the project, and that file isn't ours to share, so this is written by hand from its
// public docs (developers.snap.com/lens-studio/api) and from the kits in Packages/. Leave out what the Lens doesn't call:
// then a call to something new fails here first, and gets looked up before it reaches the glasses.

declare function getTime(): number;
declare function print(message: unknown): void;
declare function isNull(o: unknown): boolean;
declare function require(name: string): unknown;
declare function requireAsset(path: string): unknown;

declare const component: (target: unknown, context?: unknown) => void;
declare const input: (target: unknown, context?: unknown) => void;
/** Lets an input stay empty. Without it Lens Studio stops the script when nothing is assigned. */
declare const allowUndefined: (target: unknown, context?: unknown) => void;

declare class vec2 { constructor(x: number, y: number); x: number; y: number }
declare class vec3 {
  constructor(x: number, y: number, z: number);
  x: number; y: number; z: number;
  readonly length: number;
  add(v: vec3): vec3; sub(v: vec3): vec3; uniformScale(k: number): vec3; dot(v: vec3): number; cross(v: vec3): vec3; normalize(): vec3; distance(v: vec3): number;
  static zero(): vec3; static one(): vec3; static up(): vec3; static right(): vec3; static forward(): vec3;
  static lerp(a: vec3, b: vec3, t: number): vec3;
}
declare class vec4 { constructor(x: number, y: number, z: number, w: number); x: number; y: number; z: number; w: number }
/** Angles in radians. */
declare class quat {
  constructor(w: number, x: number, y: number, z: number);
  w: number; x: number; y: number; z: number;
  multiply(q: quat): quat; multiplyVec3(v: vec3): vec3; invert(): quat;
  static quatIdentity(): quat; static angleAxis(angle: number, axis: vec3): quat; static fromEulerVec(v: vec3): quat; static fromEulerAngles(x: number, y: number, z: number): quat;
  static rotationFromTo(from: vec3, to: vec3): quat;
}
declare class mat4 { multiplyPoint(p: vec3): vec3 }

declare enum BlendMode { Disabled, Normal, Add, Screen, PremultipliedAlphaAuto }
declare enum MeshTopology { Triangles, TriangleStrip }
declare enum MeshIndexType { None, UInt16 }

interface TypeName<T> { __type?: T }

interface Pass { baseColor: vec4; blendMode: BlendMode; depthWrite: boolean; depthTest: boolean }
interface Material { readonly mainPass: Pass; clone(): Material }
interface RenderMesh { readonly __mesh?: true }
interface AudioTrackAsset { readonly __track?: true }
interface ObjectPrefab { instantiate(parent: SceneObject | null): SceneObject }

declare class MeshBuilder {
  constructor(layout: { name: string; components: number; normalized?: boolean }[]);
  topology: MeshTopology; indexType: MeshIndexType;
  appendVerticesInterleaved(v: number[]): void; appendIndices(i: number[]): void;
  isValid(): boolean; getMesh(): RenderMesh; updateMesh(): void;
}

declare class LayerSet { static makeUnique(): LayerSet; except(l: LayerSet): LayerSet; union(l: LayerSet): LayerSet }

interface Component { enabled: boolean; getSceneObject(): SceneObject; destroy(): void }
interface Visual extends Component { setRenderOrder(n: number): void }
interface RenderMeshVisual extends Visual { mesh: RenderMesh; mainMaterial: Material }
interface AudioComponent extends Component { audioTrack: AudioTrackAsset; volume: number; play(loops: number): void; spatialAudio: { enabled: boolean } }
interface BoxShape { size: vec3 }
declare const Shape: { createBoxShape(): BoxShape };
interface ColliderComponent extends Component { shape: BoxShape; fitVisual: boolean }
interface Camera extends Component { renderLayer: LayerSet }

interface ComponentNames {
  "Component.RenderMeshVisual": RenderMeshVisual; "Component.AudioComponent": AudioComponent;
  "Physics.ColliderComponent": ColliderComponent; "Component.Camera": Camera;
}
interface Transform {
  readonly back: vec3;
  getLocalPosition(): vec3; setLocalPosition(p: vec3): void; getWorldPosition(): vec3; setWorldPosition(p: vec3): void;
  getLocalRotation(): quat; setLocalRotation(q: quat): void; getWorldRotation(): quat; setWorldRotation(q: quat): void;
  getLocalScale(): vec3; setLocalScale(s: vec3): void; getWorldScale(): vec3; getWorldTransform(): mat4;
}
interface SceneObject {
  name: string; enabled: boolean; layer: LayerSet; readonly children: SceneObject[];
  getChildrenCount(): number; getChild(i: number): SceneObject; setParent(o: SceneObject | null): void; destroy(): void; getTransform(): Transform;
  createComponent<K extends keyof ComponentNames>(type: K): ComponentNames[K];
  createComponent<T>(type: TypeName<T>): T;
  /** Null when it has none, whatever Lens Studio's own types say. */
  getComponent<K extends keyof ComponentNames>(type: K): ComponentNames[K] | null;
  getComponent<T>(type: TypeName<T>): T | null;
}

interface SceneEvent { bind(f: () => void): void }
interface DelayedCallbackEvent extends SceneEvent { reset(seconds: number): void }
declare class BaseScriptComponent {
  enabled: boolean;
  static getTypeName<T extends BaseScriptComponent>(this: new () => T): TypeName<T>;
  createEvent(type: "DelayedCallbackEvent"): DelayedCallbackEvent;
  createEvent(type: "OnStartEvent" | "UpdateEvent" | "LateUpdateEvent"): SceneEvent;
  getSceneObject(): SceneObject;
}

declare const global: {
  scene: { createSceneObject(name: string): SceneObject };
  persistentStorageSystem: { store: { getString(key: string): string; putString(key: string, value: string): void } };
};

interface LensResponse { status: number; json(): Promise<{ [k: string]: unknown }> }
declare class Request { constructor(url: string, init: { method: string; headers: { [k: string]: string }; body?: string }) }
interface InternetModule { fetch(r: Request): Promise<LensResponse> }
/** On the glasses only: where a line through the room meets a real surface. */
interface WorldQueryHitTestResult { position: vec3; normal: vec3 }
interface HitTestSession { start(): void; stop(): void; hitTest(from: vec3, to: vec3, then: (hit: WorldQueryHitTestResult | null) => void): void }
declare class HitTestSessionOptions { static create(): HitTestSessionOptions; filter: boolean }
interface WorldQueryModule { createHitTestSessionWithOptions(o: HitTestSessionOptions): HitTestSession }
