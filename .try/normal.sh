# 10
which convert > /dev/null || sudo apt-get install -y -q imagemagick > /dev/null 2>&1
. .try/open.sh
node scripts/droid/mends.mjs
node scripts/droid/killed.mjs
node scripts/droid/talk.mjs
