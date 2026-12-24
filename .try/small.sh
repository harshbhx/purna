# 3
which convert > /dev/null || sudo apt-get install -y -q imagemagick > /dev/null 2>&1
bash .try/phone.sh lavapipe
. .try/open.sh
node scripts/droid/first.mjs
pgrep -af qemu | cut -c1-80; tail -4 "$RUNNER_TEMP/out/emulator.log"
node scripts/droid/killed.mjs
pgrep -af qemu | cut -c1-80; tail -4 "$RUNNER_TEMP/out/emulator.log"
