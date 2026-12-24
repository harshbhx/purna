# Puts the scripts where they can find the site's own packages.
cd "$GITHUB_WORKSPACE/family" && mkdir -p .tmp/t && cp ../.try/*.mjs ../.try/*.ts .tmp/t/ 2>/dev/null
npx esbuild .tmp/t/core.ts --bundle --platform=node --format=esm --log-level=warning --outfile=.tmp/t/core.mjs --tsconfig=tsconfig.web.json
