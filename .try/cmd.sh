# 1
go() { local t=$SECONDS; echo; echo "######## $*"; perl -e 'alarm shift; exec @ARGV' "${LIMIT:-420}" node ".try/$1.mjs" 2>&1; echo "######## $1: exit $? after $((SECONDS - t)) s"; }
export UDID OUT; base="$OUT"
for s in home walk leave files; do OUT="$base/$s"; mkdir -p "$OUT"; go $s; done
