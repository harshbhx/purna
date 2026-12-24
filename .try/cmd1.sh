# 5
. .try/ready.sh
npx vitest run test/lasts.test.ts test/api.test.ts 2>&1 | grep -vE "^ *$|✓" | tail -60
npx vitest run -c vitest.web.config.ts web-test/doors.test.tsx web-test/in-a-row.test.tsx web-test/offline.test.tsx web-test/invite.test.tsx 2>&1 | grep -vE "✓|^ *$" | cut -c1-260 | tail -230
echo "=== all"
(npx tsc --noEmit -p tsconfig.web.json; npx tsc --noEmit -p tsconfig.json) 2>&1 | head -30; echo "types done"
npx vitest run -c vitest.web.config.ts 2>&1 | grep -vE "✓|^ *$" | cut -c1-260 | tail -300
