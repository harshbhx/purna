# site.sh after|before: serves that build on port 8799, on the same database, as if the site had just been renewed.
W="$RUNNER_TEMP/w/node_modules/.bin/wrangler"; pkill -f "wrangler.*dev" ; pkill workerd; sleep 1
cd "$GITHUB_WORKSPACE/family" && "$W" d1 migrations apply purna --local --persist-to .tmp/s > "$RUNNER_TEMP/out/start/d1.log" 2>&1
rm -rf dist && cp -Rc "$RUNNER_TEMP/$1" dist
nohup "$W" dev --port 8799 --persist-to .tmp/s --show-interactive-dev-session=false > "$RUNNER_TEMP/out/start/site.log" 2>&1 &
for i in $(seq 1 60); do curl -s -o /dev/null --max-time 3 http://localhost:8799/api/v1/health && break; sleep 1; done
