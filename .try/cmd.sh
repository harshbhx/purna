# 2
R="$GITHUB_WORKSPACE"; adb reverse tcp:8799 tcp:8799
adb shell am force-stop com.android.chrome
adb shell "echo '_ --disable-fre --no-default-browser-check --no-first-run --remote-allow-origins=*' > /data/local/tmp/chrome-command-line"; adb shell chmod 644 /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb logcat -c
adb shell am start -W -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d http://localhost:8799/xr
sleep 6; adb forward tcp:9222 localabstract:chrome_devtools_remote
curl -s http://127.0.0.1:9222/json/version; curl -s http://127.0.0.1:9222/json | head -30
cp .try/look2.mjs family/scripts/android/_look.mjs; cd family; OUT="$OUT" node scripts/android/_look.mjs
adb logcat -d | grep -iE "arcore|webxr|chromium|cr_" | tail -60 | cut -c1-260 > "$OUT/logcat.txt"; tail -30 "$OUT/logcat.txt"
