#!/usr/bin/env bash
# Copies the film's fonts, footage and stills into public/ from the rest of the repo.
# Nothing here is new material: the footage is docs/proof (the Lens Studio Preview), the stills are
# docs/img/lens and devpost/gallery, and the fonts are the site's own (family/ must be installed).
# The table (scripts/plates.py) and the recording of the site (scripts/try.mjs) are made separately.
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
# One still of the glasses' view, for the circles in the task and "hard on purpose" scenes (6.0 s in).
ffmpeg -v error -y -ss 6 -i public/lens.mp4 -frames:v 1 public/img/lens-frame.png
cp $R/docs/img/lens/report-card.jpg public/img/report-card.jpg
cp $R/devpost/gallery/03-family-on-a-phone.png public/img/family.png
cp $R/devpost/gallery/04-therapist-view.png public/img/therapist.png
# Film grain: six frames of soft noise around mid-grey, laid over every frame of the film.
mkdir -p public/grain
ffmpeg -v error -y -f lavfi -i "color=c=gray:s=960x540:r=6,noise=alls=38:allf=t+u,gblur=sigma=0.7,format=gray" -frames:v 6 public/grain/g%d.png
for i in 1 2 3 4 5 6; do mv public/grain/g$i.png public/grain/g$((i-1)).png; done
echo "assets ready"
