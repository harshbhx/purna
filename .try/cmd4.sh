# 5
. .try/ready.sh
WORKERS=3 SEED=43000 RUNS=400 STEPS=110 MINUTES=14 npx playwright test -c playwright.doors.config.ts crowd.spec.ts 2>&1 | grep -v "skipped\|^  -  "
