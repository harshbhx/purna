# 6
cd "$GITHUB_WORKSPACE/family"
npx vitest run -c vitest.web.config.ts web-test/hands.test.ts 2>&1 | tail -60
