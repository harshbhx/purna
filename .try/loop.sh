# Runs .try/cmd.sh whenever the branch has a new one (its first line is "# <number>"), and sends back what comes of it: every minute what
# there is so far (p<number>), and the whole at the end (r<number>). A newer one takes the place of one that's still running.
up="$(ls -d "$RUNNER_WORKSPACE"/../_actions/actions/upload-artifact/v4)/dist/upload/index.js"
send() { env "INPUT_NAME=$1" "INPUT_PATH=$2" "INPUT_IF-NO-FILES-FOUND=warn" "INPUT_RETENTION-DAYS=1" "INPUT_COMPRESSION-LEVEL=1" "INPUT_OVERWRITE=true" "INPUT_INCLUDE-HIDDEN-FILES=false" node "$up" 2>&1 | tail -1; }
look() { git fetch -q origin try/iphone 2>/dev/null && git show FETCH_HEAD:.try/cmd.sh > /tmp/cmd.new 2>/dev/null; head -1 /tmp/cmd.new | tr -dc 0-9; }
seen=0; last=$SECONDS
while [ $((SECONDS - last)) -lt 1800 ]; do
  n=$(look)
  if [ -n "$n" ] && [ "$n" != "$seen" ]; then
    seen=$n; out="$RUNNER_TEMP/out/$n"; mkdir -p "$out"; cp /tmp/cmd.new "/tmp/cmd-$n.sh"; echo "::group::$n"
    git checkout -q FETCH_HEAD -- .try
    t=$SECONDS; told=$SECONDS
    OUT="$out" UDID="$(cat "$RUNNER_TEMP/udid")" perl -e 'setpgrp(0, 0); alarm shift; exec @ARGV' 1500 bash "/tmp/cmd-$n.sh" > "$out/log.txt" 2>&1 & pid=$!
    while kill -0 $pid 2>/dev/null; do
      sleep 4
      [ $((SECONDS - told)) -gt 60 ] && { told=$SECONDS; send "p$n" "$out" > /dev/null; }
      m=$(look); [ -n "$m" ] && [ "$m" != "$seen" ] && { echo "stopped for $m" >> "$out/log.txt"; kill -9 -- -$pid 2>/dev/null; }
    done
    wait $pid; echo "exit $? after $((SECONDS - t)) s" >> "$out/log.txt"
    tail -c 9000 "$out/log.txt"; send "r$n" "$out"; echo "::endgroup::"
    last=$SECONDS
    grep -q "^# stop" "/tmp/cmd-$n.sh" && break
  fi
  sleep 3
done
echo "done"
