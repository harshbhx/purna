import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const lens = (file: string) => fileURLToPath(new URL("./lens/" + file, import.meta.url));

// Coverage of the core logic: the plain TypeScript in Assets/Scripts/Core. The same files run in the Lens and in these tests.
// The Lens's other scripts run too (test/lens.test.ts), against a stand-in for Lens Studio in lens/studio.ts.
export default defineConfig({
  // In Lens Studio a script asks for the glasses' own modules with require(); here the stand-in answers instead of Node.
  plugins: [{ name: "lens-require", transform: (code, id) => (/\/Assets\/Scripts\//.test(id) ? { code: code.replace(/\brequire\(/g, "globalThis.require("), map: null } : undefined) }],
  resolve: {
    alias: [
      { find: /^SpectaclesInteractionKit\.lspkg\/.*$/, replacement: lens("studio.ts") },
      { find: /^Leaf\.lspkg\/.*$/, replacement: lens("leaf.ts") },
    ],
  },
  esbuild: { tsconfigRaw: { compilerOptions: { experimentalDecorators: true } } },
  test: {
    coverage: {
      provider: "v8",
      allowExternal: true,
      include: ["**/Scripts/Core/**/*.ts"],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 85 },
    },
  },
});
