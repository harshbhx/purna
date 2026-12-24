# A simulated iPhone, the site beside it on the same Mac, and Appium to press with.
out="$RUNNER_TEMP/out/start"; mkdir -p "$out"
{ sw_vers; uname -m; sysctl -n hw.ncpu hw.memsize; ls -d /Applications/Xcode*.app; xcodebuild -version; xcrun simctl list runtimes; xcrun simctl list devicetypes | grep -E "iPhone|iPad"; xcrun simctl list devices available; which ffmpeg appium timeout gtimeout; } > "$out/mac.log" 2>&1
cat "$out/mac.log"
# Port 8799: a build of this branch on wrangler dev, with a fresh database.
(cd family && npm ci > "$out/npm.log" 2>&1 && npx vite build --logLevel warn > "$out/build.log" 2>&1 \
  && npx wrangler d1 migrations apply purna --local --persist-to .tmp/iphone > "$out/d1.log" 2>&1 \
  && exec nohup npx wrangler dev --port 8799 --persist-to .tmp/iphone --show-interactive-dev-session=false > "$out/site.log" 2>&1) &
(cd "$RUNNER_TEMP" && npm i -g appium > "$out/appium.log" 2>&1 && appium driver install xcuitest >> "$out/appium.log" 2>&1 \
  && appium driver run xcuitest download-wda -- --outdir="$RUNNER_TEMP/wda" --kind=sim --platform=ios >> "$out/appium.log" 2>&1; ls "$RUNNER_TEMP/wda" >> "$out/appium.log" 2>&1) &
tools=$!
# The newest iOS there is, on an ordinary iPhone.
rt=$(xcrun simctl list runtimes -j | node -e 'const r=JSON.parse(require("fs").readFileSync(0)).runtimes.filter((r)=>r.isAvailable&&r.platform==="iOS"||/iOS/.test(r.name)&&r.isAvailable).sort((a,b)=>b.version.localeCompare(a.version,undefined,{numeric:true}));console.log(r[0].identifier)')
type=$(xcrun simctl list devicetypes -j | node -e 'const t=JSON.parse(require("fs").readFileSync(0)).devicetypes.map((t)=>t.name);const n=["iPhone 17","iPhone 16","iPhone 15"].find((n)=>t.includes(n));console.log(n)')
echo "making a $type on $rt"; date
udid=$(xcrun simctl create bench "$type" "$rt"); echo "$udid" > "$RUNNER_TEMP/udid"
xcrun simctl boot "$udid"; perl -e 'alarm shift; exec @ARGV' 600 xcrun simctl bootstatus "$udid" -b | tail -3; date
wait $tools; tail -15 "$out/appium.log"
nohup appium --port 4723 --relaxed-security --session-override --log-level info --log "$RUNNER_TEMP/appium-server.log" --log-timestamp > /dev/null 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null --max-time 3 http://localhost:8799/api/v1/health && break; sleep 2; done
curl -s http://localhost:8799/api/v1/health; date; tail -5 "$out"/{npm,build,d1,site}.log
