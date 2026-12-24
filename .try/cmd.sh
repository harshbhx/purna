# 2
cat "$RUNNER_TEMP/udid"; xcrun simctl list devices | grep -iE "bench|Booted"
tail -c 5000 "$RUNNER_TEMP/appium-server.log" | cut -c1-400
A="$RUNNER_TEMP/wda/WebDriverAgentRunner-Runner.app"; plutil -p "$A/Info.plist" | grep -iE "CFBundleIdentifier|MinimumOS|DTPlatformVersion"
time xcrun simctl install "$UDID" "$A"
xcrun simctl terminate "$UDID" com.facebook.WebDriverAgentRunner.xctrunner 2>/dev/null
time xcrun simctl launch "$UDID" com.facebook.WebDriverAgentRunner.xctrunner
for i in $(seq 1 40); do curl -s --max-time 5 http://localhost:8100/status && break; sleep 2; done
xcrun simctl io "$UDID" screenshot "$OUT/now.png"; sips -s format jpeg -Z 900 "$OUT/now.png" --out "$OUT/now.jpg" >/dev/null; rm -f "$OUT/now.png"
xcrun simctl spawn "$UDID" log show --last 2m --predicate 'process CONTAINS "WebDriverAgent"' --style compact 2>/dev/null | tail -30 | cut -c1-300
top -l 1 -n 12 -o cpu | tail -14
