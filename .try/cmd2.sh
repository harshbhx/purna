# 1
cd family && mkdir -p .tmp
time npm run -s results 2>&1 | tail -40
cp web/public/data/results.json web/public/data/purna-simulated-rounds.csv "$OUT/"
