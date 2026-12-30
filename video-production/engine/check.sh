#!/bin/bash
# check.sh [reel...]: find mistakes in reel scripts in a moment, before a render that takes 10 machines.
# Without names it checks the reels in plan/order.txt. The checker is written in Blood (tools/reelcheck) and is built
# here the first time and after a change. Exits 1 when a reel has a mistake.
set -euo pipefail
cd "$(dirname "$0")/.."
tool=tools/reelcheck; made=$tool/build/reelcheck
blood=$(command -v blood || echo "$HOME/.blood/bin/blood")
if [ ! -x "$made" ] || [ -n "$(find "$tool" -maxdepth 1 -name '*.blood' -newer "$made")" ]; then
  [ -x "$blood" ] || { echo "check.sh needs Blood 0.0.28: https://github.com/anomalyco/blood" >&2; exit 2; }
  (cd "$tool" && "$blood" build -o build/reelcheck >&2)
fi
exec "$made" "$@"
