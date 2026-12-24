# A simulated iPhone, the site beside it on the same Mac, and Appium to press with.
out="$RUNNER_TEMP/out/start"; mkdir -p "$out"; T0=$SECONDS; at() { echo "[$((SECONDS - T0)) s] $*"; }
{ sw_vers; xcodebuild -version; xcrun simctl list runtimes; xcrun simctl list devicetypes | grep -E "iPhone|iPad"; which ffmpeg; } > "$out/mac.log" 2>&1
export NPM_CONFIG_AUDIT=false NPM_CONFIG_FUND=false
(cd "$RUNNER_TEMP" && npm i -g appium > "$out/appium.log" 2>&1 && appium driver install xcuitest >> "$out/appium.log" 2>&1 \
  && appium driver run xcuitest download-wda -- --outdir="$RUNNER_TEMP/wda" --kind=sim --platform=ios >> "$out/appium.log" 2>&1; at "tools" > "$out/tools.txt") &
tools=$!
# An ordinary iPhone on the newest iOS that isn't made for one kind of phone alone.
rt=$(xcrun simctl list runtimes -j | node -e 'const r=JSON.parse(require("fs").readFileSync(0)).runtimes.filter((r)=>/^iOS/.test(r.name)&&r.isAvailable&&/iOS-[\d-]+$/.test(r.identifier)).sort((a,b)=>b.version.localeCompare(a.version,undefined,{numeric:true}));console.log(r[0].identifier)')
type=$(xcrun simctl list devicetypes -j | node -e 'const t=JSON.parse(require("fs").readFileSync(0)).devicetypes.map((t)=>t.name);console.log(["iPhone 17","iPhone 16","iPhone 15"].find((n)=>t.includes(n)))')
echo "$rt" > "$RUNNER_TEMP/runtime"; at "making a $type on $rt"
udid=$(xcrun simctl create bench "$type" "$rt"); echo "$udid" > "$RUNNER_TEMP/udid"
xcrun simctl boot "$udid"
(cd family && npm ci > "$out/npm.log" 2>&1; at "npm ci")
# Port 8799: this branch, on wrangler dev with a fresh database. Port 8798, a little later: the same from before the mends.
site() { npx wrangler d1 migrations apply purna --local --persist-to ".tmp/s$1" > "$out/d1-$1.log" 2>&1; exec nohup npx wrangler dev --port "$1" --inspector-port "$(($1 + 1000))" --persist-to ".tmp/s$1" --show-interactive-dev-session=false > "$out/site-$1.log" 2>&1; }
(cd family && npx vite build --logLevel error > "$out/build.log" 2>&1; at "built"; site 8799) &
perl -e 'alarm shift; exec @ARGV' 600 xcrun simctl bootstatus "$udid" -b | tail -1; at "booted"
wait $tools; cat "$out/tools.txt"
A="$RUNNER_TEMP/wda/WebDriverAgentRunner-Runner.app"; xcrun simctl install "$udid" "$A"; at "installed the finger"; xcrun simctl launch "$udid" com.facebook.WebDriverAgentRunner.xctrunner
for i in $(seq 1 60); do curl -s --max-time 5 http://localhost:8100/status | grep -q '"ready" : true' && break; sleep 2; done; at "the finger answers"
nohup appium --port 4723 --relaxed-security --session-override --log-level info --log "$RUNNER_TEMP/appium-server.log" > /dev/null 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null --max-time 3 http://localhost:8799/api/v1/health && break; sleep 2; done; at "the site answers: $(curl -s http://localhost:8799/api/v1/health)"
(base=$(cat .try/before); git fetch -q --depth 1 origin "$base" 2>&1; git worktree add -q --detach "$RUNNER_TEMP/before" "$base" 2>&1 && cd "$RUNNER_TEMP/before/family" && ln -s "$GITHUB_WORKSPACE/family/node_modules" node_modules && nice npx vite build --logLevel error > "$out/build-before.log" 2>&1; site 8798) > "$out/before.log" 2>&1 &
sleep 1; at "ready"
