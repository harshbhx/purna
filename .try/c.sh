# 6
cd "$GITHUB_WORKSPACE" && rm -rf /tmp/tw; git worktree prune; git worktree add -q -f --detach /tmp/tw FETCH_HEAD && cp -al family/node_modules /tmp/tw/family/node_modules
cd /tmp/tw/tools && npm ci --no-audit --no-fund > /dev/null 2>&1; npm run typecheck 2>&1 | tail -5; npm test 2>&1 | grep -v "^$" | grep -v "✓\||" | tail -30 | cut -c1-220; npm run chart > /dev/null 2>&1; cd .. && git status --short | head
cd family && npx tsc --noEmit -p tsconfig.web.json 2>&1 | head -20; npx vitest run -c vitest.web.config.ts --maxWorkers=4 2>&1 | grep -v "^$" | grep -v "✓" | tail -60 | cut -c1-240
