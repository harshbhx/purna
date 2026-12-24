# 7
bash .try/prep.sh && cd family && cp ../.try/again.jsonl .tmp/t/ && REPLAY=.tmp/t/again.jsonl SHOT=1 node .tmp/t/deal.mjs 2>&1 | cut -c1-2500
for p in 0 1 2 3; do PART=$p SEED=5 MINUTES=4 node .tmp/t/deal.mjs > $OUT/p$p.txt 2>&1 & done; wait; grep -h "^.*part" $OUT/p*.txt
