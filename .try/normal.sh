# 11
bash .try/again.sh; . .try/open.sh
node scripts/droid/closed.mjs
node scripts/droid/links.mjs
node scripts/droid/side.mjs
adb emu kill; sleep 3
npx tsc --noEmit -p tsconfig.json; npx tsc --noEmit -p tsconfig.web.json; npx tsc --noEmit -p tsconfig.node.json
npx vitest run -c vitest.web.config.ts 2>&1 | grep -E "×|FAIL|Error:|Test Files|Tests " | head -40
E2E_PORT=8811 npx playwright test e2e/play.spec.ts e2e/keyboard.spec.ts e2e/covered.spec.ts e2e/family.spec.ts e2e/offline.spec.ts e2e/resilience.spec.ts e2e/update.spec.ts --project=phone --reporter=list 2>&1 | grep -vE "^\s*$" | tail -90 | cut -c1-260
