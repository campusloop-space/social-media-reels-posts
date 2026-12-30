#!/bin/bash
# story.sh <reel> [workers] : story.txt -> finished <slug>.mp4 and cover.jpg
#
# MAKE=sound stops after build/mix.wav. MAKE=sheet only draws one still per shot into build/sheet.jpg, with estimated timing.
# PYTHON and MODELS can point at another interpreter and voice model folder.
set -euo pipefail
engine="$(cd "$(dirname "$0")" && pwd)"
reel="${1:?usage: story.sh <reel> [workers]}"
workers="${2:-4}"
dir="$engine/../reels/$reel"
python="${PYTHON:-$engine/../.venv/bin/python}"
models="${MODELS:-$engine/../models}"

mkdir -p "$dir/build"
"$python" "$engine/timeline.py" "$dir"
if [ "${MAKE:-reel}" = sheet ]; then
  times=$("$python" -c 'import json, sys; print(",".join("%.2f" % (s["at"] + (s["end"] - s["at"]) * 0.55) for s in json.load(open(sys.argv[1]))["shots"]))' "$dir/script.json")
  exec "$engine/stills.sh" "$reel" "$times" 7
fi

"$python" "$engine/tts.py" "$dir/script.json" "$dir/build/voice" "$models"
"$python" "$engine/timeline.py" "$dir" --voice "$dir/build/voice"
# Recorded music, or the composed score if the story names no track (exit code 4). A private track that is not on this machine
# (3) also falls back to the score, but not in the cloud: that reel would go into the release without its music.
status=0
"$python" "$engine/track.py" "$dir/script.json" "$dir/build/music.wav" || status=$?
if [ "$status" = 3 ] && [ -z "${CI:-}" ]; then status=4; fi
case $status in
  0) ;;
  4) "$python" "$engine/music.py" "$dir/script.json" "$dir/build/music.wav" ;;
  *) exit "$status" ;;
esac
"$python" "$engine/mix.py" "$dir/script.json" "$dir/build/music.wav" "$dir/build/voice" "$dir/build/mix.wav"
if [ "${MAKE:-reel}" = sound ]; then exit 0; fi

node "$engine/render.mjs" "$reel" --cover --aa 4
node "$engine/render.mjs" "$reel" --aa 2 --scale 0.8 --workers "$workers" --maxrate 7M --bufsize 14M
