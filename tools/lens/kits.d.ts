// The parts of Snap's kits (Packages/*.lspkg) that the Lens uses, copied from their own source.
declare module "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable" {
  import type { Interactor } from "SpectaclesInteractionKit.lspkg/Core/Interactor/Interactor";
  interface PublicApi<T> { add(f: (e: T) => void): () => void }
  interface InteractorEvent { interactor: Interactor }
  export class Interactable extends BaseScriptComponent {
    /** Added together: 1 a pinch on it, 2 a pinch from afar, 4 a fingertip. */
    targetingMode: number;
    onHoverEnter: PublicApi<InteractorEvent>; onHoverExit: PublicApi<InteractorEvent>; onTriggerStart: PublicApi<InteractorEvent>;
  }
}
declare module "SpectaclesInteractionKit.lspkg/Core/Interactor/Interactor" {
  export interface Interactor {
    /** InteractorInputType.LeftHand is 1 and RightHand is 2. */
    readonly inputType: number;
    /** TargetingMode, how it reached what it's on: 1 a pinch on it, 2 a pinch from afar, 4 a fingertip. */
    readonly activeTargetingMode: number;
    /** Its ray, in the world: null while it has none. */
    readonly startPoint: vec3 | null; readonly direction: vec3 | null;
  }
}
declare module "SpectaclesInteractionKit.lspkg/Providers/HandInputData/HandInputData" {
  export class HandInputData {
    static getInstance: () => HandInputData;
    /** `isTracked`: whether the glasses can see it just now. */
    getHand(which: "left" | "right"): { isTracked(): boolean };
  }
}
declare module "Leaf.lspkg/IKSolver/BodyController" {
  interface JointPose { position: vec3; rotation: quat }
  export type BodyPose = {
    head: JointPose;
    rightArm?: { neck: vec3; shoulder: vec3; restWrist: vec3; headPosition: vec3; bodyForward: vec3; bodyDown: vec3; bodyRight: vec3; wrist: JointPose; elbow: vec3 };
    rightFingers?: { pinchStrength?: number };
  };
}
declare module "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiProvider" {
  export class BitmojiProvider {
    static load(root: SceneObject): BitmojiProvider;
    readonly rootAnchor: { root: SceneObject; headOffset: vec3 };
    getJoint(j: "head" | "leftWrist" | "rightWrist"): SceneObject | null;
  }
}
declare module "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiBodyVisualizer" {
  import type { BodyPose } from "Leaf.lspkg/IKSolver/BodyController";
  import type { BitmojiProvider } from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiProvider";
  export class BitmojiBodyVisualizer { constructor(p: BitmojiProvider, n: number); apply(pose: BodyPose): void }
}
