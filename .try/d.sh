# 6
bash .try/prep.sh && cd family && for p in 0 1 2 3; do PART=$p SEED=4 MINUTES=5 node .tmp/t/deal.mjs > $OUT/p$p.txt 2>&1 & done; wait; cat $OUT/p*.txt
