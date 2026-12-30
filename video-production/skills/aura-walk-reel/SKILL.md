---
name: aura-walk-reel
description: Make a 30-45 s beat-locked "aura walk" reel for CampusLoop - a calm student walks through campus chaos while giant exams react - rendered with this folder's Three.js engine. Use for aura farming, slow-walk, giant or "everybody X, except me" college reels.
---

# Aura walk reel

One calm person, one huge threat, one beat. The engine is in `video-production/engine`. The worked example is
`video-production/reels/2026-12-29-end-sem-aura`; copy its `script.json` and `scene.js` to start.

## 1. Read the beat before writing

1. Put the reference in `reels/<date>-<slug>/reference/` (ignored by git). Split it:
   `.venv/bin/demucs --two-stems vocals -o reference/stems reference/ref.wav`. `no_vocals.wav` is the beat.
2. Find the tempo, the drops and the silences. Write them into `script.json` under `beat`.
3. Look at contact sheets of the reference. Note what each shot does, not what it shows.
4. Write `analysis.md`: structure, sound, look, what you keep, what you change.

Keep only rhythm and pacing. Never reuse the other creator's characters, place, lines, captions or voice.
Say who owns the beat when you hand over: a business account can be muted for it.

## 2. Write the script

- Rule in the first 2 s: "In my college, everybody <reacts> when <college fear> walks in. Except me."
- Name threats students already joke about: end-sems, backlogs, 75% attendance, viva, lab files, placements.
- 8 to 10 s of speech in total. Lines of one to four words.
- The hero has one ordinary object (chai, a tiffin, earphones). It returns in the punchline.
- Put the punchline inside the silence, never over a drop.
- Reverse the rule at drop two, then add one last joke in the final three seconds.
- The brand stays in the picture: hoodie letter, flyer, a shape seen from above, a phone in the last second. Never in the voice.
- Mention only features that exist on campusloop.space.

## 3. Build the shots

`scene.js` calls `shot(from, to, draw)`. Every frame is a pure function of time, so any frame can be rendered alone.

- Put `from` and `to` on the beat grid. Feet land on drops.
- The hero walks at the camera at constant speed; the camera moves back with them.
- Scale: show a foot before a body and a body before a face.
- Change something every two beats: size, angle, light or who is in frame.
- Leave the bottom 20% and the right edge clear for Instagram's buttons.
- Colours: #9D6CFF, #D19EFF, #7C3AED on blue-black. Warm light only on skin, chai and windows.

## 4. Voice and mix

`engine/tts.py` reads the `ipa` field, so write phonemes by hand. Then `engine/mix.py`.
Transcribe the mix with a speech model. If it hears the wrong word, change the voice before the pitch:
pitching a voice down more than about three semitones made "syllabus" unreadable.
Target −14 LUFS and a true peak under −1 dBTP.

## 5. Look before you render

`engine/check.sh <reel>` finds unknown sound effects, missing voices, late captions and a song that is too short. Run it before every render.

`engine/stills.sh <reel> <t1,t2,...>` renders small frames and one contact sheet. Take one at 60% of every shot and check:
faces lit, nobody cropped, captions off faces, giants fully readable, no hard edges in the glow.

## 6. Render

Full size is about 1200 frames and too slow for one CPU. Push the reel, then:

    gh workflow run render-reel.yml -f reel=<folder>
    gh run download <run id> -D /tmp/chunks
    find /tmp/chunks -name 'c*.mp4' -exec cp {} reels/<folder>/build/chunks/ \;
    node engine/render.mjs <folder> --join

Watch the finished file once at normal speed, then check duration, streams and loudness with ffprobe and ffmpeg.

## 7. Post

Only when asked, and only to the account named. Caption: hook, tease, one either/or question, soft pointer to the site,
six to eight hashtags. Instagram needs a public MP4 address; the raw GitHub link works.
