#!/bin/bash
# sheet.sh <reel> [cols] : tile build/stills into one contact sheet
set -e; D="$(cd "$(dirname "$0")/.." && pwd)/reels/$1/build"; C=${2:-6}; N=$(ls "$D"/stills/*.jpg | wc -l)
ffmpeg -y -v error -pattern_type glob -i "$D/stills/*.jpg" -vf "scale=${3:-360}:-1,tile=${C}x$(( (N+C-1)/C )):padding=6" -frames:v 1 -q:v 3 "$D/sheet.jpg"; echo "$D/sheet.jpg"
