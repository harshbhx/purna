// The still-life pictures: things from a breakfast table, photographed from above in the same light (it comes from the
// left), each cut out so it can stand on any colour. Made in Blender by scripts/brand/kit.py; sizes are the files' own.
export const KIT = {
  plate: [1200, 1200], drawing: [900, 900], mug: [700, 700], glasses: [800, 420], pills: [620, 460], phone: [420, 820], berries: [760, 760],
  clock: [760, 760], book: [1000, 700], berry: [120, 120],
} as const satisfies Record<string, readonly [number, number]>;
export type KitName = keyof typeof KIT;
