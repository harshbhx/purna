# 1
cd "$GITHUB_WORKSPACE"
say() { echo "$(date +%T) $*"; }
engine() { # version kind script
  docker run --rm --network host --ipc=host -e PWV=$1 -e OUTDIR=/out -e PLAYWRIGHT_BROWSERS_PATH=/ms-playwright -e PAGES -e FULL -e DARK -e SIZES -v /tmp/pw:/pw:ro -v "$GITHUB_WORKSPACE/.try:/try:ro" -v "$OUT:/out" mcr.microsoft.com/playwright:v$1-focal timeout 700 node /try/$3 $2 2>&1 | sed "s/^/$1 $2: /" | cut -c1-300 | head -60
}
say "today's Chrome"; google-chrome --version
(cd family && PWPATH="$PWD/node_modules/playwright-core" OUTDIR="$OUT" node ../.try/pages.cjs chrome; PWPATH="$PWD/node_modules/playwright-core" OUTDIR="$OUT" node ../.try/round.cjs chrome) 2>&1 | cut -c1-300
now=$(ls -d "$OUT"/now*); say "reference $now"
for v in $IMAGES; do
  say "== $v"
  for k in chromium firefox webkit; do engine $v $k pages.cjs & done; wait
  for k in chromium firefox webkit; do engine $v $k round.cjs & done; wait
done
say "laid over today's"
sudo chown -R "$(id -u)" "$OUT"
for d in "$OUT"/*/; do [ "$d" != "$now/" ] && node .try/lay.cjs "$now" "$d" "$d/lay.json"; done
find "$OUT" -name '*.json.gz' -delete
mkdir -p "$OUT/sheets"
for f in $(cd "$OUT" && ls */ | grep -E '\.jpg$' | sort -u); do case $f in *full*) w=300;; *phone*) w=260;; *) w=460;; esac; python3 .try/sheet.py "$OUT" $f "$OUT/sheets/$f" $w > /dev/null; done
du -sh "$OUT"; say "done"
