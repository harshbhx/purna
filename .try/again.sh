# The site from what the branch says now.
( cd "$GITHUB_WORKSPACE/family" && npx vite build --logLevel warn && pkill -f "wrangler dev"; sleep 1; setsid nohup npx wrangler dev --port 8799 --persist-to .tmp/droid --show-interactive-dev-session=false > "$RUNNER_TEMP/out/site2.log" 2>&1 & )
sleep 25; for i in $(seq 1 60); do curl -s -o /dev/null -f http://localhost:8799/api/v1/health && break; sleep 2; done; curl -s http://localhost:8799/api/v1/health; echo
