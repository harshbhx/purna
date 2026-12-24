// The addresses Purna answers on. Each of them is somebody's page, a link that was sent, or a Lens on somebody's glasses, and a deploy
// takes off every one that isn't in wrangler.toml.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { SITE } from "@/lib/facts";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const addresses = [...read("wrangler.toml").matchAll(/pattern = "([^"]+)", custom_domain = true/g)].map((m) => m[1]!);

it("the address on every page is one of them, and none that people already have is gone", () => {
  expect(addresses).toContain(new URL(SITE).hostname);
  expect(addresses).toEqual(expect.arrayContaining(["purna.byharsh.cv", "purna.tech", "www.purna.tech", "purna.dualmindlab.tech"]));
});
it("a round can be watched along at each: older Safaris open that line only to an address that's named", () => {
  const lines = /connect-src ([^;]+)/.exec(read("web/public/_headers"))![1]!.split(" ");
  // www sends people on before anything is opened (web/public/theme.js).
  for (const a of addresses.filter((a) => !a.startsWith("www."))) expect(lines).toContain(`wss://${a}`);
});
it("nobody can add a script on the way to a page with a key in its address, or with somebody's rounds on it", () => {
  const rules = read("web/public/_headers");
  for (const page of ["/join", "/doctor", "/family", "/along"]) expect(new RegExp(`^${page}\\n  Cache-Control: (.+)$`, "m").exec(rules)?.[1], page).toMatch(/\bno-transform$/);
});
