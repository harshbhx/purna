// Bundles one of truth's scripts for node, with the pages in it. A portal draws in its place, so that a printed page is HTML too.
import { build } from "../family/node_modules/esbuild/lib/main.js";
import { resolve } from "node:path";
const [entry, out] = process.argv.slice(2), root = resolve(import.meta.dirname, "../family");
await build({
  entryPoints: [entry], outfile: out, bundle: true, platform: "node", format: "cjs", jsx: "automatic", logLevel: "warning", absWorkingDir: root,
  alias: { "@": resolve(root, "web/src") }, nodePaths: [resolve(root, "node_modules")],
  loader: { ".css": "empty", ".mp3": "empty", ".wav": "empty", ".png": "empty", ".svg": "empty", ".woff2": "empty", ".webp": "empty", ".avif": "empty", ".md": "text" },
  define: { "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.BASE_URL": '"/"', "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "portal", setup(b) {
    b.onResolve({ filter: /^react-dom$/ }, (a) => (a.importer.includes("react-dom") || a.namespace === "portal" ? undefined : { path: "react-dom", namespace: "portal" }));
    b.onLoad({ filter: /.*/, namespace: "portal" }, () => ({ contents: `const real = require(${JSON.stringify(resolve(root, "node_modules/react-dom/index.js"))}); module.exports = { ...real, createPortal: (c) => c };`, loader: "js", resolveDir: root }));
  } }],
});
