# build.sh: the site anew from what the branch has now, on the Mac itself, and served in place of the one before.
cd "$GITHUB_WORKSPACE" && git fetch -q origin try/iphone && git checkout -q FETCH_HEAD -- family Assets .try || exit 1
cd family && { [ -x node_modules/.bin/vite ] || npm ci --no-audit --no-fund > "$RUNNER_TEMP/npm-ci.log" 2>&1; } && rm -rf dist && npx vite build --logLevel error 2>&1 | tail -5 && rm -rf "$RUNNER_TEMP/after" && cp -Rc dist "$RUNNER_TEMP/after" && cd .. && bash .try/site.sh after && curl -s http://localhost:8799/api/v1/health
