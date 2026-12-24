# 5
bash .try/prep.sh && git checkout -q FETCH_HEAD -- family/web/src/components/purna/table && bash .try/prep.sh && cd family
for p in 0 1 2 3; do PART=$p OF=4 SEEDS=2 node .tmp/t/pixels.mjs > $OUT/p$p.txt 2>&1 & done; wait
mkdir -p $OUT/old; for p in 0 1 2 3; do OLD=1 OUT=$OUT/old PART=$p OF=4 SEEDS=2 node .tmp/t/pixels.mjs > $OUT/old/p$p.txt 2>&1 & done; wait
grep -h SUM $OUT/p*.txt; echo; grep -h SUM $OUT/old/p*.txt; head -4 $OUT/p0.txt
