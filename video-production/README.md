# CampusLoop video production

Everything needed to make CampusLoop reels in code: a Three.js reel engine, offline voices, an audio mixer,
a parallel cloud render and the skills that drive them.

    engine/             renderer, characters, campus world, effects, captions, voice, mix
    reels/<date-slug>/  one folder per reel: script.json, scene.js, analysis.md, caption.txt, final MP4
    skills/             our own video skills
    skills.json         our skills plus the community video skills we use, with their sources
    setup.sh            installs everything
    install-skills.sh   puts all skills into .claude/skills for Claude Code

## Set up

Needs Node 22+, [uv](https://docs.astral.sh/uv/) and ffmpeg.

    ./setup.sh

Then open this folder in Claude Code and ask for a reel. `aura-walk-reel` is the skill for the style below.

## Reels

| Reel | Length | Idea |
|---|---|---|
| [End-Sem Aura](reels/2026-12-29-end-sem-aura/) | 40 s | Exams walk into campus as giants. Everybody panics. One student finishes their chai first. |

## Make one by hand

    R=reels/2026-12-29-end-sem-aura
    .venv/bin/python engine/tts.py $R/script.json $R/build/voice
    .venv/bin/python engine/mix.py $R/script.json <instrumental.wav> $R/build/voice $R/build/mix.wav
    engine/stills.sh 2026-12-29-end-sem-aura 0.4,8.6,25.9,28.9,35.5,39.8

Commit and push the reel, because the cloud render uses what is on `main`. Then:

    gh workflow run render-reel.yml -f reel=2026-12-29-end-sem-aura     # frames, 20 machines
    gh run download <run id> -D /tmp/chunks                             # when it has finished
    mkdir -p $R/build/chunks
    find /tmp/chunks -name 'c*.mp4' -exec cp {} $R/build/chunks/ \;
    node engine/render.mjs 2026-12-29-end-sem-aura --join

## Rules

- Another creator's reel may inspire rhythm and look. Characters, story, lines and voices are always ours.
- Source videos, separated audio and voice models stay out of git.
- The brand is shown, not announced. Claim only features that exist.
- Community skills keep their own licences and are installed from their own repos, not copied here.
