# Starts the phone (again): phone.sh <how to draw> [more of the emulator's own words]. Its memory and its Chrome stay as they were.
gpu="$1"; shift
adb emu kill > /dev/null 2>&1; sleep 2; pkill -9 -f qemu-system 2>/dev/null; sleep 2
adb kill-server > /dev/null 2>&1; adb start-server > /dev/null 2>&1
setsid nohup emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu "$gpu" -memory "$RAM" -cores "$CORES" -grpc 8554 "$@" > "$RUNNER_TEMP/out/emulator.log" 2>&1 &
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 1; done'
adb root > /dev/null; sleep 2; adb wait-for-device
adb shell settings put system screen_off_timeout 1800000
adb shell svc power stayon true
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell 'getprop ro.build.version.release; dumpsys SurfaceFlinger | grep -m1 GLES; uptime'
