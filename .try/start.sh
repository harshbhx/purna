# A phone in a machine of GitHub's. What kind comes from the workflow: PHONE, IMAGE, DEVICE, WIDE, HIGH, DOTS, RAM, CORES, NEW_CHROME.
set -x
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"; echo "ANDROID_AVD_HOME=$ANDROID_AVD_HOME" >> "$GITHUB_ENV"
(sudo apt-get install -y -q libpulse0 > /dev/null 2>&1 || (sudo apt-get update -q > /dev/null 2>&1; sudo apt-get install -y -q libpulse0 2>&1 | tail -2)) &
yes 2>/dev/null | sdkmanager --licenses > /dev/null 2>&1
yes 2>/dev/null | sdkmanager --install emulator platform-tools "$IMAGE" 2>&1 | tail -2
wait %1
avdmanager list device -c | tr '\n' ' '
echo no | avdmanager -s create avd -f -n phone -k "$IMAGE" -d "$DEVICE"
ini="$ANDROID_AVD_HOME/phone.avd/config.ini"
put() { sed -i "/^$1=/d" "$ini"; echo "$1=$2" >> "$ini"; }
put hw.keyboard no; put hw.mainKeys no; put hw.gsmModem yes; put hw.battery yes; put hw.accelerometer yes; put hw.camera.front emulated; put hw.camera.back emulated
put hw.ramSize "$RAM"; put hw.cpu.ncore "$CORES"; put disk.dataPartition.size 6G
[ -n "$WIDE" ] && { put hw.lcd.width "$WIDE"; put hw.lcd.height "$HIGH"; put hw.lcd.density "$DOTS"; put showDeviceFrame no; sed -i '/^skin/d' "$ini"; put skin.name "${WIDE}x${HIGH}"; put skin.path "_no_skin"; }
cat "$ini"
nohup emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory "$RAM" -cores "$CORES" -grpc 8554 > "$RUNNER_TEMP/out/start/emulator.log" 2>&1 &
date
timeout 500 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 1; done'; date
adb root; sleep 2; adb wait-for-device; adb shell id
adb shell 'getprop ro.build.fingerprint; getprop ro.build.version.sdk; getprop ro.product.cpu.abilist; wm size; wm density; cat /proc/meminfo | head -2; nproc'
adb shell pm list packages | grep -iE "chrome|webview|trichrome|talkback|marvin|accessib|tts|vending|messag|dialer" | sort
adb shell 'dumpsys package com.android.chrome | grep -E "versionName|versionCode|codePath|usesStaticLibraries|usesLib" -A1 | head -20'
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true
adb shell settings put secure show_ime_with_hard_keyboard 1
send() { env "INPUT_NAME=$1" "INPUT_PATH=$2" "INPUT_IF-NO-FILES-FOUND=warn" "INPUT_RETENTION-DAYS=1" "INPUT_COMPRESSION-LEVEL=1" "INPUT_OVERWRITE=true" "INPUT_INCLUDE-HIDDEN-FILES=false" node "$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/upload-artifact/v4)/dist/upload/index.js" 2>&1 | tail -1; }
if [ "$PHONE" = normal ]; then        # the newest Chrome of the three goes to the phone with an older Android
  mkdir -p /tmp/chrome; n=0
  for p in com.google.android.trichromelibrary com.android.chrome com.google.android.webview; do
    for f in $(adb shell "pm path $p" 2>/dev/null | tr -d '\r' | sed 's/^package://'; [ $p = com.google.android.trichromelibrary ] && adb shell "ls /data/app/*/com.google.android.trichromelibrary*/*.apk /product/app/Trichrome*/*.apk /system/product/app/Trichrome*/*.apk 2>/dev/null" | tr -d '\r'); do n=$((n+1)); adb pull "$f" "/tmp/chrome/$n-$p-$(basename "$f")" > /dev/null; done
  done
  ls -l /tmp/chrome; send chrome /tmp/chrome
fi
if [ "$NEW_CHROME" = yes ]; then
  mkdir -p /tmp/chrome
  for i in $(seq 1 60); do (cd /tmp && env "INPUT_NAME=chrome" "INPUT_PATH=/tmp/chrome" "INPUT_MERGE-MULTIPLE=false" "INPUT_REPOSITORY=$GITHUB_REPOSITORY" "INPUT_RUN-ID=$GITHUB_RUN_ID" node "$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/download-artifact/v4)/dist/index.js" > /tmp/get.log 2>&1); ls /tmp/chrome/*.apk > /dev/null 2>&1 && break; sleep 10; done
  tail -3 /tmp/get.log; ls -l /tmp/chrome
  for f in $(ls /tmp/chrome/*.apk | sort -t- -k1 -V); do echo "$f"; adb install -r -d -g "$f" 2>&1 | tail -2; done
  adb shell 'dumpsys package com.android.chrome | grep -E "versionName|versionCode" | head -4'
fi
grep -iE "warn|error|fatal" "$RUNNER_TEMP/out/start/emulator.log" | head -20
