#!/bin/bash
# Puts every skill in skills.json into .claude/skills, so Claude Code finds them when opened in this folder.
#   ./install-skills.sh          own skills (from skills/) and community skills
#   ./install-skills.sh --own    own skills only, no network
# Community skills are linked from ~/.claude/skills when already installed there, else fetched from their repo.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .claude/skills
for dir in skills/*/; do
  name=$(basename "$dir")
  ln -sfn "../../skills/$name" ".claude/skills/$name"
  echo "own        $name"
done
[ "${1:-}" = "--own" ] && exit 0

failed=0
while read -r repo name; do
  [ -e ".claude/skills/$name" ] && { echo "present    $name"; continue; }
  if [ -d "$HOME/.claude/skills/$name" ]; then
    ln -sfn "$(readlink -f "$HOME/.claude/skills/$name")" ".claude/skills/$name"
    echo "linked     $name"
  elif npx --yes skills add "$repo" --skill "$name" --agent claude-code --yes </dev/null >/dev/null 2>&1; then
    echo "installed  $name ($repo)"
  else
    echo "FAILED     $name ($repo)" >&2; failed=1
  fi
done < <(node -e 'for (const g of require("./skills.json").community) for (const s of g.skills) console.log(g.repo, s)')
exit $failed
