// Builds the Purna Family web app (React + shadcn/ui + React Bits) into dist/, which the Worker serves.
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { site } from "./scripts/site";
import { versions } from "./scripts/versions";

const web = resolve(__dirname, "web");

// The one-line installers are served from this site (purna.byharsh.cv/install.sh and /install.ps1). The master
// copies are setup.sh and setup.ps1 at the repo root; the build copies them byte for byte, so there is one source.
const INSTALLERS: Array<[string, string]> = [["setup.sh", "install.sh"], ["setup.ps1", "install.ps1"]];
function installers(): Plugin {
  return {
    name: "purna-installers",
    generateBundle() {
      for (const [from, to] of INSTALLERS) this.emitFile({ type: "asset", fileName: to, source: readFileSync(resolve(__dirname, "..", from)) });
    },
  };
}

export default defineConfig({
  root: web,
  plugins: [react(), tailwindcss(), installers(), site(), versions()],
  resolve: { alias: { "@": resolve(web, "src") } },
  build: {
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: true,
    modulePreload: { polyfill: false }, // no inline script, so the CSP can stay script-src 'self'
    rollupOptions: {
      input: {
        index: resolve(web, "index.html"),
        families: resolve(web, "for-families.html"),
        therapists: resolve(web, "for-therapists.html"),
        science: resolve(web, "science.html"),
        devices: resolve(web, "devices.html"),
        about: resolve(web, "about.html"),
        updates: resolve(web, "updates.html"),
        brand: resolve(web, "brand.html"),
        family: resolve(web, "family.html"),
        doctor: resolve(web, "doctor.html"),
        join: resolve(web, "join.html"),
        docs: resolve(web, "docs.html"),
        play: resolve(web, "play.html"),
        xr: resolve(web, "xr.html"),
        install: resolve(web, "install.html"),
        notfound: resolve(web, "404.html"),
      },
      // Named library chunks, shared by every page from the browser cache.
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          // The face tracker stays with the one page that asks for it, and only loads once it's switched on.
          if (/[\\/]facefilter[\\/]/.test(id)) return undefined;
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          // three.js stays in its own chunk, fetched only when the 3D glasses view opens on /play.
          // The headset view's extras (the reflection room) only load on /xr.
          if (/[\\/]three[\\/]examples[\\/]/.test(id)) return "three-xr";
          if (/[\\/]three[\\/]/.test(id)) return "three";
          if (id.includes("@radix-ui") || id.includes("@floating-ui") || id.includes("react-remove-scroll")) return "radix";
          // Markdown is only for the help pages.
          if (/[\\/](react-markdown|remark-[^\\/]+|rehype-[^\\/]+|micromark[^\\/]*|mdast-[^\\/]+|hast-[^\\/]+|unist-[^\\/]+|unified|vfile[^\\/]*|property-information|html-url-attributes|character-entities[^\\/]*|decode-named-character-reference|space-separated-tokens|comma-separated-tokens|devlop|trough|bail|ccount|longest-streak|markdown-table|zwitch|escape-string-regexp|estree-util-is-identifier-name|inline-style-parser|style-to-object|style-to-js|trim-lines|is-plain-obj|extend|debug|ms)[\\/]/.test(id)) return "markdown";
          return "vendor";
        },
      },
    },
  },
  server: { proxy: { "/api": "http://localhost:8787" }, fs: { allow: [resolve(__dirname, "..")] } },
});
