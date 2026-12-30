#!/bin/bash
# remix.sh <reel> <finished.mp4> <out.mp4> : give a finished reel a new soundtrack without drawing it again
#
# Makes the voices and the mix from story.txt once more and puts them under the picture of the finished video.
# Stops if the new timing does not fit that picture. PYTHON and MODELS work as in story.sh.
set -euo pipefail
engine="$(cd "$(dirname "$0")" && pwd)"
reel="${1:?usage: remix.sh <reel> <finished.mp4> <out.mp4>}"
video="${2:?usage: remix.sh <reel> <finished.mp4> <out.mp4>}"
out="${3:?usage: remix.sh <reel> <finished.mp4> <out.mp4>}"
dir="$engine/../reels/$reel"

MAKE=sound "$engine/story.sh" "$reel"
seconds() { ffprobe -v error -select_streams "$1:0" -show_entries stream=duration -of csv=p=0 "$2"; }
drawn=$(seconds v "$video")
mixed=$(seconds a "$dir/build/mix.wav")
if ! awk -v a="$drawn" -v b="$mixed" 'BEGIN { d = a - b; exit !(d < 0.06 && d > -0.06) }'; then
  echo "$reel: the picture lasts $drawn s but the new sound $mixed s. Render the reel again." >&2
  exit 1
fi
ffmpeg -y -v error -i "$video" -i "$dir/build/mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
echo "remixed $out"
