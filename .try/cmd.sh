# 4
pkill -f workerd; pkill -f wrangler; sleep 1
cd family
built=$(git log -1 --format=%h -- web src ../Assets/Scripts/Core scripts/pages.ts scripts/guides.ts vite.config.ts)
if [ ! -d dist ] || [ "$built" != "$(cat /tmp/built 2>/dev/null)" ]; then npx vite build --logLevel warn > "$OUT/build.txt" 2>&1; echo "built, exit $?"; echo "$built" > /tmp/built; fi
export NODE_NO_WARNINGS=1 CI=
if [ "$LANE" = 1 ]; then
  (npx tsc --noEmit -p tsconfig.web.json; npx tsc --noEmit -p tsconfig.json) 2>&1 | head -30; echo "types done"
  npx vitest run test/api.test.ts test/cleanup.test.ts test/crypto.test.ts 2>&1 | grep -vE "^ *$|✓" | tail -60
  npx vitest run -c vitest.web.config.ts 2>&1 | grep -vE "✓|^ *$" | tail -260
  exit
fi
[ "$LANE" = 2 ] && WORKERS=3 npx playwright test -c playwright.doors.config.ts probes.spec.ts
WORKERS=3 SEED=$((LANE * 1000 + 500)) RUNS=400 STEPS=110 MINUTES=12 npx playwright test -c playwright.doors.config.ts crowd.spec.ts 2>&1 | grep -v "skipped\|^  -  "
