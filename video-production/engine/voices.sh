#!/bin/bash
# voices.sh <run id> [prefix]: fetch the voices that a "Speak reel" run has finished, put each into its reel's build/voice, and list the
# lines that speech recognition did not understand well. Prefix is voice (default) or voice-hi. A second call goes on where the first ended.
set -euo pipefail; cd "$(dirname "$0")/.."; run=$1; prefix=${2:-voice}; repo=campusloop-space/social-media-reels-posts
new=$HOME/.cache/campusloop-voices/$run; mkdir -p "$new"
for try in 1 2 3 4 5; do timeout 12 gh api "repos/$repo/actions/runs/$run/artifacts?per_page=100" --jq ".artifacts[] | select(.name | test(\"^$prefix-[0-9]+\$\")) | .name" > "$new/names" && break; done
fetch() {  # one artifact, unless it is here already
  [ -d "$new/$1" ] && return 0
  local part; part=$(mktemp -d "$new/.part-XXXXXX")
  for try in 1 2 3 4 5; do timeout 60 gh run download "$run" -R "$repo" -n "$1" -D "$part/$try" 2>/dev/null && mv "$part/$try" "$new/$1" && return 0; done
  echo "$1: not downloaded" >&2
}
while read -r name; do fetch "$name" & while [ "$(jobs -rp | wc -l)" -ge 6 ]; do sleep 0.3; done; done < "$new/names"; wait
for folder in "$new"/*/*/build/voice; do
  [ -d "$folder" ] || continue
  [ -f "$folder/heard.json" ] || { echo "$folder: the lines were not checked, so they stay here"; continue; }
  reel=$(basename "$(dirname "$(dirname "$folder")")"); mkdir -p "reels/$reel/build/voice/takes"; cp "$folder"/*.wav "reels/$reel/build/voice/"; cp "$folder"/takes/*.wav "reels/$reel/build/voice/takes/" 2>/dev/null || true
  python3 - "$folder/heard.json" "reels/$reel/build/voice/heard.json" "$reel" <<'P'
import json, os, sys
new, kept, reel = sys.argv[1:]
heard = json.load(open(new)); old = json.load(open(kept)) if os.path.exists(kept) else {}
json.dump({**old, **heard}, open(kept, "w"), ensure_ascii=False, indent=1)
print(reel, len(heard), "lines"); [print("  weak" if one["score"] < 0.8 else "  no end", key, one["score"], "|", one["wanted"], "->", one["heard"]) for key, one in heard.items() if one["score"] < 0.8 or one.get("end", 1) < 0.6]
P
done
