# Third-party code and fonts in Purna Family

| What | Where | Licence |
|---|---|---|
| Component patterns from [shadcn/ui](https://ui.shadcn.com) (button, input, label, textarea, badge, card, alert, dialog, table, collapsible), written for Purna's tokens | `web/src/components/ui/` | MIT |
| [Radix UI](https://www.radix-ui.com) primitives, [lucide](https://lucide.dev) icons | npm dependencies | MIT / ISC |
| [three.js](https://threejs.org) for the 3D glasses view on `/play` and the headset view on `/xr` (WebXR) | npm dependency | MIT |
| [IWER](https://github.com/meta-quest/immersive-web-emulation-runtime), Meta's WebXR emulator, for the emulated Quest 3 in `e2e/xr.spec.ts` | dev dependency, tests only; never shipped | MIT |
| Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono by the Braille Institute of America, via `@fontsource-variable/atkinson-hyperlegible-next` and `@fontsource-variable/atkinson-hyperlegible-mono` (Latin and Latin Extended subsets) | bundled by Vite | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
| Mukta font by Ek Type, via `@fontsource/mukta` (Devanagari subset, weights 400 to 600) | bundled by Vite | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
