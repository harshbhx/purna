# 1
adb devices; adb root; sleep 2; adb wait-for-device; adb shell id
for p in $(adb shell pm path com.android.chrome | tr -d '\r' | sed 's/package://'); do echo "$p"; adb pull "$p" /tmp/c.apk > /dev/null 2>&1; unzip -l /tmp/c.apk | grep -E "lib/|\.so" | awk '{print $1, $4}' | head -30; done
adb shell dumpsys package com.android.chrome | grep -E "versionName|versionCode|primaryCpuAbi"
adb shell pm list packages | grep -E "trichrome|webview|ar.core|vending|gms"
adb shell dumpsys package com.google.ar.core | grep -E "versionName|versionCode|primaryCpuAbi|granted=" | head
adb shell dumpsys media.camera | grep -E "Number of camera|Camera ID|== Camera|Facing|acing" | head -20
adb shell wm size; adb shell wm density
ls -l "$ANDROID_HOME/emulator/resources/macros"; adb emu help | head -60; adb emu automation help; adb emu physics help
adb exec-out screencap -p > "$OUT/home.png"; ls -l "$OUT"
curl -sI http://127.0.0.1:8799/xr | head -20; tail -5 "$RUNNER_TEMP/out/start/"*.log
