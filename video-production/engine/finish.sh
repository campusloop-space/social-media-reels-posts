#!/bin/bash
# finish.sh <reel> [step...]: from a finished cloud render to a reel that is ready to post.
#   get    download the silent video and the cover of the newest "Render reel" run of this reel (or RUN=<id>)
#   sound  cut the song named in script.json, mix it with the voices and effects, and join it with the video
#   check  size, length, streams and loudness; stops when something is wrong
#   send   upload the video and the cover to the release that the poster reads
#   web    only for an episode of a series: a small video and a small cover for campusloop.space/originals (commit cover-540.jpg)
# Without steps it does all five. PYTHON is a Python with soundfile and scipy.
set -euo pipefail
cd "$(dirname "$0")/.."; reel=$1; shift || true; steps=${*:-get sound check send web}; dir=reels/$reel; made=$dir/build
PYTHON=${PYTHON:-python3}; RELEASE=${RELEASE:-aura-01}; REPO=campusloop-space/social-media-reels-posts
field() { python3 -c "import json,sys; s=json.load(open('$dir/script.json')); print(eval(sys.argv[1], {'s': s}))" "$1"; }
video=$dir/$(field "s['slug']").mp4

get() {
  local id=${RUN:-} new; new=$(mktemp -d "${TMPDIR:-/tmp}/reel-XXXXXX")
  [ -n "$id" ] || id=$(gh run list -R $REPO -w render-reel.yml -L 60 --json databaseId,displayTitle,conclusion --jq "[.[] | select(.displayTitle == \"Render $reel\" and .conclusion == \"success\")][0].databaseId")
  [ -n "$id" ] && [ "$id" != null ] || { echo "$reel: no finished render" >&2; return 1; }
  for try in 1 2 3; do timeout 400 gh run download "$id" -R $REPO -n video -D "$new/$try" && break; done
  mkdir -p "$made"; mv "$new/$try/build/silent.mp4" "$made/silent.mp4"; mv "$new/$try/cover.jpg" "$dir/cover.jpg"
}
sound() {
  if [ "$(field "'song' in s")" = True ]; then
    local file; file=$(field "s['song']['file']"); local from=music/private; [ -f "music/score/$file" ] && from=music/score
    $PYTHON engine/songcut.py "$dir/script.json" $from "$made/song.wav" && $PYTHON engine/mix.py "$dir/script.json" "$made/song.wav" "$made/voice" "$made/mix.wav"
  fi
  node engine/render.mjs "$reel" --sound > /dev/null
  local peak; peak=$(loudness | cut -d' ' -f2); python3 -c "import sys; sys.exit($peak < -0.2)" || return 0
  echo "$reel: peak $peak, so the mix goes down 1 dB"  # the compression can push one loud moment over the limit
  ffmpeg -v error -y -i "$made/mix.wav" -af volume=-1dB "$made/mix-low.wav"; mv "$made/mix-low.wav" "$made/mix.wav"; node engine/render.mjs "$reel" --sound > /dev/null
}
loudness() { ffmpeg -hide_banner -nostats -i "$video" -vn -af loudnorm=print_format=json -f null - 2>&1 | python3 -c "import sys,json; t=sys.stdin.read(); d=json.JSONDecoder().raw_decode(t[t.rindex('{'):])[0]; print(d['input_i'], d['input_tp'])"; }
check() {
  local want got loud; want=$(field "s['duration']"); got=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$video")
  [ "$(ffprobe -v error -show_entries stream=codec_name,width,height -of csv=p=0 "$video" | tr -s ',\n' ' ')" = "h264 1080 1920 aac " ] || { echo "$reel: wrong streams" >&2; return 1; }
  python3 -c "import sys; sys.exit(abs($want - $got) > 0.12)" || { echo "$reel: $got s instead of $want s" >&2; return 1; }
  loud=$(loudness)
  python3 -c "import sys; i, p = map(float, sys.argv[1:]); sys.exit(not (-17 < i < -12 and p < 0))" $loud || { echo "$reel: loudness $loud" >&2; return 1; }
  echo "$reel: ${got}s, $(du -h "$video" | cut -f1), loudness and peak $loud"
}
send() {
  local new; new=$(mktemp -d "${TMPDIR:-/tmp}/reel-XXXXXX"); cp "$video" "$new/$reel.mp4"; cp "$dir/cover.jpg" "$new/$reel.jpg"
  for try in 1 2 3 4 5 6; do timeout 600 gh release upload "$RELEASE" "$new/$reel.mp4" "$new/$reel.jpg" -R $REPO --clobber && { echo "$reel: uploaded"; return 0; }; done; return 1
}
web() {
  [[ $reel =~ ^(dk|sf)-[0-9]{3} ]] || return 0
  local small=$made/${BASH_REMATCH[0]}.mp4
  ffmpeg -v error -y -threads 4 -i "$video" -vf scale=720:1280 -c:v libx264 -preset slow -crf 24 -maxrate 1800k -bufsize 3600k -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$small"
  ffmpeg -v error -y -i "$dir/cover.jpg" -vf scale=540:960 -q:v 5 "$dir/cover-540.jpg"
  gh release view originals-web -R $REPO > /dev/null 2>&1 || gh release create originals-web -R $REPO -t "Originals for the website" -n "Small videos of the series for campusloop.space/originals." --latest=false || true
  for try in 1 2 3 4 5 6; do timeout 600 gh release upload originals-web "$small" -R $REPO --clobber && { echo "$reel: $(du -h "$small" | cut -f1) for the website"; return 0; }; done; return 1
}
for step in $steps; do case $step in get|sound|check|send|web) $step;; *) echo "unknown step $step" >&2; exit 2;; esac; done
