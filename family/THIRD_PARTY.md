# Third-party code and fonts in Purna Family

| What | Where | Licence |
|---|---|---|
| [React Bits](https://reactbits.dev) components: BlurText, CountUp, Magnet, ShinyText, SpotlightCard, by David Haz | `web/src/components/reactbits/` (copied unchanged apart from a header; BlurText also swaps `motion.span` for `m.span` so motion can load lazily) | MIT with the Commons Clause (free to use in projects; the components themselves may not be sold) |
| Component patterns from [shadcn/ui](https://ui.shadcn.com) (button, input, label, textarea, badge, card, alert, dialog, table, collapsible), written for Purna's tokens | `web/src/components/ui/` | MIT |
| Effects in the style of [Aceternity UI](https://ui.aceternity.com) (lamp, spotlight, timeline, dot background), written for Purna | `web/src/components/aceternity/` | Original code; the visual ideas are credited to Aceternity UI |
| [Paper Shaders](https://github.com/paper-design/shaders) (`@paper-design/shaders-react`), the MeshGradient behind the hero and the closing band | npm dependency, bundled and loaded after the page paints (`web/src/components/purna/dusk-sky.tsx`) | Apache License 2.0 |
| The lamplit card (`glow-card.tsx`), the dusk sky's lamplight and grain, and the scrolling session story | `web/src/components/purna/` | Original code; the pointer-spotlight idea is credited to React Bits and Aceternity UI |
| [Radix UI](https://www.radix-ui.com) primitives, [motion](https://motion.dev), [lucide](https://lucide.dev) icons | npm dependencies | MIT / ISC |
| Fraunces font by Undercase Type, via `@fontsource-variable/fraunces` (soft axis) | bundled by Vite | SIL Open Font License 1.1 |
| Atkinson Hyperlegible Next font by the Braille Institute, via `@fontsource-variable/atkinson-hyperlegible-next` | bundled by Vite | SIL Open Font License 1.1 |
| Tiro Devanagari Hindi font by Tiro Typeworks, via `@fontsource/tiro-devanagari-hindi` (Devanagari subset) | bundled by Vite | SIL Open Font License 1.1 |
| Mukta font by Ek Type | `web/public/fonts/` | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
