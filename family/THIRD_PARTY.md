# Third-party code and fonts in Purna Family

| What | Where | Licence |
|---|---|---|
| Component patterns from [shadcn/ui](https://ui.shadcn.com) (button, input, label, textarea, badge, card, alert, dialog, table, collapsible), written for Purna's tokens | `web/src/components/ui/` | MIT |
| [Radix UI](https://www.radix-ui.com) primitives, [lucide](https://lucide.dev) icons | npm dependencies | MIT / ISC |
| [uqr](https://github.com/unjs/uqr) by Anthony Fu, from Project Nayuki's QR Code generator: the square codes on the family's page, made in the browser | npm dependency | MIT |
| [three.js](https://threejs.org) for the headset view on `/xr` (WebXR) | npm dependency | MIT |
| [Jeeliz FaceFilter](https://github.com/jeeliz/jeelizFaceFilter) by WebAR.rocks: the face tracker for "Turn with your head" on `/play`, with its `NN_LIGHT_1` face model. Runs in the browser; loads only when switched on | npm dependency | Apache License 2.0 |
| [mdast-util-from-markdown](https://github.com/syntax-tree/mdast-util-from-markdown), [mdast-util-gfm-table](https://github.com/syntax-tree/mdast-util-gfm-table) and [micromark-extension-gfm-table](https://github.com/micromark/micromark-extension-gfm-table): they read the Markdown of the guides and the help pages | build only (`scripts/markdown.ts`); never shipped | MIT |
| [IWER](https://github.com/meta-quest/immersive-web-emulation-runtime), Meta's WebXR emulator (Copyright (c) Meta Platforms, Inc. and affiliates): the pretend headsets on `/look`, and in the tests of `/xr` | npm dependency; its `iwer/host` part comes with `/look` alone (`components/look/pretend.ts`), and brings [gl-matrix](https://glmatrix.net) (MIT) | MIT |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, the model that speaks (voices `af_heart`, `ef_dora`, `ff_siwis`, `pf_dora`, `hf_alpha`), run with [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT) | its recordings in `web/public/voice`; the model is never shipped | Apache License 2.0 |
| [Indic-TTS](https://github.com/AI4Bharat/Indic-TTS) by AI4Bharat, the Gujarati voice (FastPitch and HiFi-GAN, its female speaker) | its recordings in `web/public/voice/gu`; the model is never shipped. `scripts/voice/indic.py` is our own small program for it | MIT License |
| [Reading Room](https://polyhaven.com/a/reading_room), a photo of a room from Poly Haven, behind the pictures of the headset version, and the room on `/look` | `web/public/media/devices/own-wide` and `own-tall`, `web/public/media/look` | CC0 |
| [Lythwood Room](https://polyhaven.com/a/lythwood_room), a photo of a room from Poly Haven, behind the same round through cameras and through clear lenses | `web/public/media/devices/cameras` and `clear` | CC0 |
| [Gabarito](https://github.com/naipefoundry/gabarito) by the Gabarito Project Authors, via `@fontsource-variable/gabarito` (headlines, and the figures in running text) | bundled by Vite | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
| Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono by the Braille Institute of America, via `@fontsource-variable/atkinson-hyperlegible-next` and `@fontsource-variable/atkinson-hyperlegible-mono` (Latin and Latin Extended subsets) | bundled by Vite | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
| Mukta font by Ek Type, via `@fontsource/mukta` (Devanagari subset, weights 400 to 600; 700 and 800 as well in the pilot's Hindi papers) | bundled by Vite; in the PDFs | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |
| Mukta Vaani font by Ek Type, from `@fontsource/mukta-vaani` 5.3.1 (Gujarati subset, weights 400, 500, 600, 700 and 800): the site in Gujarati, the pilot's Gujarati papers, and a few names on `/pilot` | `web/src/fonts`, `scripts/papers/pilot/fonts`, in the PDFs, and `web/src/components/pilot/letters-gu.woff2`, cut from it | SIL Open Font License 1.1 (`web/public/fonts/OFL.txt`) |

## In the saved hackathon version only

`versions/hackathon`, served at `/hackathon`, is the site as it stood on 7 December 2026. It carries all of the above that existed then, and three things today's site no longer has:

| What | Licence |
|---|---|
| [React Bits](https://reactbits.dev) components: BlurText, CountUp, Magnet, ShinyText, SpotlightCard, by David Haz | MIT with the Commons Clause (free to use in projects; the components themselves may not be sold) |
| [motion](https://motion.dev) | MIT |
| Geist and Geist Mono fonts by Vercel, via `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` | SIL Open Font License 1.1 (`versions/hackathon/fonts/OFL.txt`) |
