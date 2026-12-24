# 5
. .try/ready.sh
WORKERS=3 npx playwright test -c playwright.doors.config.ts probes.spec.ts
WORKERS=3 SEED=22000 RUNS=400 STEPS=110 MINUTES=8 npx playwright test -c playwright.doors.config.ts crowd.spec.ts 2>&1 | grep -v "skipped\|^  -  "
