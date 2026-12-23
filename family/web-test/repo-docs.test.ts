// The Markdown files people read on GitHub: every file, picture and heading they point to is there.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), ".."), md = (dir: string) => readdirSync(join(root, dir)).filter((f) => f.endsWith(".md")).map((f) => join(dir, f));
const files = [...md("."), ...md("docs"), ...md("docs/brand"), "devpost/README.md", "family/versions/README.md", "family/THIRD_PARTY.md"];
/** The address GitHub gives a heading. */
const anchor = (h: string) => h.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
const headings = (file: string) => [...readFileSync(file, "utf8").matchAll(/^#{1,6} (.+)$/gm)].map((m) => anchor(m[1].replace(/[`*]|\[([^\]]+)\]\([^)]+\)/g, "$1")));

describe("the files people read on GitHub", () => {
  it.each(files)("%s points only to things that exist", (file) => {
    const text = readFileSync(join(root, file), "utf8").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "``");
    const links = [...text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g), ...text.matchAll(/(?:src|srcset|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const link of links) {
      if (/^(https?:|mailto:)/.test(link)) continue;
      const [path, id] = link.split("#"), to = path ? resolve(root, dirname(file), decodeURI(path)) : join(root, file);
      expect(existsSync(to), `${file} → ${link}`).toBe(true);
      if (id && to.endsWith(".md")) expect(headings(to), `${file} → ${link}`).toContain(id);
    }
  });
});
