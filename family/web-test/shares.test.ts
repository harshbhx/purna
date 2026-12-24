// CI shares the browser journeys out over several machines (.github/workflows/ci.yml). One that no share asks for would never run,
// and nobody would hear of it.
import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const ci = readFileSync("../.github/workflows/ci.yml", "utf8"), specs = readdirSync("e2e").filter((f) => f.endsWith(".spec.ts") && f !== "headsets.spec.ts");
const asked = [...ci.matchAll(/tests: "([^"]+)"/g)].map(([, line]) => {
  const files = line.replace(/--grep-invert '[^']*'/, "").split(" ").filter((w) => w && !w.startsWith("--")), without = /--grep-invert '([^']*)'/.exec(line)?.[1], shard = /--shard=(\d)\/(\d)/.exec(line);
  return { project: /--project=(\w+)/.exec(line)![1], of: line.replace(/--shard=\S+/, "").trim(), k: Number(shard?.[1] ?? 1), n: Number(shard?.[2] ?? 1), takes: specs.filter((f) => (files.length ? files.some((w) => new RegExp(w).test(f)) : true) && !(without && new RegExp(without).test(f))) };
});

it("gives every journey to one share, on a phone and on a desktop", () => {
  for (const project of ["phone", "desktop"]) {
    const groups = new Map(asked.filter((a) => a.project === project).map((a) => [a.of, a.takes]));
    expect([...groups.values()].flat().sort(), project).toEqual([...specs].sort());
  }
});
it("runs every part of what's dealt out in parts", () => {
  for (const of of new Set(asked.map((a) => a.of))) { const parts = asked.filter((a) => a.of === of); expect(parts.map((a) => a.k).sort(), of).toEqual(Array.from({ length: parts[0].n }, (_, i) => i + 1)); }
  expect(new Set(asked.map((a) => a.project))).toEqual(new Set(["phone", "desktop", "iphone", "ipad", "firefox"]));
  const headsets = /part: \[([\d, ]+)\]/.exec(ci)![1].split(", ");
  expect(ci).toContain(`--shard=\${{ matrix.part }}/${headsets.length}`);
});
