#!/bin/bash
# cloud.sh: from a committed reel to a scheduled one. GitHub renders, this computer mixes and uploads.
#   cloud.sh render <reel>...        push main, make sure GitHub has it, then start a "Render reel" run for each reel
#   cloud.sh after <reel>:<run>...   for each: wait for that run, then finish.sh (at most two at a time here) and look
#   cloud.sh look <reel>             contact sheet of the finished film, and its frozen or black moments
#   cloud.sh hear <reel>...          start "Hear film": are all spoken lines still understood in the finished film?
#   cloud.sh heard <run>             its result: every line below 0.8
#   cloud.sh ready "<subject>" [file...]   rebuild and test the plan, commit it with these files, push
# Many connections to GitHub stall here, so every call is given up early and tried again. PYTHON is a Python with soundfile and scipy.
set -uo pipefail
self=$(cd "$(dirname "$0")" && pwd)/cloud.sh; cd "$(dirname "$self")/.."
REPO=campusloop-space/social-media-reels-posts; OUT=${OUT:-$HOME/.cache/campusloop-cloud}; mkdir -p "$OUT"
again() { local secs=$1 i; shift; for i in 1 2 3 4 5 6 7 8; do timeout "$secs" "$@" 2> /dev/null && return 0; done; return 1; }
push() { again 40 git push -q origin HEAD:main; [ "$(again 8 git ls-remote origin refs/heads/main | cut -f1)" = "$(git rev-parse HEAD)" ] || { echo "NOT PUSHED" >&2; return 1; }; }
short() { grep -oE '^[a-z]+-[0-9]+' <<< "$1"; }

render() {
  push || return 1
  local reel; for reel in "$@"; do
    [ -z "$(git status --short "reels/$reel")" ] || { echo "$reel has changes that are not committed"; continue; }
    echo "$reel $(again 12 gh workflow run render-reel.yml -R $REPO -f reel="$reel" | tail -1)"
  done
}
after() {
  local reel=${1%%:*} run=${1##*:} end=$((SECONDS + 6600)) state= slot
  while [ $SECONDS -lt $end ]; do
    state=$(timeout 12 gh run view "$run" -R $REPO --json status,conclusion --jq '.status+" "+.conclusion' 2> /dev/null)
    case $state in "completed success") break;; completed*) break;; esac; sleep 25
  done
  [ "$state" = "completed success" ] || { echo "$reel: not rendered: $state"; return 1; }
  while :; do for slot in 1 2; do exec 9> "$OUT/slot$slot"; flock -n 9 && break 2; done; sleep 4; done
  RUN=$run timeout 1500 engine/finish.sh "$reel" 9>&- > "$OUT/$reel.log" 2>&1 || { echo "$reel FAILED"; tail -3 "$OUT/$reel.log"; return 1; }
  grep -E "loudness|uploaded|website" "$OUT/$reel.log"; look "$reel" 9>&-
}
look() {
  local video seconds sheet; video=$(ls reels/"$1"/*.mp4 | head -1); sheet=$OUT/$(short "$1").jpg
  seconds=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$video")
  ffmpeg -v error -y -i "$video" -vf "fps=$(python3 -c "print(40 / $seconds)"),scale=240:-1,tile=10x4" -frames:v 1 "$sheet" &
  timeout 110 ffmpeg -hide_banner -nostats -threads 4 -i "$video" -vf "scale=270:-1,freezedetect=n=0.0006:d=0.8,blackdetect=d=0.2:pix_th=0.06" -an -f null - 2>&1 | grep -oE "(freeze_(start|duration)|black_start).*"
  wait; echo "$sheet"
}
hear() { again 15 gh workflow run hear-film.yml -R $REPO -f "reels=$(python3 -c 'import json, sys; print(json.dumps(sys.argv[1:]))' "$@")" | tail -1; }
heard_one() {
  local id end name log i; IFS=$'\t' read -r id end name <<< "$1"
  for i in 1 2 3 4 5 6 7 8; do log=$(timeout 9 gh api --allow-escape-sequences "repos/$REPO/actions/jobs/$id/logs" 2> /dev/null) && [ -n "$log" ] && break; done
  log=$(sed 's/^[^ ]* //' <<< "$log" | tr -cd '[:print:]\n\200-\377' | grep -E '^(LOST|    ) [a-z]+[0-9]+[a-z]? [0-9.-]+ ')
  echo "== $name: $end, $(grep -c . <<< "$log") lines compared
$(awk '{s = ($1 == "LOST") ? $3 : $2; if (s + 0 < 0.8) print}' <<< "$log")"
}
heard() {
  again 15 gh run view "$1" -R $REPO --json jobs --jq '.jobs[] | [.databaseId, .conclusion, .name] | @tsv' > "$OUT/jobs"
  tr '\n' '\0' < "$OUT/jobs" | xargs -0 -P 10 -I{} "$self" heard_one {}
}
ready() {
  local subject=$1 cover; shift
  python3 plan/schedule.py | tail -1 && python3 plan/test_post.py && python3 plan/test_originals.py || return 1
  git add plan "$@"; for cover in reels/{dk,sf}-*/cover-540.jpg; do [ -f "$cover" ] && git add "$cover"; done
  git commit -qm "$subject"${TRAILER:+$'\n\n'"$TRAILER"}; push && echo "pushed $(git rev-parse --short HEAD)"
}
case ${1:-} in after) shift; for one in "$@"; do after "$one" & sleep 3; done; wait;; render|look|hear|heard|heard_one|ready) "$@";; *) sed -n '2,9p' "$self"; exit 2;; esac; exit  # nothing after this line is read, so an edit during a long wait does no harm
