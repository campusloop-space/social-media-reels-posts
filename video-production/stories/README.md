# Writing a story reel

One reel is one text file: `reels/<name>/story.txt`. `engine/story.sh <name>` turns it into a finished MP4 with voice,
captions, music, sound effects and 3D animation. No code is needed for a new reel.

    slug: guard-uncle
    title: Guard uncle asks my name every night
    hook: HE ASKS MY NAME / EVERY NIGHT
    mood: romance
    caption: Three years. Same three questions.
     Every following caption line starts with one space.
    ---
    gate.night | ws in | guard@0,-2.4:hold me@midL:stand:sleepy | sign=HOSTEL GATE ; fx=cover | Every night, guard uncle asks *my name.*
    .          | cu me -12 | me@midL:palm:flat | big=3/*YEARS* | *Three years.* I thought he had a bad memory.

Each line after `---` is one shot with five fields separated by ` | `:

**place.light | camera | people | extras | words**

A `.` repeats the previous place or the previous people. A `-` leaves a field empty. Words must not contain `|`.

## Place and light

Places: `room class hall library mess corridor terrace gate office stage quad river void podcast home cutaway`.
Lights: `day dusk night tube lamp eerie red gold show`.

## Camera

    cu ecu ms fs low hi back pov top     one person: cu me, optional angle in degrees: cu me -14
    two ots duel                         two people: two me pal
    insert                               a prop: insert phone
    ws rev                               the whole place, and the opposite view
    at:x,y,z>x,y,z:fov                   a free camera: position, target, lens
    go:x,y,z>x,y,z:fov                   one long take: each go shot flies on from where the last one ended

Add moves: `in out orbit orbitL rise fall tilt up hand whip snap dutch`. `x0.8` or `x1.2` changes the distance.

## People

`who@spot:pose:face`, with these optional parts in this order:

    me@midL>door:run:shock     walks from one spot to the other
    ~pal                       looks at pal
    ^180                       turns the body
    #beanie                    hat: beanie party guard cook pot phones goggles mask grad
    *1.4                       size
    +MONDAY@0,-15:strong:stern*5.5     a giant with its name on the chest

Cast: `me pal her her2 topper senior fresher sis prof guard cook hr hr2 twin old gamer thali owl jugaad caped deadline proxy mom papa x0..x7`.

Poses: `stand sit desk write type phone think shock cheer palm shrug cross point wave offer hold hug pray look down sip
strong fist six7 dance walk sneak run floor floorphone sleep nod lie liephone kneel beg bow knee`.

Faces: `calm flat grin smile cool worry shock o sad sleepy asleep angry side sideL love talk down up`.

Spots have names in every place (`mid midL midR front ...`, see `spots` in `engine/web/sets.js`), or use `x,z,degrees`.

## Extras, separated by ` ; `

    phone=Title/<received/>sent/#big/card@me     a phone in a hand; add ! to turn it to the camera
    sheet= letter= open= laptop= idcard= ...     other props with text, also maggi samosa samosas covered mic guitar kettle bag umbrella chai kite
    big=THREE/*YEARS*                            large 3D words; {red} {pink} {violet} change the accent colour
    board= sign= menu= led=                      text that belongs to the place
    tag=TOPPER/9.8 CGPA                          a name tag, as in a street interview
    fx=drop,boom,shake,glitch,petals,rain        picture effects
    sfx=ding,knock+0.4                           sounds, with an optional delay
    fx=cover                                     this shot becomes the cover picture

## Words

`pal: Bro, stop.` is spoken by pal. A line without a name is the narrator. `*Stars*` mark the word that is stressed in
the captions. `[1.2]` is a silent pause in seconds. Hindi in Devanagari is spoken by Hindi voices.

Mouths follow the voice in every reel (`engine/mouth.py`).

## Talking reels

`style: talk` in the header turns a story into a conversation. There is no narrator, shots follow the voices and not the
beat, and people act: hands move with each phrase, stressed words get a nod, and everybody looks at whoever speaks.

    podcast.show | two her me x1.04 in | her@host me@guest | tag=GUEST/100% attendance | her: How? // me: I go to *class.*

- ` // ` puts several lines, or pauses, in one shot.
- `pal: ^No!` interrupts: it starts before the other line is over.
- `me: {0.9} Fine.` says one line slower (or faster) than the rest.
- `_` keeps the normal pose when only the face changes: `me@guest:_:sad`.

More header keys, all optional:

    voices: me=am_puck+hm_psi/1.0 her=af_heart    voice for each person; a + mixes two voices, the number is the speed
    names: mom=Maa                                name shown above the words of somebody who is not in the picture
    phone: mom                                    sounds like a phone call whenever that person is not in the shot
    amb: room                                     sound of the place: room night cafe quad
    music: 0.4                                    music level under the voices
    overlay: rec                                  camera frame with a running clock

Hindi words that the English voices get wrong have their own pronunciation in `engine/say.py`.

Look at the voices first: `MAKE=sound` makes only `build/mix.wav`. Close-ups need the eyes and the mouth free, so hold
phones low and never put a hand or a microphone in front of a face. `python engine/test_talk.py` checks the syntax of all
stories.

Props and furniture with rounded shapes are modelled in [Sculta](https://github.com/wrong-nebula/sculta): sources in
`engine/models/*.sculta`, exported files in `engine/web/models/*.glb`.

## Recorded music

Without a `track` the engine composes the music from the mood. With one it lays a recorded track under the story and starts it
so that its strongest rise falls on the first `fx=drop` shot:

    track: sneaky-snitch                       one track for the whole reel
    track: sneaky-snitch at-rest@8             another one takes over at shot 8

`music/library.json` lists the tracks with their authors and licences. The files come from the `music-01` release. A track
marked `private` may be used in a reel but not passed on, so it is not in this repo: put it in `music/private/` yourself.
`plan/schedule.py` adds the credit that a CC BY track needs to the caption. `python engine/test_track.py` runs the tests.

A finished reel gets new music without a new render:

    engine/remix.sh cl-05-alarm-boss finished.mp4 out.mp4
    gh workflow run render-stories.yml -f reels='cl-05-*' -f make=remix -f release=stories-02

## Series

`series: room-217` loads the shared header `series/room-217.txt`. `episode:` fills the badge, `next:` the closing card.
[ROOM 217](series/ROOM-217.md) has the plot, the people and what each episode ends on.

## What makes one work

1. The impossible rule or the premise is spoken and on screen within 1.5 seconds.
2. One person wants one thing, and it costs them.
3. Three steps, each worse.
4. The turn comes at about 70 % and was planted earlier.
5. The last line is short and changes what came before.
6. 60 to 80 words, 10 to 13 shots, 22 to 34 seconds.

Look first, render second: `MAKE=sheet engine/story.sh <name>` draws one still per shot.
