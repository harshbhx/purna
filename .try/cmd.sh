# 2
go() { local t=$SECONDS; echo; echo "######## $*"; perl -e 'alarm shift; exec @ARGV' "${LIMIT:-420}" node ".try/$1.mjs" 2>&1; echo "######## $1: exit $? after $((SECONDS - t)) s"; }
export UDID OUT; base="$OUT"
tail -c 2500 "$RUNNER_TEMP/appium-server.log" | cut -c1-300; uptime
pkill -f "bin/appium" ; pkill -f xcodebuild; sleep 1; rm -f "$RUNNER_TEMP"/session-*
nohup appium --port 4723 --relaxed-security --session-override --log-level info --log "$RUNNER_TEMP/appium-server2.log" > /dev/null 2>&1 &
for i in $(seq 1 30); do curl -s -m 2 http://127.0.0.1:4723/status > /dev/null && break; sleep 1; done
for s in home walk leave files; do OUT="$base/$s"; mkdir -p "$OUT"; go $s; done
tail -c 3000 "$RUNNER_TEMP/appium-server2.log" | cut -c1-300 > "$base/appium.txt"
