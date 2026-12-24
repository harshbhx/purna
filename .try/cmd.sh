# 9
cd "$GITHUB_WORKSPACE"; mkdir -p "$OUT"
git checkout -q FETCH_HEAD -- family && (cd family && npx vite build --logLevel warn > "$OUT/build.txt" 2>&1; echo "build $?"); sleep 3
(node .try/last.mjs > "$OUT/last.txt" 2>&1; echo "last $?") &
(cd family && npx vitest run -c vitest.web.config.ts web-test/clinic-new.test.tsx web-test/doctor.test.tsx web-test/clinic-lately.test.tsx web-test/clinic.test.ts web-test/family.test.tsx web-test/dashboard.test.tsx web-test/check.test.tsx web-test/lasts.test.tsx web-test/site.test.tsx web-test/testers.test.tsx web-test/along-page.test.tsx web-test/results.test.tsx > "$OUT/tests.txt" 2>&1; echo "tests $?"; npx tsc --noEmit -p tsconfig.web.json > "$OUT/types.txt" 2>&1; echo "types $?") &
wait
(node .try/firsts.mjs 1366 650 > "$OUT/firsts.txt" 2>&1; echo "firsts $?") &
(cd family && CI= npx playwright test --project=desktop e2e/home.spec.ts -g "clinic's computer|without scripts|on a short phone" > "$OUT/e2e.txt" 2>&1; echo "e2e $?") &
(cd family && CI= npx playwright test --project=phone e2e/family.spec.ts e2e/doctor.spec.ts > "$OUT/e2e-phone.txt" 2>&1; echo "e2e phone $?") &
wait
cat "$OUT/last.txt" | cut -c1-300; grep -E "passed|failed" "$OUT"/e2e*.txt
