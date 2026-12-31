# score: original film music for the animated reels

Seventeen cues, written for these reels as Python files and played by a small sampler on real recorded instruments. Every
melody, chord and rhythm is original, and every recording is in the public domain (CC0). A few sounds are computed. Nobody else can claim the
music, so no platform has a reason to mute it.

| file | length | use |
|---|---|---|
| `story-tender.mp3` | 80 s | sarcastic stories with a soft heart: pizzicato and clarinet, then felt piano and strings |
| `story-mischief.mp3` | 81 s | dry and swung: low clarinet, plucked strings, finger snaps, two stops for punchlines; warm in F from 50.0 s |
| `story-night.mp3` | 83 s | 2 a.m.: felt piano alone, a pad, tape noise; a second voice sits down beside it at 51.0 s |
| `story-festive.mp3` | 83 s | Lohri, kites, Pongal: big drum, claps, plucked strings, harmonium; one string alone from 48.5 s, drums again at 64.6 s |
| `story-hurry.mp3` | 80 s | exams, placements, running late: a clock, light drums, strings that push; a wall at 47.0 s, the gentle answer at 49.0 s |
| `story-romance.mp3` | 84 s | slow and shy: plucked steel strings, a cello line, all strings at 52.8 s |
| `story-home.mp3` | 82 s | an upright piano played a little unsure, fingers on a table; guitar and strings sit down beside it at 49.5 s |
| `story-climb.mp3` | 84 s | celesta and plucked strings go up and stop one step below the top; at 50.0 s the ground is gone and it floats; the missing step is the last note |
| `story-lullaby.mp3` | 86 s | a sleepy waltz: vibraphone, low horn, a bassoon that snores; a true lullaby from 51.0 s |
| `story-straight-face.mp3` | 83 s | a serious march for silly rules: bassoon, plucked strings, wood block, a counter bell; the hat comes off at 49.8 s |
| `seventyfive-comedy.mp3` | 75 s, loops | sneaky and quick; the band stops every 8 bars so that a joke can land |
| `seventyfive-love.mp3` | 75 s | the same melody, slow; ends on a chord that does not close (cliffhanger) |
| `daksha-lonely.mp3` | 80 s | night, forest: drone, breathy flute, solo piano |
| `daksha-wonder.mp3` | 80 s | the melody opens; one beat of silence, then the big moment at 45.0 s |
| `daksha-dark.mp3` | 80 s | metal pulse and low strings; the hit is at 60.0 s |
| `daksha-battle.mp3` | 80 s | big drums, fast strings, horns; break at 40.0 s, return at 48.0 s |
| `daksha-farewell.mp3` | 90 s | piano alone, then everybody, then one held violin note |

All files are 48 kHz stereo MP3 at 256 kbit/s, -16 LUFS, true peak under -1.5 dBTP.

## Cutting on the music

Beside each MP3 lies a JSON file with the same name:

- `sections`: name, start, end and what happens. Cut scenes on these times.
- `hits`: the moments that want a picture change.
- `stops`: silence or near silence, for a punchline or a held breath.
- `bars`: the start of every bar in seconds.
- `turn` (all story cues but `story-tender`): the second at which the warm half begins.

A told story turns quiet at 55 to 80 % of its length. `python -B cuts.py st-05` finds the parts of a cue for a reel, from
bar to bar, so that the warm half begins on the line after the longest pause in that span and the last chord rings at the
end. Which story has which cue, and why, is in [STORIES.md](STORIES.md).

The spans in `voice_room` are thinner between 1 and 4 kHz, so a speaking voice stays clear there. Put the music about
12 to 16 dB under a voice.

