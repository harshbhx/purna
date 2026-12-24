# 5
rm -f "$ROOT"/family/test/zz-*
cd "$ROOT/family" && npx vitest run -c vitest.web.config.ts > "$OUT/web-tests.txt" 2>&1; tail -60 "$OUT/web-tests.txt"
