# Runs .try/cmd.sh whenever the branch has a new one (its first line is "# <number>"), and sends back what came of it.
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
up="$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/upload-artifact/v4)/dist/upload/index.js"
seen=0; last=$SECONDS
while [ $((SECONDS - last)) -lt 1500 ]; do
  git fetch -q origin try/android 2>/dev/null && git show FETCH_HEAD:.try/cmd.sh > /tmp/cmd.sh 2>/dev/null
  n=$(head -1 /tmp/cmd.sh | tr -dc 0-9)
  if [ -n "$n" ] && [ "$n" != "$seen" ]; then
    seen=$n; out="$RUNNER_TEMP/out/$n"; mkdir -p "$out"; echo "::group::$n"
    git checkout -q FETCH_HEAD -- .try family/scripts/android 2>/dev/null || git checkout -q FETCH_HEAD -- .try
    t=$SECONDS
    OUT="$out" timeout 900 bash /tmp/cmd.sh > "$out/log.txt" 2>&1; echo "exit $? after $((SECONDS - t)) s" >> "$out/log.txt"
    tail -c 6000 "$out/log.txt"
    env "INPUT_NAME=r$n" "INPUT_PATH=$out" "INPUT_IF-NO-FILES-FOUND=warn" "INPUT_RETENTION-DAYS=2" "INPUT_COMPRESSION-LEVEL=6" "INPUT_OVERWRITE=true" "INPUT_INCLUDE-HIDDEN-FILES=false" node "$up" | tail -2
    echo "::endgroup::"
    last=$SECONDS
    grep -q "^# stop" /tmp/cmd.sh && break
  fi
  sleep 3
done
echo "done"
