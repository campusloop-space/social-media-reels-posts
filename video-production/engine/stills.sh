#!/bin/bash
# stills.sh <reel> <t1,t2,...> [cols] : fresh stills + sheet (small, for looking)
# Two runs at a time on this computer, the next one waits: WORKERS=2 is the number of browsers of one run.
set -eo pipefail; H="$(cd "$(dirname "$0")" && pwd)"; D="$H/../reels/$1/build/stills"; mkdir -p "$D"
while :; do for i in 1 2; do exec 9>"${TMPDIR:-/tmp}/campusloop-stills-$UID.$i"; flock -n 9 && break 2; done; sleep 1; done
find "$D" -name '*.jpg' -delete
node "$H/render.mjs" "$1" --w "${WIDE:-450}" --h "${HIGH:-800}" --workers "${WORKERS:-4}" --aa 2 --stills "$2" 2>&1 | { grep -v "^still\|^    at\|^$" || true; } | cut -c1-400; "$H/sheet.sh" "$1" "${3:-6}" 330
