// The parts of Jeeliz FaceFilter that lib/follow-head.ts uses: https://github.com/jeeliz/jeelizFaceFilter#the-initialization-arguments
declare module "facefilter/dist/jeelizFaceFilter.moduleES6.js" {
  interface Tracker {
    init(o: {
      canvas: HTMLCanvasElement;
      NNC: unknown;
      maxFacesDetected?: number;
      /** Smooth edges, for drawing masks. */
      antialias?: boolean;
      /** Milliseconds to leave free between two pictures. */
      animateDelay?: number;
      /** Anything that can be drawn. Its `currentTime` is read before each look, and a picture with the same time isn't fetched again. */
      videoSettings?: { videoElement: HTMLVideoElement | HTMLCanvasElement };
      /** `threshold`: how strongly a part of the picture has to look like a face to be followed. `nDetectsPerLoop`: looks for each picture;
       *  -1 is as many as the device can do, at the cost of everything else on it. */
      scanSettings?: { threshold?: number; nDetectsPerLoop?: number; enableAsyncReadPixels?: boolean; scale0Factor?: number; nScaleLevels?: number };
      stabilizationSettings?: { alphaRange?: [number, number] };
      /** Called again, with an error, when it loses its drawing later on. */
      callbackReady: (err: string | false) => void;
      /** `x` and `y` go from -1 to 1 across the picture, `y` upwards; `s` is the face's width as a share of the picture's. Angles are in radians. */
      callbackTrack: (s: { detected: number; x: number; y: number; s: number; rx: number; ry: number; rz: number }) => void;
    }): void;
    set_animateDelay(ms: number): void;
    /** After its canvas, or the picture, has changed size. */
    resize(): boolean;
    destroy(): Promise<void>;
    create_new(): Tracker;
  }
  const tracker: Tracker;
  export default tracker;
}
