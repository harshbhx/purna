# A phone in a machine of GitHub's: the image, Google's AR service for it, and the site.
set -x
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"; echo "ANDROID_AVD_HOME=$ANDROID_AVD_HOME" >> "$GITHUB_ENV"
IMAGE="${IMAGE:-system-images;android-37.2;google_apis;x86_64}"
(sudo apt-get install -y -q libpulse0 > /dev/null 2>&1 || (sudo apt-get update -q > /dev/null 2>&1; sudo apt-get install -y -q libpulse0 2>&1 | tail -2)) &
yes 2>/dev/null | sdkmanager --licenses > /dev/null 2>&1
yes 2>/dev/null | sdkmanager --install emulator platform-tools "$IMAGE" 2>&1 | tail -2
wait
echo no | avdmanager -s create avd -f -n phone -k "$IMAGE" -d pixel_6
cat >> "$ANDROID_AVD_HOME/phone.avd/config.ini" <<CFG
hw.camera.back=virtualscene
hw.camera.front=emulated
hw.accelerometer=yes
hw.gyroscope=yes
hw.sensors.orientation=yes
hw.sensors.magnetic_field=yes
hw.sensors.light=yes
hw.sensors.proximity=yes
hw.keyboard=yes
hw.ramSize=4096
disk.dataPartition.size=6G
CFG
cat "$ANDROID_AVD_HOME/phone.avd/config.ini"
nohup emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -camera-back virtualscene -camera-front emulated -memory 4096 -cores 4 -grpc 8554 > "$RUNNER_TEMP/out/start/emulator.log" 2>&1 &
date
timeout 400 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 1; done'; date
adb shell 'getprop ro.build.fingerprint; getprop ro.build.version.sdk; getprop ro.product.cpu.abilist'
adb shell dumpsys package com.android.chrome | grep -E "versionName|primaryCpuAbi" | head -3
url=$(curl -s 'https://api.github.com/repos/google-ar/arcore-android-sdk/releases?per_page=5' | jq -r '[.[].assets[] | select(.name | test("x86_for_emulator")) | .browser_download_url][0]')
curl -sL -o /tmp/arcore.apk "$url"; ls -l /tmp/arcore.apk; adb install -r /tmp/arcore.apk
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true
head -60 "$RUNNER_TEMP/out/start/emulator.log"
