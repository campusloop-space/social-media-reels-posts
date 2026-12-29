---
name: "cartoon-3d-short"
description: "Make a 55-70 s vertical cartoon story Short: flat 2D ink-outlined characters in a colourful painted 3D world, rendered with three.js in Remotion, with narration, SFX and a march score."
---

# Cartoon 3D story short (three.js + Remotion)

Source: github.com/mromidev/claude-animated-shorts (MIT). Proven example: **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step. Use when asked for a video "like the bridge video", "in that cartoon 3D style", a history/science story Short with cartoon characters in a 3D world, or "use the cartoon short skill".

## 0. Setup (every new session; the code is NOT bundled in this skill)
1. `git clone --depth 1 https://github.com/mromidev/claude-animated-shorts skill-src/cas` in the working directory. Below, `$CAS` = that folder. It holds `templates/bridge/` (full three.js source), `templates/audio/` (synth SFX/music/mix), `templates/scripts/` (stills, side-by-side sheets, merge, QA), `references/` (STYLE_BIBLE.md, reports/*.md, frames/, sheets/).
2. Read `$CAS/references/STYLE_BIBLE.md` and skim `$CAS/references/reports/` before scripting.
3. Remotion project: `npm init -y && npm i remotion @remotion/cli @remotion/bundler @remotion/renderer @remotion/three three @react-three/fiber react react-dom typescript @types/three`. Create `src/index.ts` (registerRoot) and `src/Root.tsx`; copy `$CAS/templates/bridge/` to `src/videos/<name>/`, `$CAS/templates/scripts/` to `scripts/`, `$CAS/templates/audio/` to `<name>-audio/`. Register a composition (1080x1920, 30 fps) from `Bridge.tsx`. Use `$CAS/templates/sandbox_index_example.tsx` as the entry pattern.
4. Kenney CC0 props are loaded from `public/bridge/kenney/<name>.glb` (list in world.ts `KENNEY`). They are NOT in the repo; missing models are silently skipped (loader catches). If kenney.nl is unreachable from the shell, either ask the user to attach the Nature Kit / Mini Market .glb files or build without them (add procedural trees/bushes in build.ts so the town isn't bare).
5. Cloud/Linux fixes to the templates:
   - `scripts/bridge-stills.mjs`: replace the Windows Chrome path with `require('playwright').chromium.executablePath()` (pre-installed Chromium); use `chromiumOptions: { gl: "swangle" }` when there is no GPU (slower but works). Same for the final render: `--browser-executable <path> --gl=swangle`.
   - Drop the Windows `TEMP`/`<big drive>` logic. Disk is a fixed allowance: after every bundle/render delete old `/tmp/remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders.
   - JS paths: forward slashes only.
   - Smoke-test first: render one still at scale 0.5 of the untouched bridge template before writing any new story.

## Rules
- The reference frames/sheets are private style study. Never upload, publish or send them. Never copy the reference channel's scripts, characters or shots; story, characters and voice are always our own. Never name that channel in voice-over or description.
- No captions or labels in the video. English only. Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560 (`--scale 1.3333`).
- Save after every step. Once the user approves the script, run the rest without stopping.

## Pipeline
1. **Topic and facts.** One surprising true story with a physical cause and effect (visual), plus an everyday analogy that explains it. Facts with sources at the top of `SCRIPT.md` (see `$CAS/templates/SCRIPT_example.md`). Verify facts by web search.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
   Show the script to the user for approval.
3. **Voice.** Generate `voice.wav` with whatever TTS is available (reuse the voice + word-timing method of the kinetic-explainer-video skill if it is installed), then word timings `words.json` (any speech-to-text with word times). Hand-fix the timings; everything is timed to words.json.
4. **Shot plan** in `story.ts` (copied from the template, renamed):
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes. `FLASH_AT`: white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`. `KICKS`: impact flip-shakes. `DOF`/`dofAt`: lens blur per beat. `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World.** `lights.ts` (LIGHTS + LOOK sky/river/cloud palette), `shade.ts` (two-tone shading, `untone()`), `build.ts` (town, houses, kit props recoloured, sight-line culling of anything blocking a camera), `paint.ts` (HD Canvas2D textures, seams as dark tints), `world.ts` (sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative).
6. **Characters.** `toon.ts` (Canvas2D `Pen` API, 600x1000 design canvas, soles at y=975, bean heads, stick limbs, plum variable-width outline, face library), `cast.ts` (camera-facing billboards, crowds, fx cards, blinks, walk cycles; all billboards on the `NOINK` layer), `cardshade.ts` (cards lit by scene light, no emissive).
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`). Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4). Every pixel parameter scales with output height / 1920.
8. **Sound** (`<name>-audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py). Event table → synthesized SFX plus an original score ducked under the voice. Output mix.wav (48 kHz, exact length), stems, cues.md. Lock picture timing first; any later timing change means re-running the sound.
9. **Look checks.** `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5` (`BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` renders a sandbox copy). Side-by-sides: `python scripts/sbs_sheet.py out.jpg --ours ... --ref $CAS/references/frames/...`. Send 1-3 sheets to a fresh verifier subagent that hasn't seen the work; ask for a ≤200-word verdict.
10. **Final render.** `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333` (plus browser/gl flags from Setup). Mux with `ffmpeg -i video.mp4 -i mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac final.mp4` (Remotion writes a silent track). QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` (black, white, frozen, pop frames, loudness, sheets). Fix everything it finds, then a deep audit by a fresh agent.
11. **Deliver.** SendUserFile the final mp4 plus a YouTube title, description and tags; write notes.

## Final look values (bridge after 4 verifier rounds; all already in templates/bridge/)
The look lives in these values; the story lives in story.ts / build.ts layout / cast.ts roles. Verifier scores at the end: colour day 7, golden 5-6, lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7.
- **Light presets** (`lights.ts`, sun camera-relative, frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos**: muted brick / cream / ochre / terracotta houses with plinth, cornice, sills, hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 %); ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth jumps from 1 %, fog tint 0.3 only far; character cards on `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt`): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12, park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post**: ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone map → grade; MSAA 4. Film grain OFF (reference has none; it quadruples file size).
- **Characters**: bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush, 14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only.
- **Camera**: cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f), flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:** world lines ~3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance; silhouettes, depth jumps and normal creases only; no line on wall/floor joins or the horizon; character cards never outlined by world ink. Character ink dark plum #201628-#2f1d28, thicker on the shadow side.
- **Colour:** day median luma ~.57, non-ink p5 ~.23, lit chroma C* p90 ~55, day sky top ~#5e93d9, horizon 1.28x brighter. Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:** DOF on ~1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on eyes; wides sharp. Fog = horizon colour, 25→420 m day, 20→360 m golden. Bloom only on HDR emissives (threshold 1.0).
- **Camera:** hard cuts on big jumps, else smootherstep glides 18-40 f, peak ≤25 px/f at 720p; holds push in 0.15-0.35 %/f, 0.6 %/f on punch words; rolls 4-5°; no hand-held float; impact shakes flip sign every frame, decay over 7 f.
- **Characters:** ~3.5 head-heights, legs 1.4 HH, stick limbs ~0.055 of head width, ink-dot hands, bean head (h/w ~0.93, narrower chin, pointier crown), no blush or eye highlights, faces at brightness ~.93, walk bob 3-7 %, lean 1-7°, planted feet, blinks every 0.5-2.3 s lasting 4 f.

## Look-match loop (for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives. Reports are the source of truth.
2. **Sandboxes, one owner per file.** Copy the project to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx`. Ownership: cam = story.ts; world = world.ts, lights.ts, shade.ts, grade.ts; mat = paint.ts, build.ts; char = toon.ts, cast.ts, cardshade.ts; post = ink.ts, Bridge.tsx, lensblur.ts. Agents edit only their own files and render stills from their sandbox entry.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up first, copies owned files only). Then `npx tsc --noEmit`, then re-sync every sandbox from main before the next round.
4. **Verify** with a fresh agent: side-by-side sheets, score each area /10 plus a numbered fix list with frame numbers. Map each fix to its file owner and resume that owner's agent with SendMessage.
5. Contracts between owners live in exported constants (`NOINK`, `dofAt`/`FOREGROUND`, `LIGHTS`/`LOOK`). Changing one means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour by material name in build.ts.
- Cameras end up inside houses: the sight-line culler removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten; ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution (stills at 0.5, final at 1.333). R3F clamps dpr ≥1, so 0.5 stills still render a 1080x1920 buffer.
- Every Remotion bundle copies `public/` into the temp folder and never deletes it; clean up between renders.
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- If sub-agents can't write files, ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders ran ~4 fps on a GPU (≈10 min for 67 s); software GL in the cloud is much slower, so render stills at 0.5 and only do the 2K pass once.
- Film grain made the 2K file 910 MB instead of ~250 MB and turns to mush on YouTube: keep it off.

## Readability traps (check every new prop/shot)
- A swing drawn as one rope that disappears behind the kid reads as a HANGING: always two ropes to a wide plank with the kid between them (`swingKid` in toon.ts), A-frame legs clearing the arc.
- Props closer than ~2 m to a lens become huge cut-off blobs; when a camera moves, re-check every prop near it.
- A foreground bush cut by the frame edge reads as a "green ball": foreground props must be recognisable or gone.
- Flags: use period-correct ones (St George's cross for England 1831); red + yellow star reads as Vietnam's.
- Painted signs lit by a side sun go grey-blue: give sign faces an unlit material.
- Golden rim as an offset outer copy turns hats into picture frames: inner rim only, head/torso only.
- Railings at chest height through characters: lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.