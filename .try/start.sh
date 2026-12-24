# The site as wrangler serves it, and the engines, each in the image it was made for.
o="$RUNNER_TEMP/out/start"; mkdir -p "$o" /tmp/pw; df -h / | tail -1
(cd family && npm ci > "$o/npm.log" 2>&1 && npx vite build --logLevel warn > "$o/build.log" 2>&1 \
  && npx wrangler d1 migrations apply purna --local --persist-to .tmp/old > "$o/d1.log" 2>&1 \
  && exec npx wrangler dev --port 8799 --ip 0.0.0.0 --persist-to .tmp/old --show-interactive-dev-session=false > "$o/site.log" 2>&1) &
for v in $IMAGES; do
  (mkdir -p /tmp/pw/$v && cd /tmp/pw/$v && echo '{"private":true}' > package.json && npm i --no-audit --no-fund --ignore-scripts playwright-core@$v > "$o/pw-$v.log" 2>&1
   docker pull -q mcr.microsoft.com/playwright:v$v-focal > "$o/pull-$v.log" 2>&1; echo "$v here at $SECONDS s") &
done
pip install --quiet pillow > "$o/pip.log" 2>&1
for i in $(seq 1 180); do curl -sf -m 3 http://localhost:8799/api/v1/health > /dev/null && [ "$(docker images -q mcr.microsoft.com/playwright | wc -l)" -ge "$(echo $IMAGES | wc -w)" ] && break; sleep 2; done
echo "site: $(curl -s -m 3 http://localhost:8799/api/v1/health | head -c 200)"; docker images; df -h / | tail -1
