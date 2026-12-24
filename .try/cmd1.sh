# 1
export PORT=8799
echo "== types"; (cd family && npm run -s typecheck 2>&1 | grep -v "^  " | cut -c1-260 | head -40); (cd tools && npm run -s typecheck 2>&1 | tail -8 | cut -c1-240)
(cd tools && npx vitest run > "$OUT/tools.txt" 2>&1; tail -40 "$OUT/tools.txt" | cut -c1-240 > "$OUT/tools-end.txt") &
tools=$!
cd family && mkdir -p .tmp "$OUT/pictures"
npx vite build --logLevel warn 2>&1 | tail -20
sed -e 's/^  limit = [0-9]*/  limit = 100000/' -e 's#^main = "src#main = "../src#' -e 's#directory = "./dist"#directory = "../dist"#' -e 's#migrations_dir = "migrations"#migrations_dir = "../migrations"#' wrangler.toml > .tmp/wrangler.many.toml
rm -rf .tmp/state; npx wrangler d1 migrations apply purna --local -c .tmp/wrangler.many.toml --persist-to .tmp/state > /tmp/migrate.txt 2>&1 || tail -20 /tmp/migrate.txt
(setsid npx wrangler dev -c .tmp/wrangler.many.toml --port $PORT --persist-to .tmp/state --show-interactive-dev-session=false > /tmp/wrangler.txt 2>&1 &)
for i in $(seq 1 60); do curl -s -m 2 http://localhost:$PORT/api/v1/health && break; sleep 1; done; echo
npx esbuild ../.try/person.ts --bundle --platform=node --format=esm --log-level=warning --outfile=.tmp/person.mjs
node .tmp/person.mjs 40 /tmp/dada.json 5 8 19 && node ../.try/send.mjs /tmp/dada.json Dada $PORT | cut -c1-60
node .tmp/person.mjs 155 /tmp/long.json 9 6 24 && node ../.try/send.mjs /tmp/long.json Ramesh $PORT | cut -c1-60
node ../.try/measure.mjs /tmp/dada.keys.json /tmp/long.keys.json
cd ../.try
node shots.mjs "$OUT/pictures" /tmp/dada.keys.json today,rounds,doctor --phone
node shots.mjs "$OUT/pictures" /tmp/dada.keys.json today,rounds,doctor --w 1440
wait $tools; cat "$OUT/tools-end.txt"
