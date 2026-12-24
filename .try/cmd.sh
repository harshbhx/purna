# 4
pgrep -af qemu | cut -c1-200; free -m | head -3; sudo dmesg | tail -15 | cut -c1-220
tail -c 5000 "$RUNNER_TEMP/out/start/emulator.log"
ls -la /tmp/android-runner 2>/dev/null | head; ls ~/.android 2>/dev/null
emulator -help-gpu 2>&1 | head -60
emulator -help-feature 2>&1 | head -30
