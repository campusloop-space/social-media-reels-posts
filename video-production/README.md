# CampusLoop video production

Everything needed to make CampusLoop reels in code: a Three.js reel engine, offline voices, an audio mixer,
a parallel cloud render and the skills that drive them.

    engine/             renderer, characters, campus world, effects, captions, voice, mix
    reels/<date-slug>/  one folder per reel: script.json, scene.js, analysis.md, caption.txt, final MP4
    stories/            how to write a reel as one text file, and the plot of the series ROOM 217
    music/              list of the recorded tracks with their licences
    plan/               what is posted when
    tools/reelcheck/    finds mistakes in reel scripts before a render, written in Blood
    studio/             the dashboard at studio.campusloop.space, to watch and manage the reels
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

The `cl-*` stories, the `tk-*` conversations and the `rm-*` episodes of [ROOM 217](stories/series/ROOM-217.md) are written as
text files and rendered in the cloud. [The posting plan](plan/README.md) lists them all.

## Write a story reel

A story reel is one `story.txt`: a header with the title, mood and caption, then one line per shot. The engine does the staging,
camera, voices, captions, music and sound. [The guide](stories/README.md) has every place, pose, camera and effect.

    engine/story.sh cl-01-semester-wrapped                  # the whole reel on this machine
    MAKE=sheet engine/story.sh cl-01-semester-wrapped       # one still per shot, to check the framing first

In the cloud, one machine per reel, from what is on `main`:

    gh workflow run render-stories.yml -f reels='cl-01* cl-02*' -f make=sheet
    gh workflow run render-stories.yml -f reels='cl-*' -f make=reel -f release=stories-02

The videos and covers go to the release, not into git. `plan/schedule.json` points at them.

## Post

`plan/post.py` posts the reel that is due, or the oldest missed one, through [Composio](https://composio.dev). It never posts a reel
twice, keeps two hours between posts and only touches the account named in `schedule.json`. Run it from cron. The Composio key is read
from `~/.config/composio/consumer-key`, never from this repo.

    python plan/post.py --dry-run     # what would go out now
    python plan/test_post.py          # its tests, without network

[The studio](studio/README.md) is the dashboard for all of this: watch every reel, move, hold or rewrite one, and see its numbers. Its
changes lie over `plan/schedule.json` and stay on the computer that posts.

    python studio/test_studio.py      # its tests, without network

## Make one by hand

    R=reels/2026-12-29-end-sem-aura
    .venv/bin/python engine/tts.py $R/script.json $R/build/voice
    .venv/bin/python engine/mix.py $R/script.json <instrumental.wav> $R/build/voice $R/build/mix.wav
    engine/stills.sh 2026-12-29-end-sem-aura 0.4,8.6,25.9,28.9,35.5,39.8
    engine/check.sh 2026-12-29-end-sem-aura     # effects, voices, captions, song length; without a name, every planned reel

`check.sh` needs [Blood](https://github.com/anomalyco/blood) 0.0.28. Its tests: `cd tools/reelcheck && blood test`.

Commit and push the reel, because the cloud render uses what is on `main`. Then:

    gh workflow run render-reel.yml -f reel=2026-12-29-end-sem-aura     # frames, 10 machines
    gh run download <run id> -D /tmp/chunks                             # when it has finished
    mkdir -p $R/build/chunks
    find /tmp/chunks -name 'c*.mp4' -exec cp {} $R/build/chunks/ \;
    node engine/render.mjs 2026-12-29-end-sem-aura --join

For many reels in a row `engine/cloud.sh` does the same with less waiting: `render` starts the runs, `after` finishes one as soon as it is
rendered, `hear` checks that every spoken line survives the music, `ready` puts it into the plan. Without words it explains itself.

## Rules

- Another creator's reel may inspire rhythm and look. Characters, story, lines and voices are always ours.
- Source videos, separated audio and voice models stay out of git.
- The brand is shown, not announced. Claim only features that exist.
- Community skills keep their own licences and are installed from their own repos, not copied here.
