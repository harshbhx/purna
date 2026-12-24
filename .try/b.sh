# 2
bash .try/prep.sh && cd family && for p in 0 1 2 3; do PART=$p OF=4 SEEDS=5 node .tmp/t/pixels.mjs > $OUT/p$p.txt 2>&1 & done; wait; cat $OUT/p*.txt
