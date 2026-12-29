---
name: "blockfolk-story-reel"
description: "Make a 30-60s vertical storytime reel or serialized episode with original blocky/voxel 3D characters, AI narration, word-synced captions, music, SFX, cinematic camera grammar and cliffhangers. Use for 'In my town/college…' rule stories, CampusLoop reels and CampusLoop Originals episodes."
---

# Blockfolk story reel (v4)

A reel is one `story.json` rendered by the Blockfolk engine: Three.js in headless Chromium, offline Kokoro TTS, a
synthesized score or a BGM file, built-in and Openverse CC0 SFX, and ffmpeg. There's no video model and no stock footage.

## 1. Get the engine (once per session)
Use the first source that exists:
1. **Bundled `engine/` folder** next to this file (zip install). Copy it to `reelstudio/engine` and create `reelstudio/stories/`.
2. **The CampusLoop repo** (the private media repo; attach it with push access if you will post).
   Work in `voxel-reels/`: the engine is in `engine/`, reels in `reels/<date>-<slug>/`, rules in `RUNBOOK.md`,
   series in `ORIGINALS.md`, tests in `EXPERIMENTS.md`.
3. **The claude.ai Project "campusloop"** docs under `reel-engine/`. Write each doc to the same relative path.

Then run `bash engine/setup.sh`. It needs node 22+, python3, ffmpeg and Playwright Chromium, plus network access to npm, PyPI and GitHub.
`engine/README.md` is the full story.json schema (read it, including "v4 additions"). Put the brand logo at
`engine/web/logo.png` for the watermark and end card; it falls back to drawn rings.

## 2. Research, then write
Unless given a script: do 2-3 searches on what's trending for the audience this week. Formats:
- rule story ("In my college, <impossible rule>"; the best performer)
- serial episode
- confession
- puzzle
- relatable POV
- spooky legend
- a soft brand promo (rarely)

**Story craft:**
1. The rule or premise is spoken and on screen (`hookText`) within 1.5 s.
2. One specific person with a want, and a cost that hurts.
3. Three escalations, each worse.
4. A turn at about 70% that was planted earlier (show the object or line first).
5. A twist line under 8 words.
6. A comment prompt with a clear either/or choice.

Keep it to 30-50 s and 100-150 words, one short first-person sentence per shot, a cut every 2-3 s. Mark 1-2 words per line with `*stars*`.
Cut any line that only explains. Spell out what the voice might misread ("eight A M").

**Episodes (series):**
- Keep a canon list and re-read the last two episodes before writing; nothing may contradict them.
- Copy the cast JSON unchanged every time.
- Cold open on the last cliffhanger with `"recap": "<6-9 words>"`, and resolve it in the first third.
- End on exactly ONE cliffhanger type, rotated across episodes:
  - threat / ticking clock
  - information gap / reveal
  - emotional reversal
  - mirror
- Cut on the question, then add `"tbc": true` (freeze frame, desaturate, music drop, "TO BE CONTINUED...").
- `"series": {"name", "season", "episode"}` draws the badge; `searchCard.title` = "Next: <tease>".
- Post at fixed times.

**Camera grammar** (at least 6 shot types per reel; never the same type twice in a row):

| Purpose | Shot |
|---|---|
| Open a location | `establish` + `crane` |
| Dialogue | `twoshot`, then `ots` both ways, both cameras on one side of the line between the characters (180-degree rule) |
| Plant / payoff | `insert` on the object (`look: [x,y,z]`) |
| Threat | `low` / `worm` / `tiltup` |
| Helplessness | `high` |
| Realisation | `close` + `zoom` (dolly zoom) or `snapin` |
| Unease | `dutch: 12-18` + `handheld: true` |
| Reveal | `arc` |
| Energy | `whip` or `crash` |
| Final frame | `face` + `hold` |

At night or indoors, faces need `"fill": 2-2.5`.

**Look:** `"voxel": true`, `"pixel": 3` (crisp pixel-art look and about 6x faster renders). Set `"handle"` for the watermark.
Every reel gets an automatic end card with a plain search bar typing the brand name.
- Set `searchCard.query` / `site` / `tagline`.
- Set `"searchCard": false` to drop it.
- Never draw a search engine's logo or brand colours.

**Music:** the default is your own BGM track, placed at `engine/assets/bgm/default.mp3` (without it the synth score plays); `"bgm": "none"` gives the synth score (`mood`). Use per-shot `drop` / `swell`.

**Originality:** original stories and characters only. Never copy a creator's plot, and never draw known characters, mascots or
game avatars. For real places, keep it affectionate and fictional and never make real people or offices the villain.
Only claim product features that really exist.

## 3. QA before the full render
```
python3 engine/voice.py <story-dir>
node engine/render.mjs <story-dir> --stills <one time at 60% of every shot, plus the freeze and end card>
```
Tile the stills into one sheet and LOOK at it. Fix:
- cameras blocked by heads or furniture (move actors clear of desks; `ots` takes `side: -1`)
- dark faces
- cropped text
- empty frames

Story dirs must sit under the work root.

## 4. Render
`bash engine/make.sh <story-dir>` in the background. In pixel mode a 40 s reel takes about 3-5 minutes on 2 cores.
Re-encode for upload:
```
ffmpeg -i in.mp4 -c:v libx264 -crf 21 -preset medium -c:a aac -b:a 160k -movflags +faststart out.mp4
```

## 5. Verify and deliver
- ffprobe it: the duration matches the timeline, and both audio and video are present.
- Look at a contact sheet.
- Write the caption: a hook, a tease, one either/or comment prompt, a soft CTA and 6-8 hashtags.
  Episodes name the series and episode and say "Follow for the next episode".

## Posting (only when the user asks)
Instagram needs a public MP4 URL.
1. Commit the MP4 to a GitHub repo.
2. Composio `GITHUB_GET_RAW_REPOSITORY_CONTENT` returns `data.content.s3url`, a signed URL valid for 1 h.
3. `INSTAGRAM_POST_IG_USER_MEDIA` (REELS, video_url, caption).
4. `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` (max_wait_seconds 300).
5. `INSTAGRAM_GET_IG_MEDIA` for the permalink.

Post only to the account the user named. "Linking Reels" (the Watch-part-2 button) can only be set in the app.