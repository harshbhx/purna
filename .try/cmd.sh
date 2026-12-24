# 2
cd family
built=$(git log -1 --format=%h -- web src ../Assets/Scripts/Core scripts/pages.ts scripts/guides.ts vite.config.ts)
if [ ! -d dist ] || [ "$built" != "$(cat /tmp/built 2>/dev/null)" ]; then npx vite build --logLevel warn > "$OUT/build.txt" 2>&1; echo "built, exit $?"; echo "$built" > /tmp/built; fi
export NODE_NO_WARNINGS=1 WORKERS=3
npx playwright test -c playwright.doors.config.ts probes.spec.ts --shard="$LANE/4"
WORKERS=2 SEED=$((LANE * 100)) RUNS=4 STEPS=70 MINUTES=6 npx playwright test -c playwright.doors.config.ts crowd.spec.ts
