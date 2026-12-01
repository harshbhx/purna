#!/usr/bin/env bash
# Copies the film's fonts, footage and stills into public/ from the rest of the repo.
# Nothing here is new material: the footage is docs/proof (the Lens Studio Preview), the stills are
# docs/img/lens and devpost/gallery, and the fonts are the site's own (family/ must be installed).
set -euo pipefail
cd "$(dirname "$0")/.."
R=..
F=$R/family/node_modules
mkdir -p public/fonts public/img
cp $F/@fontsource-variable/fraunces/files/fraunces-latin-soft-normal.woff2 public/fonts/fraunces.woff2
cp $F/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2 public/fonts/atkinson.woff2
cp $F/@fontsource/tiro-devanagari-hindi/files/tiro-devanagari-hindi-devanagari-400-normal.woff2 public/fonts/tiro.woff2
# The patient's view from the Preview, rendered at 10 frames a second; blended up to 30 so a slow
# head turn doesn't step. No metadata, no sound.
ffmpeg -v error -y -i $R/docs/proof/videos/purna-patient-pov-v4.mp4 -map 0:v:0 -map_metadata -1 \
  -vf "minterpolate=fps=30:mi_mode=blend" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an public/lens.mp4
# Both views on one clock: the patient's and a person seen from the front (the Preview's stand-in avatar).
ffmpeg -v error -y -i $R/docs/proof/videos/purna-patient-and-family-pov-v4.mp4 -map 0:v:0 -map_metadata -1 \
  -vf "minterpolate=fps=30:mi_mode=blend" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an public/both.mp4
ffmpeg -v error -y -i $R/docs/proof/videos/purna-family-pov-v4.mp4 -map 0:v:0 -map_metadata -1 \
  -vf "minterpolate=fps=30:mi_mode=blend" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an public/front.mp4
for f in lit-table beam report-card neglect-strong; do cp $R/docs/img/lens/$f.jpg public/img/$f.jpg; done
cp $R/docs/img/lens/compare-family-vs-patient.png public/img/compare.png
cp $R/docs/img/lens/diya-closeups.png public/img/diyas.png
cp $R/devpost/gallery/03-family-on-a-phone.png public/img/family.png
cp $R/devpost/gallery/04-therapist-view.png public/img/therapist.png
echo "assets ready"
