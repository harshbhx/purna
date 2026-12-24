# Runs .try/<phone>.sh whenever the branch has a new one (its first line is "# <number>"), and sends back what came of it: now and
# then while it runs, and once it's done. A newer one stops the one that's running. "# stop" as its last line ends the job.
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
upload="$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/upload-artifact/v4)/dist/upload/index.js"
send() { env "INPUT_NAME=$1" "INPUT_PATH=$2" "INPUT_IF-NO-FILES-FOUND=warn" "INPUT_RETENTION-DAYS=1" "INPUT_COMPRESSION-LEVEL=6" "INPUT_OVERWRITE=true" "INPUT_INCLUDE-HIDDEN-FILES=false" node "$upload" 2>&1 | tail -1; }
seen=0; last=$SECONDS; pid=; out=; began=0; sent=0
while [ $((SECONDS - last)) -lt 2400 ]; do
  git fetch -q origin try/droid 2>/dev/null && git show "FETCH_HEAD:.try/$PHONE.sh" > /tmp/next.sh 2>/dev/null
  n=$(head -1 /tmp/next.sh | tr -dc 0-9)
  if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid"; echo "exit $? after $((SECONDS - began)) s" >> "$out/log.txt"; echo "== $seen"; tail -c 2500 "$out/log.txt"; send "$PHONE-$seen" "$out"; pid=; last=$SECONDS
    grep -q "^# stop" /tmp/cmd.sh && break
  fi
  if [ -n "$n" ] && [ "$n" != "$seen" ]; then
    [ -n "$pid" ] && { kill -- "-$pid" 2>/dev/null; sleep 1; echo "stopped for a newer one" >> "$out/log.txt"; send "$PHONE-$seen" "$out"; }
    seen=$n; out="$RUNNER_TEMP/out/$n"; mkdir -p "$out"; cp /tmp/next.sh /tmp/cmd.sh
    git checkout -q FETCH_HEAD -- .try family
    began=$SECONDS; sent=$SECONDS; last=$SECONDS
    OUT="$out" setsid timeout 2400 bash /tmp/cmd.sh > "$out/log.txt" 2>&1 &
    pid=$!
  fi
  if [ -n "$pid" ] && [ $((SECONDS - sent)) -gt 45 ]; then sent=$SECONDS; send "$PHONE-part$seen" "$out" > /dev/null; last=$SECONDS; fi
  sleep 2
done
echo "done"
