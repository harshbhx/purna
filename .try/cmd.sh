# 2
node .try/build.mjs "$PWD/.try/ask.ts" "$PWD/.try/ask.cjs" || exit 1
for k in 0 1 2 3; do node .try/ask.cjs $((k * 500 + 1)) $((k * 500 + 500)) "$OUT/ask$k.txt" 60 & done
wait
