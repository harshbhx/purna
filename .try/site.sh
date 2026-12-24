# Builds the site as the branch has it now, with its insides within reach of a script, and serves it on 8799 with a fresh database.
set -e
cd "$GITHUB_WORKSPACE"
if [ "$1" = "again" ]; then git checkout -q FETCH_HEAD -- family Assets; fi
if [ -f /tmp/site.pid ]; then kill -- "-$(cat /tmp/site.pid)" 2>/dev/null || true; fi
git checkout -q FETCH_HEAD -- family/web/src/pages/Play.tsx family/web/src/components/purna/table/table-view.tsx 2>/dev/null || true
sed -i 's/^  latest.current = props;/  latest.current = props; (window as unknown as { __table: unknown }).__table = latest;/; s/^    function run(s: TableScene) {/    function run(s: TableScene) { (window as unknown as { __scene: unknown }).__scene = s;/' family/web/src/components/purna/table/table-view.tsx
sed -i 's/^  const now = () => (performance.now() - t0.current) \/ 1000;/  (window as unknown as { __engine: unknown; __t0: unknown }).__engine = engine; (window as unknown as { __t0: unknown }).__t0 = t0;\n&/' family/web/src/pages/Play.tsx
grep -c "__table\|__scene" family/web/src/components/purna/table/table-view.tsx; grep -c "__engine" family/web/src/pages/Play.tsx
cd family
npx vite build --logLevel warn > /tmp/build.log 2>&1 || { tail -40 /tmp/build.log; exit 1; }
rm -rf .tmp/try
npx wrangler d1 migrations apply purna --local --persist-to .tmp/try > /tmp/d1.log 2>&1
setsid npx wrangler dev --port 8799 --persist-to .tmp/try --show-interactive-dev-session=false > /tmp/site.log 2>&1 &
echo $! > /tmp/site.pid
for i in $(seq 90); do if curl -sf http://localhost:8799/api/v1/health > /dev/null; then echo "site up"; exit 0; fi; sleep 1; done
tail -30 /tmp/site.log; exit 1
