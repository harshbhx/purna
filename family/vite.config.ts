// Builds the Purna Family web app (React + shadcn/ui + React Bits) into dist/, which the Worker serves.
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const web = resolve(__dirname, "web");

export default defineConfig({
  root: web,
  plugins: [react(), tailwindcss()],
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
        notfound: resolve(web, "404.html"),
      },
      // Named library chunks: the landing, dashboard and therapist pages share them from the browser cache.
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          if (/[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/.test(id)) return "motion";
          // three.js stays in its own chunk, fetched only when the 3D glasses view opens on /play.
          if (/[\\/]three[\\/]/.test(id)) return "three";
          // The hero's sky shader loads after first paint, in its own chunk.
          if (id.includes("@paper-design")) return "sky";
          if (id.includes("@radix-ui") || id.includes("@floating-ui") || id.includes("react-remove-scroll")) return "radix";
          return "vendor";
        },
      },
    },
  },
  server: { proxy: { "/api": "http://localhost:8787" }, fs: { allow: [resolve(__dirname, "..")] } },
});
