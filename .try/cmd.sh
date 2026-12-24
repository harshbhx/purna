# 11
cd "$GITHUB_WORKSPACE"; export PAGES="/ /for-families /for-therapists /science /results /pilot /trust /partners /paper /guides /docs/safety /install /look /join /play /family#demo /doctor /doctor#demo" FULL="/"
say() { echo "$(date +%T) $*"; }
PW="$PWD/family/node_modules/playwright-core"
engine() { # version kind script [port] [folder]
  docker run --rm --network host --ipc=host -e PWV=$1 -e OUTDIR=/out${5:+/$5} -e SITE=http://localhost:${4:-8799} -e PLAYWRIGHT_BROWSERS_PATH=/ms-playwright -e PAGES -e FULL -e DARK -e SIZES -e GLARGS -e TAG -v /tmp/pw:/pw:ro -v "$GITHUB_WORKSPACE/.try:/try:ro" -v "$OUT:/out" mcr.microsoft.com/playwright:v$1-focal timeout ${T:-700} node /try/$3 $2 2>&1 | sed "s/^/$1 $2: /" | cut -c1-330 | head -60
}
send() { up="$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/upload-artifact/v4)/dist/upload/index.js"; env "INPUT_NAME=$1" "INPUT_PATH=$2" "INPUT_IF-NO-FILES-FOUND=warn" "INPUT_RETENTION-DAYS=1" "INPUT_COMPRESSION-LEVEL=6" "INPUT_OVERWRITE=true" "INPUT_INCLUDE-HIDDEN-FILES=false" node "$up" 2>&1 | tail -1; }
now() { (cd family && PWPATH="$PW" OUTDIR="$OUT${3:+/$3}" SITE=http://localhost:${2:-8799} node ../.try/$1 chrome) 2>&1 | cut -c1-300; }
if [ $JOB = c ]; then
  (cd family && git apply ../.try/scene.patch && npx vite build --logLevel error --outDir ../distB > /dev/null 2>&1; git checkout -q -- web/src/components/purna/table/scene.ts); ls -d family/distB distB 2>/dev/null
  B=$(ls -d family/distB distB 2>/dev/null | head -1); (setsid node .try/serve.cjs "$B" 8798 > /dev/null 2>&1 &)
  now table.cjs 8799 one; now table.cjs 8798 own
  for f in "" "--use-gl=egl" "--use-angle=gl" "--use-angle=vulkan" "--use-angle=swiftshader"; do t="cr115$(echo "$f" | tr -dc 'a-z')"; export GLARGS="$f" TAG="$t"; T=200 engine 1.36.2 chromium table.cjs 8799 one; T=200 engine 1.36.2 chromium table.cjs 8798 own; done; unset TAG GLARGS
  # The same browser with this machine's own Mesa instead of its software drawing.
  id=$(docker create mcr.microsoft.com/playwright:v1.36.2-focal); docker cp $id:/ms-playwright /tmp/ms115 > /dev/null; docker rm $id > /dev/null; sudo apt-get install -y -q libegl1 libgl1-mesa-dri libgles2 xvfb > /dev/null 2>&1
  exe=$(ls /tmp/ms115/chromium-*/chrome-linux/chrome); for f in "--use-angle=gl-egl" "--use-gl=egl"; do t="mesa115$(echo "$f" | tr -dc 'a-z')"; for w in "8799 one" "8798 own"; do set -- $w; PWPATH=/tmp/pw/1.36.2/node_modules/playwright-core EXE=$exe GLARGS="$f" TAG=$t OUTDIR="$OUT/$2" SITE=http://localhost:$1 timeout 200 xvfb-run -a node .try/table.cjs chromium 2>&1 | cut -c1-300; done; done
  sudo chown -R "$(id -u)" "$OUT"; for n in table-phone-1 table-phone-2 table-laptop-1 table-laptop-2; do for w in one own; do python3 .try/sheet.py "$OUT/$w" $n.jpg "$OUT/$w-$n.jpg" $(case $n in *phone*) echo 260;; *) echo 460;; esac); done; done
  send first-c "$OUT"
  for k in chromium firefox webkit; do engine 1.36.2 $k round.cjs & done; wait
else
  if [ $JOB = b ]; then
    # Nothing may have changed in today's Chrome: the build from before beside this one.
    git fetch -q origin feat/ten-minutes; base=$(git rev-parse HEAD~0); git worktree add -q /tmp/before "$(cat .try/base)" 2>&1 | tail -1; ln -s "$PWD/family/node_modules" /tmp/before/family/node_modules
    (cd /tmp/before/family && npx vite build --logLevel error > /dev/null 2>&1); (setsid node .try/serve.cjs /tmp/before/family/dist 8797 > /dev/null 2>&1 &); (setsid node .try/serve.cjs "$PWD/family/dist" 8796 > /dev/null 2>&1 &); sleep 1
    now pages.cjs 8797 was; now pages.cjs 8796 is; echo "today's Chrome, before and after:"; node .try/lay.cjs "$OUT"/was/now* "$OUT"/is/now* "$OUT/same.json"
    (export DARK=1; now pages.cjs 8797 wasdark; now pages.cjs 8796 isdark); node .try/lay.cjs "$OUT"/wasdark/now* "$OUT"/isdark/now* "$OUT/samedark.json"
    ls -la /tmp/before/family/dist/assets/*.css family/dist/assets/*.css | awk '{print $5, $9}' > "$OUT/sizes.txt"; for d in /tmp/before/family/dist family/dist; do for f in $d/assets/styles-*.css $d/assets/doctor-*.css $d/assets/results-*.css $d/theme.js; do echo "$(gzip -9c $f | wc -c) gz $f"; done; cat $d/assets/*.js | wc -c; done >> "$OUT/sizes.txt"
  fi
  now pages.cjs; r=$(ls -d "$OUT"/now*)
  for v in $IMAGES; do
    case $v in 1.14.1|1.10.0) for k in chromium firefox webkit; do T=150 engine $v $k kind.cjs & done; wait; continue;; esac
    for k in chromium firefox webkit; do engine $v $k pages.cjs & done; wait; send part-$JOB "$OUT"
    for k in chromium firefox webkit; do engine $v $k round.cjs & done; wait
  done
  sudo chown -R "$(id -u)" "$OUT"
  for d in "$OUT"/*/; do case $d in *now*|*/was*|*/is*) ;; *) ls $d/*.json.gz > /dev/null 2>&1 && node .try/lay.cjs "$r" "$d" "$d/lay.json";; esac; done
fi
find "$OUT" -name '*.json.gz' -delete; du -sh "$OUT"; say "done"
