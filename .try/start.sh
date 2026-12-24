# A simulated iPhone, the site beside it on the same Mac, and Appium to press with. One heavy thing after the other: the Mac is small.
out="$RUNNER_TEMP/out/start"; mkdir -p "$out"; T0=$SECONDS; at() { echo "[$((SECONDS - T0)) s] $*" | tee -a "$out/times.txt"; }
export NPM_CONFIG_AUDIT=false NPM_CONFIG_FUND=false
rt=$(xcrun simctl list runtimes -j | node -e 'const r=JSON.parse(require("fs").readFileSync(0)).runtimes.filter((r)=>/^iOS/.test(r.name)&&r.isAvailable&&/iOS-[\d-]+$/.test(r.identifier)).sort((a,b)=>b.version.localeCompare(a.version,undefined,{numeric:true}));console.log(r[0].identifier)')
kind=$(cat .try/kind 2>/dev/null || echo "iPhone 17"); echo "$rt" > "$RUNNER_TEMP/runtime"; at "making a $kind on $rt"
udid=$(xcrun simctl create bench "$kind" "$rt"); echo "$udid" > "$RUNNER_TEMP/udid"; xcrun simctl boot "$udid"
(cd "$RUNNER_TEMP" && npm i -g appium > "$out/appium.log" 2>&1 && appium driver install xcuitest >> "$out/appium.log" 2>&1 \
  && appium driver run xcuitest download-wda -- --outdir="$RUNNER_TEMP/wda" --kind=sim --platform=ios >> "$out/appium.log" 2>&1; at "tools"
  mkdir -p "$RUNNER_TEMP/w" && cd "$RUNNER_TEMP/w" && npm init -y > /dev/null && npm i wrangler@4.169.0 > "$out/wrangler.log" 2>&1; at "wrangler") &
tools=$!
perl -e 'alarm shift; exec @ARGV' 600 xcrun simctl bootstatus "$udid" -b | tail -1; at "booted"
wait $tools
api="https://api.github.com/repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/artifacts"
for i in $(seq 1 120); do id=$(curl -s -H "Authorization: Bearer $GH_TOKEN" "$api" | node -e 'const a=JSON.parse(require("fs").readFileSync(0)).artifacts||[];console.log((a.find((x)=>x.name==="site")||{}).id||"")'); [ -n "$id" ] && break; sleep 5; done
curl -sL -H "Authorization: Bearer $GH_TOKEN" -o "$RUNNER_TEMP/site.zip" "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/artifacts/$id/zip" && (cd "$RUNNER_TEMP" && unzip -qo site.zip && tar xzf site.tgz && cp -Rcn after/media after/models after/voice after/print after/og before/ 2>/dev/null; rm -f site.zip site.tgz); at "the site is here"
bash .try/site.sh after; at "it answers: $(curl -s http://localhost:8799/api/v1/health)"
nohup appium --port 4723 --relaxed-security --session-override --log-level info --log "$RUNNER_TEMP/appium-server.log" > /dev/null 2>&1 &
sleep 5; (node .try/warm.mjs 2>&1 | tail -5) | tee "$out/warm.txt"; at "ready"
