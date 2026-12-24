# 5
bash .try/prep.sh && cd family && for p in 0 1 2 3; do PART=$p SEED=3 MINUTES=4 node .tmp/t/deal.mjs > $OUT/p$p.txt 2>&1 & done; wait; cat $OUT/p*.txt
