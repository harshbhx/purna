# 1
. .try/open.sh
adb shell getprop ro.build.version.release; adb shell pm list packages | grep -iE "chrome|webview|trichrome|talkback|marvin|accessib|tts|vending|messag|dialer|gms|print|docs" | sort
adb shell dumpsys package com.android.chrome | grep -E "versionName|versionCode" | head -3
adb shell 'settings get system font_scale; cmd overlay list | grep -i navbar; cmd device_state print-states 2>/dev/null; wm size; wm density; free -m | head -2'
node scripts/droid/first.mjs
adb logcat -d -t 400 | grep -iE "chromium|cr_|lowmemory|am_kill|ActivityManager: Kill" | tail -30 | cut -c1-240
