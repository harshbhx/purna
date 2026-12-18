# Third-party code and fonts in Purna Family

| What | Where | Licence |
|---|---|---|
| [React Bits](https://reactbits.dev) components: BlurText, CountUp, Magnet, ShinyText, SpotlightCard, by David Haz | `web/src/components/reactbits/` (copied unchanged apart from a header; BlurText also swaps `motion.span` for `m.span` so motion can load lazily) | MIT with the Commons Clause (free to use in projects; the components themselves may not be sold) |
| Component patterns from [shadcn/ui](https://ui.shadcn.com) (button, input, label, textarea, badge, card, alert, dialog, table, collapsible), written for Purna's tokens | `web/src/components/ui/` | MIT |
| Effects in the style of [Aceternity UI](https://ui.aceternity.com) (lamp, spotlight, timeline, dot background), written for Purna | `web/src/components/aceternity/` | Original code; the visual ideas are credited to Aceternity UI |
| The lamplit card (`glow-card.tsx`), the evening sky (`dusk-sky.tsx`, CSS gradients) and the scrolling session story | `web/src/components/purna/` | Original code; the pointer-spotlight idea is credited to React Bits and Aceternity UI |
| [Radix UI](https://www.radix-ui.com) primitives, [motion](https://motion.dev), [lucide](https://lucide.dev) icons | npm dependencies | MIT / ISC |
| [three.js](https://threejs.org) for the 3D glasses view on `/play` and the headset view on `/xr` (WebXR) | npm dependency | MIT |
| [IWER](https://github.com/meta-quest/immersive-web-emulation-runtime), Meta's WebXR emulator, for the emulated Quest 3 in `e2e/xr.spec.ts` | dev dependency, tests only; never shipped | MIT |
| Geist and Geist Mono fonts by Vercel, via `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` (Latin subset) | bundled by Vite | SIL Open Font License 1.1 |
| Mukta font by Ek Type, via `@fontsource/mukta` (Devanagari subset, weights 400 to 600) | bundled by Vite | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
