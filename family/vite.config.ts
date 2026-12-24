// Builds the Purna Family web app (React + shadcn/ui + React Bits) into dist/, which the Worker serves.
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { addresses, guides } from "./scripts/guides";
import { inOwn, languages } from "./scripts/languages";
import { offline } from "./scripts/offline";
import { OLDEST, oldBrowsers } from "./scripts/old-browsers";
import { older } from "./scripts/older";
import { site } from "./scripts/site";
import { stamp } from "./scripts/stamp";
import { testsFirst } from "./scripts/tests-first";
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
  // On Cloudflare the tests come first. Then, in this order: the public pages, then the guides and the help pages, two pages in Hindi and
  // Gujarati, then the saved versions, which list every finished page, then what a round needs without the internet, which reads the
  // finished files, and last the files of the builds before.
  plugins: [testsFirst(), react(), tailwindcss(), installers(), stamp(), site(() => [...inOwn(), ...addresses()]), ...guides(), languages(), versions(), offline(), older()],
  resolve: { alias: { "@": resolve(web, "src") } },
  css: { postcss: { plugins: [oldBrowsers()] } },
  build: {
    target: OLDEST,
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: true,
    modulePreload: { polyfill: false }, // no inline script, so the CSP can stay script-src 'self'
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined), // nor a font inside the styles, however small: font-src is 'self' too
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
        results: resolve(web, "results.html"),
        pilot: resolve(web, "pilot.html"),
        trust: resolve(web, "trust.html"),
        partners: resolve(web, "partners.html"),
        paper: resolve(web, "paper.html"),
        testers: resolve(web, "testers.html"),
        family: resolve(web, "family.html"),
        doctor: resolve(web, "doctor.html"),
        join: resolve(web, "join.html"),
        guides: resolve(web, "guides.html"),
        docs: resolve(web, "docs.html"),
        play: resolve(web, "play.html"),
        xr: resolve(web, "xr.html"),
        look: resolve(web, "look.html"),
        along: resolve(web, "along.html"),
        words: resolve(web, "words.html"),
        install: resolve(web, "install.html"),
        notfound: resolve(web, "404.html"),
        offline: resolve(web, "offline.html"),
      },
      // Named library chunks, shared by every page from the browser cache.
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          // The face tracker stays with the one page that asks for it, and only loads once it's switched on.
          if (/[\\/]facefilter[\\/]/.test(id)) return undefined;
          // So does the pretend headset, with /look.
          if (/[\\/](iwer|gl-matrix)[\\/]/.test(id)) return undefined;
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          // three.js stays in its own chunk, fetched only when the 3D glasses view opens on /play.
          // The headset view's extras (the reflection room) only load on /xr.
          if (/[\\/]three[\\/]examples[\\/]/.test(id)) return "three-xr";
          if (/[\\/]three[\\/]/.test(id)) return "three";
          if (id.includes("@radix-ui") || id.includes("@floating-ui") || id.includes("react-remove-scroll")) return "radix";
          return "vendor";
        },
      },
    },
  },
  server: { proxy: { "/api": { target: "http://localhost:8787", ws: true } }, fs: { allow: [resolve(__dirname, "..")] } },
});
