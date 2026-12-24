# 3
# First: the old server's own tests, on a database that's a step ahead of it.
cd "$OLD/family" && mkdir -p /tmp/keep && cp "$ROOT"/family/migrations/0014* "$ROOT"/family/migrations/0015* migrations/
npx vitest run > "$OUT/old-worker-new-tables.txt" 2>&1; tail -8 "$OUT/old-worker-new-tables.txt"
bash "$ROOT/.try/pairs.sh"
