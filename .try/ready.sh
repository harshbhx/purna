# Nothing left of the script before, and the site built from what's here.
pkill -f workerd; pkill -f wrangler; pkill -f vitest; sleep 1
cd family
built=$(git log -1 --format=%h -- web src ../Assets/Scripts/Core scripts vite.config.ts)
if [ ! -d dist ] || [ "$built" != "$(cat /tmp/built 2>/dev/null)" ]; then npx vite build --logLevel warn > "$OUT/build.txt" 2>&1; echo "built, exit $?"; echo "$built" > /tmp/built; fi
export NODE_NO_WARNINGS=1 CI=
