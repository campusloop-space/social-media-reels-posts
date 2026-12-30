#!/bin/bash
# stills.sh <reel> <t1,t2,...> [cols] : fresh stills + sheet (small, for looking)
# Three runs at a time on this computer, the next one waits. Starting a browser takes longer than drawing a picture, so a run opens one
# for every three pictures, WORKERS at most. With a chrome-mesa beside CHROME_BIN it draws with Mesa, as the cloud does.
set -eo pipefail; H="$(cd "$(dirname "$0")" && pwd)"; D="$H/../reels/$1/build/stills"; mkdir -p "$D"
mesa="$(dirname "${CHROME_BIN:-/none/x}")/chrome-mesa"; if [ -x "$mesa" ]; then export CHROME_BIN="$mesa" GL_FLAGS="${GL_FLAGS:---use-gl=angle --use-angle=gl-egl}"; fi
times=(${2//,/ }); browsers=$(( (${#times[@]} + 2) / 3 )); most=${WORKERS:-2}; [ "$browsers" -le "$most" ] || browsers=$most
while :; do for i in 1 2 3; do exec 9>"${TMPDIR:-/tmp}/campusloop-stills-$UID.$i"; flock -n 9 && break 2; done; sleep 1; done
find "$D" -name '*.jpg' -delete
node "$H/render.mjs" "$1" --w "${WIDE:-450}" --h "${HIGH:-800}" --workers "$browsers" --aa 2 --stills "$2" 2>&1 | { grep -v "^still\|^    at\|^$" || true; } | cut -c1-400; "$H/sheet.sh" "$1" "${3:-6}" 330
