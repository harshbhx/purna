// A page that's kept on this device and nowhere else: whether this browser has one, and whose it is. What it holds, and how
// it answers, is in lib/on-device.ts, which loads once it's needed.

/** What stands where a page's key would. It's too short to be one, so no link can carry it here or away. */
export const HERE = "this-device-only";
/** The page's own entry in this browser's storage. Each of its rounds has another, whose name begins with this one. */
export const PAGE = "purna.own";

/** The name on this browser's own page, or null when it has none. */
export function ownName(): string | null {
  try { const v = JSON.parse(localStorage.getItem(PAGE) ?? "null") as { name?: unknown } | null; return typeof v?.name === "string" ? v.name : null; } catch { return null; }
}
