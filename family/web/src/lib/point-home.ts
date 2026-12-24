// In Safari, where an app on the home screen can't see what the browser has: names the address such an app will open with, so that it
// opens the page this device has (lib/home-app.ts). Safari reads it from the page's manifest at the moment somebody adds the app. So the
// manifest is written here, in the page, with the key in it, and changes back the moment the key goes. Nothing is asked of a server.
import { getKey, KEY_TOLD } from "./api";
import { asApp } from "./home-app";
import { HERE } from "./own";

type Manifest = Record<string, unknown> & { icons?: { src: string }[] };
/** The usual manifest, with this key in the address it opens. Written into the page it has no address of its own, so every one in it is
 *  whole. What only a shop window needs stays behind. */
export function manifestWith({ shortcuts: _, screenshots: __, ...m }: Manifest, base: string, key: string): Manifest {
  const whole = (path: unknown) => new URL(String(path ?? "/"), base).href;
  return { ...m, id: whole(m.id), scope: whole(m.scope), start_url: `${whole(m.start_url)}#home=${key}`, icons: m.icons?.map((i) => ({ ...i, src: whole(i.src) })) };
}

let usual = "", turn = 0;
async function point(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]'), key = getKey(), mine = ++turn;
  if (!link) return;
  usual ||= link.href;
  link.href = usual;
  if (!key || key === HERE || asApp()) return;
  const m = (await (await fetch(usual)).json()) as Manifest;
  if (mine === turn) link.href = `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifestWith(m, usual, key)))}`;
}
/** From now on, for as long as this page is open. */
export function pointHome(): void {
  const again = () => void point().catch(() => { /* the usual one: the app says how to bring the page into it */ });
  again();
  for (const told of [KEY_TOLD, "storage", "pageshow"]) window.addEventListener(told, again);
}
