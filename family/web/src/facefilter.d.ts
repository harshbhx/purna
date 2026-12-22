// The parts of Jeeliz FaceFilter that lib/follow-head.ts uses: https://github.com/jeeliz/jeelizFaceFilter#the-initialization-arguments
declare module "facefilter/dist/jeelizFaceFilter.moduleES6.js" {
  interface Tracker {
    init(o: {
      canvas: HTMLCanvasElement;
      NNC: unknown;
      maxFacesDetected?: number;
      /** Milliseconds to leave free between two pictures. */
      animateDelay?: number;
      videoSettings?: { videoElement: HTMLVideoElement };
      stabilizationSettings?: { alphaRange?: [number, number] };
      callbackReady: (err: string | false) => void;
      /** `x` and `y` go from -1 to 1 across the picture, `y` upwards. Angles are in radians. */
      callbackTrack: (s: { detected: number; x: number; y: number; rx: number; ry: number; rz: number }) => void;
    }): void;
    destroy(): Promise<void>;
    create_new(): Tracker;
  }
  const tracker: Tracker;
  export default tracker;
}
