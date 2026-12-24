# unit.sh <test files...>: the web tests with the branch's code, and then the same tests against the code from before, to see them fail.
cd "$GITHUB_WORKSPACE"; rm -rf /tmp/tw; git worktree prune; git worktree add -q -f --detach /tmp/tw FETCH_HEAD && cp -al family/node_modules /tmp/tw/family/node_modules
cd /tmp/tw
echo "=== with the mend"; cd family; npx vitest run -c vitest.web.config.ts --maxWorkers=3 "$@" 2>&1 | grep -v "^$" | tail -${TAIL:-25} | cut -c1-240
if [ -n "$OLDREF" ]; then git fetch -q --depth 1 origin "$OLDREF" && (cd .. && git checkout -q FETCH_HEAD -- family/web/src Assets) && echo "=== with the code from before" && npx vitest run -c vitest.web.config.ts --maxWorkers=3 "$@" 2>&1 | grep -v "^$" | tail -${TAIL:-25} | cut -c1-240; fi
