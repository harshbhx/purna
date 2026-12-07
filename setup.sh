#!/usr/bin/env bash
# Purna: set up the Lens in one step on macOS (on Linux it points to the browser version).
#
#   curl -fsSL https://raw.githubusercontent.com/harshbhx/purna/main/setup.sh | bash
#
# What it does, and nothing else:
#   1. downloads the Lens Studio project (Purna-Lens.zip from this repo's "lens" release) into ~/Purna
#      (set PURNA_DIR to choose another folder);
#   2. clears macOS's download quarantine on that folder only, so Lens Studio opens it without warnings;
#   3. finds Lens Studio and opens purna.esproj in it. If Lens Studio is missing, it opens the download page.
# It needs no admin rights and changes nothing outside the folder it creates.
set -euo pipefail

DIR="${PURNA_DIR:-$HOME/Purna}"
ZIP_URL="https://github.com/harshbhx/purna/releases/download/lens/Purna-Lens.zip"
say() { printf '\033[1;33m•\033[0m %s\n' "$*"; }

case "$(uname -s)" in
  Darwin) ;;
  *)
    say "Lens Studio runs on macOS and Windows. On this computer, try the same engine in your browser:"
    echo "    https://purna.byharsh.cv/play"
    exit 0 ;;
esac

say "Downloading the Purna Lens project into $DIR"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -fsSL "$ZIP_URL" -o "$tmp/Purna-Lens.zip"
unzip -q "$tmp/Purna-Lens.zip" -d "$tmp/x"
mkdir -p "$DIR"
cp -R "$tmp/x/Purna/." "$DIR/"
xattr -dr com.apple.quarantine "$DIR" 2>/dev/null || true

app="$(ls -d /Applications/Lens\ Studio*.app "$HOME"/Applications/Lens\ Studio*.app 2>/dev/null | sort | tail -n 1 || true)"
if [ -z "$app" ]; then
  say "Lens Studio isn't installed yet. Opening its download page: install 5.25 or newer, then run this command again."
  open "https://ar.snap.com/download"
  exit 0
fi

say "Opening Purna in $(basename "$app" .app)"
open -a "$app" "$DIR/purna.esproj"
cat <<'EOF'

  Purna is open. Press Preview: a whole session plays by itself (the right half, the bell from the
  left, the head turn, the replay and the report). To play it yourself, select DemoDirector in the
  Scene Hierarchy and untick autoRun; in Interactive Preview, right-drag turns your head and a click
  is a pinch.
  No glasses needed. Purna is a practice tool, not a medical device.
EOF
