# Runs .try/cmd<job>.sh whenever the branch has a new one (its first line is "# <number>"), and sends back what came of it.
upload="$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/upload-artifact/v4)/dist/upload/index.js"
send() { env "INPUT_NAME=$1" "INPUT_PATH=$2" "INPUT_IF-NO-FILES-FOUND=warn" "INPUT_RETENTION-DAYS=1" "INPUT_COMPRESSION-LEVEL=6" "INPUT_OVERWRITE=true" "INPUT_INCLUDE-HIDDEN-FILES=false" node "$upload" 2>&1 | tail -1; }
seen=0; last=$SECONDS; pid=; out=; began=0
while [ $((SECONDS - last)) -lt 1800 ]; do
  git fetch -q --depth 1 origin try/many 2>/dev/null && git show "FETCH_HEAD:.try/cmd$JOB.sh" > /tmp/next.sh 2>/dev/null
  n=$(head -1 /tmp/next.sh | tr -dc 0-9)
  if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid"; echo "exit $? after $((SECONDS - began)) s" >> "$out/log.txt"; echo "== $seen"; tail -c 3000 "$out/log.txt"; send "r$seen-$JOB" "$out"; pid=; last=$SECONDS
    grep -q "^# stop" /tmp/cmd.sh && break
  fi
  if [ -n "$n" ] && [ "$n" != "$seen" ]; then
    [ -n "$pid" ] && { kill -- "-$pid" 2>/dev/null; sleep 1; echo "stopped for a newer one" >> "$out/log.txt"; send "r$seen-$JOB" "$out"; }
    seen=$n; out="$RUNNER_TEMP/out/$n"; mkdir -p "$out"; cp /tmp/next.sh /tmp/cmd.sh
    git checkout -q -f FETCH_HEAD
    began=$SECONDS; last=$SECONDS
    OUT="$out" setsid timeout 3000 bash /tmp/cmd.sh > "$out/log.txt" 2>&1 &
    pid=$!
  fi
  sleep 3
done
echo "done"
