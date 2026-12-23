// The still-life pictures: things from a breakfast table, seen from above in the same light (it comes from the left), each
// cut out so it can stand on any colour. Rendered in Blender by scripts/brand/kit.py; this file is written by
// scripts/brand/pictures.py. `size` is the file's, `box` is the thing itself: left, top, right, bottom, without its shadow.
export const KIT = {
  plate: { size: [1496, 1408], box: [88, 88, 1352, 1276] },
  bowl: { size: [890, 802], box: [52, 52, 618, 618] },
  berry: { size: [175, 146], box: [17, 18, 97, 97] },
  berry2: { size: [175, 146], box: [18, 18, 95, 97] },
  berry3: { size: [175, 146], box: [18, 21, 96, 99] },
  mug: { size: [1092, 784], box: [52, 52, 668, 512] },
  glasses: { size: [832, 432], box: [70, 76, 666, 318] },
  pills: { size: [362, 532], box: [36, 36, 256, 474] },
  phone: { size: [502, 796], box: [50, 52, 380, 730] },
  clock: { size: [1426, 1330], box: [66, 66, 1166, 1166] },
  book: { size: [1426, 1030], box: [50, 46, 1304, 958] },
  drawing: { size: [994, 1192], box: [50, 44, 914, 1134] },
  daisy: { size: [1030, 978], box: [74, 62, 822, 810] },
} as const satisfies Record<string, { size: readonly [number, number]; box: readonly [number, number, number, number] }>;
export type KitName = keyof typeof KIT;
