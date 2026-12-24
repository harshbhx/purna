// The door on a bad day (docs/18-IF-SOMETHING-GOES-WRONG.md): SHUT is typed by hand in Cloudflare's dashboard, at night, maybe on a
// phone, which begins every word with a capital. So only "no", or nothing at all, leaves it open.
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { handleApi, type Env } from "../src/api";
import { paired } from "./helpers";

const ask = async (path: string, key: string, SHUT?: string) =>
  (await handleApi(new Request(`https://purna.tech/api/v1${path}`, { headers: { "cf-connecting-ip": "203.0.113.6", authorization: `Bearer ${key}` } }), { ...env, SHUT } as unknown as Env)).status;

it("is shut by whatever somebody types to shut it", async () => {
  const { key } = await paired();
  for (const word of ["yes", "Yes", "YES", " yes", "yes ", "\"yes\"", "y", "true", "shut"]) expect([word, await ask("/me", key, word), await ask("/health", key, word)]).toEqual([word, 503, 503]);
});
it("is open when it says no, or nothing", async () => {
  const { key } = await paired();
  for (const word of [undefined, "", "no", "No", "NO", " no "]) expect([word, await ask("/me", key, word), await ask("/health", key, word)]).toEqual([word, 200, 200]);
});
