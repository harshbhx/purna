# 12
( cd family && npx vite build --logLevel error > /dev/null 2>&1; E2E_PORT=8811 npx playwright test e2e/play.spec.ts -g "on a phone a press counts|Android has closed|Back undoes|live table answers" --project=phone --reporter=list 2>&1 | grep -E "✓|✘|passed|failed|Error|Received|>" | head -30 | cut -c1-220
  npx tsc --noEmit -p tsconfig.web.json; npx tsc --noEmit -p tsconfig.node.json; npx vitest run -c vitest.web.config.ts 2>&1 | grep -E "×|FAIL|Test Files|Tests " | head -20 )
bash .try/phone.sh swangle; bash .try/again.sh; . .try/open.sh
node scripts/droid/talk.mjs
# stop
