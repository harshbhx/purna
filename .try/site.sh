# The site from this branch, with a fresh local database, on port 8799. Run again with "again" to build it anew.
cd "$GITHUB_WORKSPACE/family" || exit 1
if [ "$1" = again ]; then npx vite build --logLevel warn; exit; fi
npm ci > /dev/null 2>&1 && npx vite build --logLevel warn && npx wrangler d1 migrations apply purna --local --persist-to .tmp/droid > /dev/null 2>&1
exec npx wrangler dev --port 8799 --persist-to .tmp/droid --show-interactive-dev-session=false
