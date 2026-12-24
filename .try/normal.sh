# 7
cd "$GITHUB_WORKSPACE/family"
npx vitest run -c vitest.web.config.ts web-test/hands.test.ts web-test/tab-comes-back.test.ts web-test/press.test.tsx web-test/arrive.test.ts web-test/theme.test.ts web-test/back.test.tsx web-test/play.test.tsx web-test/keep-rounds.test.tsx web-test/in-a-row.test.tsx web-test/first-screen.test.tsx 2>&1 | grep -v "✓" | tail -70
npx tsc --noEmit -p tsconfig.web.json 2>&1 | head -20
cd "$GITHUB_WORKSPACE"; bash .try/again.sh; . .try/open.sh
node scripts/droid/hands.mjs
