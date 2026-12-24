# 6
cd "$ROOT/family" && cp ../.try/tests/* test/
npx tsc --noEmit -p tsconfig.json > "$OUT/types.txt" 2>&1; npx tsc --noEmit -p tsconfig.web.json >> "$OUT/types.txt" 2>&1; head -20 "$OUT/types.txt"
rm -f test/zz-*; npx vitest run > "$OUT/worker-tests.txt" 2>&1; tail -60 "$OUT/worker-tests.txt"
cp ../.try/tests/* test/
npx vitest run test/zz-fail.test.ts > "$OUT/fail.txt" 2>&1; tail -5 "$OUT/fail.txt"
npx vitest run test/zz-race.test.ts > "$OUT/race.txt" 2>&1; tail -5 "$OUT/race.txt"
