export NPM_CONFIG_AUDIT=false NPM_CONFIG_FUND=false; out="$RUNNER_TEMP/out/start"; mkdir -p "$out"
cd "$RUNNER_TEMP" && npm i -g appium > "$out/appium.log" 2>&1 && appium driver install xcuitest >> "$out/appium.log" 2>&1 && appium driver run xcuitest download-wda -- --outdir="$RUNNER_TEMP/wda" --kind=sim --platform=ios >> "$out/appium.log" 2>&1
mkdir -p w && cd w && npm init -y > /dev/null && npm i wrangler@4.169.0 > "$out/wrangler.log" 2>&1; tail -3 "$out"/*.log; ls "$RUNNER_TEMP/wda"
