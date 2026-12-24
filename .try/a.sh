# 1
cd "$ROOT/family" && cp ../.try/tests/* test/ && rm -f test/*.disabled
npx vitest run test/zz-fail.test.ts > "$OUT/fail.txt" 2>&1; tail -5 "$OUT/fail.txt"
npx vitest run test/zz-race.test.ts > "$OUT/race.txt" 2>&1; tail -5 "$OUT/race.txt"
