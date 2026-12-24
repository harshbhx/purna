# 3
bash .try/prep.sh && cd family && for p in 0 1 2 3; do PART=$p OF=4 node .tmp/t/masks.mjs > $OUT/p$p.txt 2>&1 & done; wait; cat $OUT/p*.txt
for p in 0 1 2 3; do echo "== $p"; node .tmp/t/reach.mjs $OUT/masks-$p.json 60 & done; wait
