# 3
adb reverse tcp:8799 tcp:8799
adb shell am force-stop com.android.chrome
adb shell "echo '_ --disable-fre --no-default-browser-check --no-first-run --remote-allow-origins=*' > /data/local/tmp/chrome-command-line"; adb shell chmod 644 /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb logcat -c
date +%T
timeout 60 adb shell am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d http://localhost:8799/xr
sleep 12; date +%T; adb exec-out screencap -p > "$OUT/first.png"
adb shell cat /proc/net/unix | grep -a devtools
adb forward tcp:9222 localabstract:chrome_devtools_remote
curl -s -m 8 http://127.0.0.1:9222/json/version; curl -s -m 8 http://127.0.0.1:9222/json | head -30
date +%T
cp .try/look2.mjs family/scripts/android/_look.mjs; cd family; OUT="$OUT" timeout 200 node scripts/android/_look.mjs
date +%T
adb logcat -d | grep -iE "arcore|webxr|chromium|cr_|FATAL|AndroidRuntime" | cut -c1-260 > "$OUT/logcat.txt"; tail -30 "$OUT/logcat.txt"