To loop `seventyfive-comedy`, repeat the decoded audio from 0.000 to 75.000 s. An MP3 player adds a short gap at the
seam; an editor or ffmpeg (which reads the encoder's gap information) does not.

## The melodies

- STORY: C F A G F# G D C. A cheeky climb, a wrong note that is put right, a leap that sighs back down.
- MISCHIEF: D F A G# A F D C#. Up on tiptoe, one wrong note, quickly down again. In F when it turns warm.
- NIGHT: B A B G, B A D A. It always starts a beat late, like somebody who does not want to wake the others.
- FESTIVE: D G B A G B, D B G. A jump and a turn, answered one step lower and at home again. No folk tune is quoted.
- HURRY: G C D Eb D C, D G. Five quick steps and a look back; slow and in E flat it is the answer.
- ROMANCE: F# E D A F#, G F# E B A. Three steps down and a shy look up, every line in the same rhythm.
- HOME: C E D, C E D G, F E D C D. Three notes, a pause, four notes, like somebody who counts keys. It gets home only after the turn.
- CLIMB: E F# G#, F# G# A#, G# A# B, D#. Three steps up, again from one step higher, and it never reaches the high E.
- LULLABY: Eb D Db Bb, C B Bb. In three, and it nods off in half steps.
- STRAIGHT-FACE: Bb Bb Bb, F E F, Eb D C D Bb. Three stamps, a nose in the air, back to the desk.
- SEVENTYFIVE: A E D C B C A G#. A leap up, a sneaking walk down, a last note that wants an answer.
- DAKSHA: D G A D C A G E. It has no third, so it can be lonely, bright or dark without changing a note. The missing
  third (F#) arrives in the big moment of `daksha-wonder` and is the last note of `daksha-farewell`. `daksha-dark`
  plays the melody with a bent fourth and sixth.

They are written down in `cues/themes.py`.

## Making it again

```
python -B samples.py                    # once: measures every recording, writes index.json next to the samples
python -B compose.py story-tender       # writes story-tender.mp3 and story-tender.json here
python -B compose.py daksha-dark --wav DIR    # also a 24-bit WAV and the note list, for checking
python -B check.py daksha-dark --wav DIR      # loudness, peaks, clicks, tuning, roughness, balance per section
```

It needs Python 3 with numpy, scipy and soundfile, and ffmpeg. One cue takes one to four minutes on one core. The same
code gives the same music every time.

| file | job |
|---|---|
| `samples.py` | which recordings make which instrument; true pitch, attack, length and loudness of each |
| `notes.py` | music as text (`D4:1~ G4:.5. [D4 F4]:2 r:1`), chords, tempo with rubato and held beats |
| `engine.py` | the players: velocity layers, round robins, slurs, slides, bow changes, breath, timing |
| `stage.py` | the hall (computed early reflections for each seat and a decaying tail), mix, bus compression, limiter |
| `cues/` | one file for each cue, plus the shared melodies (`themes.py`), seats (`kit.py`) and computed sounds (`made.py`) |
| `cuts.py` | the parts of a cue for a told story |
| `test_cuts.py` | about a minute: the four newest cues have a cut for every length from 48 to 62 s with a turn at 55 to 80 % |

## The recordings and their licences

Raw recordings are not in this repository. They are in `~/.local/share/campusloop-score/samples` (1.8 GB, 1849 WAV
files); set `CAMPUSLOOP_SCORE` to use another folder. The patterns in `samples.py` name the files that are used, and
`~/.local/share/campusloop-score/tools/getall.sh` downloads exactly those files again (list: `files.tsv`).

| library | licence | used for |
|---|---|---|
| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), Versilian Studios (Sam Gossner, Simon Dalzell; cutting by Elan Hickler, Soundemote) | CC0 1.0, `LICENSE` in the repository | violins, violas, cellos, contrabass (sustain, tremolo, pizzicato, spiccato), solo violin, flute, clarinet, bassoon, horn, the giant drum |
| [Versilian Community Sample Library (VCSL)](https://github.com/sgossner/VCSL), Versilian Studios | CC0 1.0, `LICENSE` in the repository and its README | upright piano, harp, tenor recorder, glockenspiel, vibraphone, strumstick, wine glasses, timpani, bass drums, frame drum, darbuka, conga, toms, cajon, wood block, claps, shaker, triangle, cymbals, gong, mark tree, anvil, brake drum |

Both licence files were read on 2026-12-31. CC0 asks for no credit and allows commercial use. No other recordings are
in the music. The hall, the air of the flute and a very quiet room tone are computed, and so are the sounds in
`cues/made.py`: they come from formulas in this folder, no recording is behind them, and nobody else has rights in them.

### Stand-ins

These libraries have no recording of the following instruments, so another one plays the part:

| part | what really plays |
|---|---|
| celesta | the soft glockenspiel, played an octave lower and darker |
| solo viola | the solo violin, recorded higher and bent down by a fourth |
| finger snaps | a single hand clap, shortened and raised |
| tanpura | a strumstick, four strings plucked in the tanpura's order |
| bansuri | a tenor recorder with slides and computed breath, a quiet flute under it |
| taiko | the giant mallet drum, toms and bass drum |
| felt piano | the soft layer of an upright piano, low-passed |
| low marimba | computed: three modes of a tuned wooden bar and a soft mallet |
| harmonium | computed: two reeds a hair apart, one an octave up, breathing bellows |
| warm pad, tape noise and wow | computed |
| dhol | the giant drum with mallet and hand, a stick on a high tom |
| tabla | a conga whose pitch bends up, a darbuka |
| tumbi | a strumstick, bent up and damped at once |
| santoor, guitar | the same strumstick, picked, with small tremolos |
| small cymbals | a triangle, damped |
| fingers on a table (`story-home`), side drum (`story-straight-face`) | a cajon, tuned up and damped |
| the counter bell of `story-straight-face` | the glockenspiel |
| the snoring of `story-lullaby` | a bassoon that slides and a cello tremolo |
| brushes | a shaker, short and soft |
| the one string of `story-festive`, the second voice of `story-night` | the solo violin, recorded higher and bent down |
| one cello | the cello section, narrowed |
| the clock of `story-hurry` | a wood block in two pitches |

## Limits

The cues were judged by measurement and by a listening model, not by a person. Listen once before a cue goes under a
film.
