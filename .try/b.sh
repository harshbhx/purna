# 2
cd "$ROOT/family" && cp ../.try/tests/* test/
npx vitest run test/zz-who.test.ts > "$OUT/who.txt" 2>&1; tail -5 "$OUT/who.txt"
npx vitest run test/zz-doors.test.ts > "$OUT/doors.txt" 2>&1; tail -5 "$OUT/doors.txt"
