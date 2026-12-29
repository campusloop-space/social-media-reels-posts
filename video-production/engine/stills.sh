#!/bin/bash
# stills.sh <reel> <t1,t2,...> [cols] : fresh stills + sheet (small, for looking)
set -e; H="$(cd "$(dirname "$0")" && pwd)"; D="$H/../reels/$1/build/stills"; mkdir -p "$D"; find "$D" -name '*.jpg' -delete
node "$H/render.mjs" "$1" --w 450 --h 800 --workers 5 --aa 2 --stills "$2" 2>&1 | grep -v "^still\|^    at\|^$" | cut -c1-400 || true; "$H/sheet.sh" "$1" "${3:-6}" 330
