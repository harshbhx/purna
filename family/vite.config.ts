// Builds the Purna Family web app (React + shadcn/ui + React Bits) into dist/, which the Worker serves.
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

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
  plugins: [react(), tailwindcss(), installers()],
  resolve: { alias: { "@": resolve(web, "src") } },
  build: {
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: true,
    modulePreload: { polyfill: false }, // no inline script, so the CSP can stay script-src 'self'
    rollupOptions: {
      input: {
        index: resolve(web, "index.html"),
        doctor: resolve(web, "doctor.html"),
        join: resolve(web, "join.html"),
        docs: resolve(web, "docs.html"),
        play: resolve(web, "play.html"),
        xr: resolve(web, "xr.html"),
        install: resolve(web, "install.html"),
        notfound: resolve(web, "404.html"),
      },
      // Named library chunks: the landing, dashboard and therapist pages share them from the browser cache.
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          if (/[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/.test(id)) return "motion";
          // three.js stays in its own chunk, fetched only when the 3D glasses view opens on /play.
          // The headset view's extras (the reflection room) only load on /xr.
          if (/[\\/]three[\\/]examples[\\/]/.test(id)) return "three-xr";
          if (/[\\/]three[\\/]/.test(id)) return "three";
          // The hero's sky shader loads after first paint, in its own chunk.
          if (id.includes("@radix-ui") || id.includes("@floating-ui") || id.includes("react-remove-scroll")) return "radix";
          return "vendor";
        },
      },
    },
  },
  server: { proxy: { "/api": "http://localhost:8787" }, fs: { allow: [resolve(__dirname, "..")] } },
});
