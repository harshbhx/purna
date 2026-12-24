# fetch.sh: the newest build of this branch (try-site.yml), served in place of the one before, on the same address and the same database.
cd "$GITHUB_WORKSPACE"; api="https://api.github.com/repos/$GITHUB_REPOSITORY/actions"; h=$(git config --get http.https://github.com/.extraheader)
want=$(git log -1 --format=%H FETCH_HEAD -- family Assets 2>/dev/null | cut -c1-8)
for i in $(seq 1 60); do
  read -r run sha <<< "$(curl -s -H "$h" "$api/workflows/try-site.yml/runs?branch=try/iphone&per_page=1" | node -e 'const r=(JSON.parse(require("fs").readFileSync(0)).workflow_runs||[])[0]||{};console.log(r.status==="completed"&&r.conclusion==="success"?r.id:"", (r.head_sha||"").slice(0,8))')"
  [ -n "$sha" ] && [ -n "$run" ] && [ "$run" != "$sha" ] && break; sleep 5
done
id=$(curl -s -H "$h" "$api/runs/$run/artifacts" | node -e 'const a=(JSON.parse(require("fs").readFileSync(0)).artifacts||[]).find((x)=>x.name==="new-site")||{};console.log(a.id||"")')
echo "run $run of $sha, artifact $id (wanted $want)"; [ -z "$id" ] && exit 1
rm -rf "$RUNNER_TEMP/n" && mkdir -p "$RUNNER_TEMP/n" && curl -sL -H "$h" -o "$RUNNER_TEMP/n.zip" "$api/artifacts/$id/zip" && unzip -qo "$RUNNER_TEMP/n.zip" -d "$RUNNER_TEMP/n" || exit 1
A="$RUNNER_TEMP/after"; for k in "$A"/*; do case "${k##*/}" in media|models|voice|print|og) ;; *) rm -rf "$k";; esac; done; tar xzf "$RUNNER_TEMP/n/new.tgz" -C "$A" && bash .try/site.sh after && curl -s http://localhost:8799/api/v1/health
