// Which thing on the table somebody means when they point at it from afar. A hand held low sends its ray over nearer things on
// the way to the one it's aimed at, so the first one the ray meets often isn't it: the one whose middle it passes closest to, as
// the ray sees it, is. A lamp nobody meant would light, or count as a mistake. The glasses and the headset's page both ask here.

export interface Spot { readonly x: number; readonly y: number; readonly z: number }

/** How far along a ray (from `o`, one unit long in `d`) it meets a ball, or -1. */
export function meetsBall(o: Spot, d: Spot, x: number, y: number, z: number, r: number): number {
  const ax = x - o.x, ay = y - o.y, az = z - o.z, along = ax * d.x + ay * d.y + az * d.z;
  const off = ax * ax + ay * ay + az * az - along * along, room = r * r - off;
  return room < 0 || along < 0 ? -1 : Math.max(0, along - Math.sqrt(room));
}

/** How far to the side of a ray a point lies, as the ray sees it: the width of the gap over the way there. */
export function aside(o: Spot, d: Spot, x: number, y: number, z: number): number {
  const ax = x - o.x, ay = y - o.y, az = z - o.z, along = ax * d.x + ay * d.y + az * d.z;
  return along <= 0 ? Infinity : Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - along * along)) / along;
}

/** Goes through the things one by one and keeps the one that's meant. Nothing is made anew, so it can be asked every frame. */
export class Meant {
  /** Its name, or empty when the ray meets nothing. */
  id = "";
  /** How far along the ray it's met. */
  far = Infinity;
  private best = Infinity;
  again() { this.id = ""; this.far = this.best = Infinity; }
  try(id: string, o: Spot, d: Spot, x: number, y: number, z: number, r: number) {
    const far = meetsBall(o, d, x, y, z, r);
    if (far < 0) return;
    const off = aside(o, d, x, y, z);
    if (off < this.best) { this.best = off; this.id = id; this.far = far; }
  }
}
