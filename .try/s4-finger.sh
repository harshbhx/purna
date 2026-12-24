nohup appium --port 4723 --relaxed-security --session-override --log-level info --log "$RUNNER_TEMP/appium-server.log" > /dev/null 2>&1 &
sleep 6; time perl -e 'alarm shift; exec @ARGV' 420 node .try/warm.mjs; tail -c 1500 "$RUNNER_TEMP/appium-server.log" | cut -c1-240; uptime
