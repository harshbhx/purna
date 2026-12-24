# Old pages with today's server, and today's pages with the old one, each driven by the journeys that belong to the pages.
date +%T
pkill -f "wrangler dev" ; sleep 1
[ -f "$ROOT/family/dist/index.html" ] && [ -z "$ANEW" ] || (cd "$ROOT/family" && npx vite build --logLevel warn > "$OUT/build-new.log" 2>&1)
[ -f "$OLD/family/dist/index.html" ] || (cd "$OLD/family" && npx vite build --logLevel warn > "$OUT/build-old.log" 2>&1)
date +%T
P=/tmp/pairs; rm -rf $P; mkdir -p $P
for x in new:old old:new; do
  srv=${x%:*}; page=${x#*:}; S=$([ $srv = new ] && echo "$ROOT" || echo "$OLD"); G=$([ $page = new ] && echo "$ROOT" || echo "$OLD")
  mkdir -p $P/$srv-$page && (cd "$S" && cp -al family Assets tools $P/$srv-$page/ 2>/dev/null); rm -rf $P/$srv-$page/family/dist $P/$srv-$page/family/.wrangler $P/$srv-$page/family/.tmp; cp -a "$G/family/dist" $P/$srv-$page/family/dist
  # During an update the database is a step ahead of the server.
  rm -rf $P/$srv-$page/family/migrations; cp -a "$ROOT/family/migrations" $P/$srv-$page/family/migrations
done
port=8810
for x in new-old old-new; do
  port=$((port + 1))
  (cd $P/$x/family && npx wrangler d1 migrations apply purna --local --persist-to .tmp/pair > "$OUT/d1-$x.log" 2>&1; exec npx wrangler dev --port $port --inspector-port $((port + 1000)) --persist-to .tmp/pair --show-interactive-dev-session=false > "$OUT/server-$x.log" 2>&1) &
  sleep 6
done
for p in 8811 8812; do for i in $(seq 40); do curl -s -m 3 http://localhost:$p/api/v1/health && break; sleep 2; done; echo; done
date +%T
SPECS="${SPECS:-family.spec doctor.spec resilience.spec play.spec along.spec keys.spec}"
(cd "$OLD/family" && CI= E2E_PORT=8811 npx playwright test --project=desktop --workers=2 --retries=0 --reporter=list $SPECS > "$OUT/old-pages-new-server.txt" 2>&1; tail -c 1500 "$OUT/old-pages-new-server.txt") & one=$!
(cd "$ROOT/family" && CI= E2E_PORT=8812 npx playwright test --project=desktop --workers=2 --retries=0 --reporter=list $SPECS > "$OUT/new-pages-old-server.txt" 2>&1; tail -c 1500 "$OUT/new-pages-old-server.txt") & two=$!
wait $one $two
date +%T
