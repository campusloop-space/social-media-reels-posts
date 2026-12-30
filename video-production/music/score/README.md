# score: original film music for the animated reels

Eight cues, written for these reels as Python files and played by a small sampler on real recorded instruments. Every
melody, chord and rhythm is original, and every recording is in the public domain (CC0). Nobody else can claim the
music, so no platform has a reason to mute it.

| file | length | use |
|---|---|---|
| `story-tender.mp3` | 80 s | sarcastic stories with a soft heart: pizzicato and clarinet, then felt piano and strings |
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

The spans in `voice_room` are thinner between 1 and 4 kHz, so a speaking voice stays clear there. Put the music about
12 to 16 dB under a voice.

To loop `seventyfive-comedy`, repeat the decoded audio from 0.000 to 75.000 s. An MP3 player adds a short gap at the
seam; an editor or ffmpeg (which reads the encoder's gap information) does not.

## The melodies

- STORY: C F A G F# G D C. A cheeky climb, a wrong note that is put right, a leap that sighs back down.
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
| `cues/` | one file for each cue, plus the shared melodies (`themes.py`) and seats (`kit.py`) |

## The recordings and their licences

Raw recordings are not in this repository. They are in `~/.local/share/campusloop-score/samples` (1.8 GB, 1849 WAV
files); set `CAMPUSLOOP_SCORE` to use another folder. The patterns in `samples.py` name the files that are used, and
`~/.local/share/campusloop-score/tools/getall.sh` downloads exactly those files again (list: `files.tsv`).

| library | licence | used for |
|---|---|---|
| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), Versilian Studios (Sam Gossner, Simon Dalzell; cutting by Elan Hickler, Soundemote) | CC0 1.0, `LICENSE` in the repository | violins, violas, cellos, contrabass (sustain, tremolo, pizzicato, spiccato), solo violin, flute, clarinet, bassoon, horn, the giant drum |
| [Versilian Community Sample Library (VCSL)](https://github.com/sgossner/VCSL), Versilian Studios | CC0 1.0, `LICENSE` in the repository and its README | upright piano, harp, tenor recorder, glockenspiel, vibraphone, strumstick, wine glasses, timpani, bass drums, frame drum, darbuka, conga, toms, cajon, wood block, claps, shaker, triangle, cymbals, gong, mark tree, anvil, brake drum |

Both licence files were read on 2026-12-31. CC0 asks for no credit and allows commercial use. No other recordings are
in the music. The hall, the air of the flute and a very quiet room tone are computed.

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

## Limits

The cues were judged by measurement and by a listening model, not by a person. Listen once before a cue goes under a
film.
