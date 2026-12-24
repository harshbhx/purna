api="https://api.github.com/repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/artifacts"
for i in $(seq 1 60); do id=$(curl -s -m 20 -H "Authorization: Bearer $GH_TOKEN" "$api" | node -e 'const a=JSON.parse(require("fs").readFileSync(0)).artifacts||[];console.log((a.find((x)=>x.name==="site")||{}).id||"")'); [ -n "$id" ] && break; sleep 5; done
cd "$RUNNER_TEMP" && curl -sL -m 200 -H "Authorization: Bearer $GH_TOKEN" -o site.zip "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/artifacts/$id/zip" && unzip -qo site.zip && tar xzf site.tgz && cp -Rcn after/media after/models after/voice after/print after/og before/ 2>/dev/null; rm -f site.zip site.tgz; ls
cd "$GITHUB_WORKSPACE" && time bash .try/site.sh after; curl -s -m 10 http://localhost:8799/api/v1/health
