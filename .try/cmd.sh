# 1
set -e
node .try/build.mjs "$PWD/.try/catalogue.ts" "$PWD/.try/catalogue.cjs"
for k in 0 1 2 3; do node .try/catalogue.cjs $((k * 150 + 1)) $((k * 150 + 150)) "$OUT/cat$k.txt" & done
wait
