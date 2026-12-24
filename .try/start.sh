# The built site and the real Worker with a database of its own, on port 8799.
set -e
mkdir -p "$RUNNER_TEMP/out/start"
cd family
npm ci > "$RUNNER_TEMP/out/start/npm.log" 2>&1
npx vite build --logLevel warn > "$RUNNER_TEMP/out/start/build.log" 2>&1
npx wrangler d1 migrations apply purna --local --persist-to .tmp/walk > "$RUNNER_TEMP/out/start/d1.log" 2>&1
nohup npx wrangler dev --port 8799 --persist-to .tmp/walk --show-interactive-dev-session=false > "$RUNNER_TEMP/out/start/site.log" 2>&1 &
for i in $(seq 60); do sleep 1; curl -s -m 2 -o /dev/null http://localhost:8799/api/v1/health && echo "up after $i s" && exit 0; done
echo "the server did not start"; tail -20 "$RUNNER_TEMP/out/start/site.log"; exit 1
