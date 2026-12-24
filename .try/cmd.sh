# 3
cd family
built=$(git log -1 --format=%h -- web src ../Assets/Scripts/Core scripts/pages.ts scripts/guides.ts vite.config.ts)
if [ ! -d dist ] || [ "$built" != "$(cat /tmp/built 2>/dev/null)" ]; then npx vite build --logLevel warn > "$OUT/build.txt" 2>&1; echo "built, exit $?"; echo "$built" > /tmp/built; fi
export NODE_NO_WARNINGS=1
WORKERS=3 SEED=$((LANE * 1000)) RUNS=400 STEPS=110 MINUTES=14 npx playwright test -c playwright.doors.config.ts crowd.spec.ts 2>&1 | grep -v "skipped\|^  -  "
