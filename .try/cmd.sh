# 1
node .try/a.mjs
tail -c 3000 "$RUNNER_TEMP/appium-server.log" > "$OUT/appium-tail.txt"
