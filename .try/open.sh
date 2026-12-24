# What every script needs before it begins.
cd "$GITHUB_WORKSPACE/family"
for i in $(seq 1 200); do curl -s -o /dev/null -f http://localhost:8799/api/v1/health && break; sleep 2; done
curl -s http://localhost:8799/api/v1/health; echo; tail -3 "$RUNNER_TEMP/out/start/site.log"
adb root > /dev/null 2>&1; adb wait-for-device
