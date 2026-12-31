# The kit of "Seventy-Five"

One cast, one register, one counter and all places for the twelve episodes. This page is the contract: what is written here stays as it is, so that twelve films can be built at the same time.
The camera, light and look come from `../cine/film.js` (read `../cine/README.md` once). Everything is a pure function of the time `t`: no `Math.random`, nothing remembered between two frames.

Try things in the gallery: `engine/stills.sh zz-sf-kit 0.5,1.5 2` (one page per second, list in `gallery.js`). The film of episode 1 (`reels/sf-101-one-roll-number/scene.js`) is the example to copy from.

## A scene in ten lines

```js
import { series, cast } from '/seventyfive/kit.js';
import { classroom } from '/seventyfive/places/classroom.js';

export async function build(ctx) {
  const K = await series(ctx, { hour: 9 }), room = classroom(K), kabir = cast(K, 'kabir');
  K.counter = [{ line: 'n1', meher: 57.1, kabir: 54.5 }, { line: 'n4', meher: 56.6, kabir: 54.0 }];
  K.shot(K.T('n1'), K.T('p1'), (t, k, age) => {            // from the line n1 to the line p1; k runs from 0 to 1, age in seconds
    room.at(t, { clock: '9:20:00' });                       // first the place: it also sets sky, light and fog
    kabir.at(t, { ...room.seat(1, -3), pose: 'desk', face: 'stuck', say: true, look: [0, 1.6, -4] });
    K.rimFor(kabir.head(), { k: 0.8 });                     // light for a face, at most two in one picture
    K.cam(t, [-2.6, 1.4, -1.6], [-3, 1.2, 0.1], { fov: 46, focus: kabir.head() });
    return { counter: { blink: 'kabir' } };
  });
  return K.done();
}
```

Whatever a shot does not place is invisible in it. Times: `K.T('n1')` start of a line (0.10 s early), `K.after('n1', 0.2)` its end plus, `K.part('n1', 0.6)` a point inside, `K.word('n1', 'asleep')` when that word is spoken (a guess from its place in the text and the pauses at full stops and commas, right to about 0.15 s). Two helpers from `kit.js`: `up(t, from, to, fade)` and `beat(t, start, secs)` give 0..1.
`series(ctx, { measure: true })` prints triangles and draw calls of every picture. Limit: 300k triangles, 120 calls.

## The space

Metres, floor at y = 0, y up. A person is about 2.17 tall (eyes at 1.87 standing, 1.48 on a bench), because heads are big. `yaw` 0 looks to +z, `Math.PI` to -z; the person's own left is +x at yaw 0. Table tops 0.80, seats 0.42. A portrait at 1.6 m needs a `fov` of about 42. Keep faces out of the band between 66 % and 76 % of the height (captions) and out of the lowest 18 %.

## Cast: `cast(K, name, change)`

`meher kabir sir vicky tanvi guard maa warden`, and eighteen students: `student(K, n, { lite: true })`, `n` = 0..17 (the same person in every episode; `lite` for the back rows). `change` replaces parts of the look (`LOOKS` in `cast.js`):

| Change | What it does |
|---|---|
| `{ top: '#..', wear: 'tee' }` | other clothes: `hoodie shirt vest blazer tee kurta saree`; `bottom`: `jeans trousers shorts pyjama salwar none` |
| `{ shoe: 'slipper', wrong: true }` | slippers on the wrong feet; `shoeL`, `shoeR` one by one: `sneaker shoe slipper sock bare none` |
| `{ wetHair: true }`, `{ bagOpen: true }`, `{ bag: null }` | wet hair, open bag, no bag |
| `{ ear: 'one' }`, `{ ear: 'other' }`, `{ ear: null }` | only one earphone, or none (then use `wires`) |
| `{ slip: 'L', stampTurn: Math.PI / 2 }` | a sleeve that slides and the stamp of the Night Owl on that wrist: `p.slip(0..1)`, `p.stamp`. Turn: `PI / 2` back of the wrist, `-PI / 2` inside |
| `{ mask: null }` | the warden without the green mask |

Two looks of one person in one episode are two calls of `cast`. Make people once, outside the shots.

### `person.at(t, { ... })`

- place: `x y z yaw size`; `seat` height of a seat; `lift`
- body: `pose` (a name, `{ base: 'desk', lean: 0.3 }`, or `[a, b, 0..1]` to blend), `walk` or `run` = metres already gone (then feet do not slide: move `z` by the same metres), `gaitK`, `add: { headX, headY, headZ, lean, twist, roll, curve, ... }` numbers on top, `arms: { L: 'up', R: ['desk', 'up', k] }`
- hands: `hands: { L: { ... } }` puts a hand on a point: `to` (world), `me` (space of the person) or `face` (space of the head), `f` way of the fingers, `n` way of the palm, `p` way of the elbow, `g i t` fingers, first finger, thumb (0 straight, 1 closed), `k` 0..1, `stretch` 1.3 if a hidden arm must come further. An arm reaches 0.66 from the shoulder (shoulder: x ±0.33, y 1.42 standing). If a hand floats, the point is too far away.
- face: `face` (a name, `[a, b, k]` or `[[name, k], ...]`), `say: true` (the mouth follows the line that belongs to this person, by `as` or `who`), `look` (point or person), `lookK` how much of it the head does (the eyes do the rest), `gaze: [x, y]`, `shut` 0..1
- `idle` 0..1 breath and small shifts, `wet` 0..1, `wetSide` -1..1 (only one side), `wetTo` height, `shadow: false` for people in rows

Faces: `neutral happy grin laugh sad worry shock fear angry stern deadpan smug sly sleepy asleep tender shy hope stuck think proud disgust effort`. `stuck` is Kabir at his own name; it is never a joke.
Poses: `stand tall slouch sit desk straight bored asleep crawl prone pant crouch leanWall leanIn offerBack stumble jump`.
Arms: `down up half lazy desk knock fold lap chin brow nose curl knee hip cross point aim stop offer hug tray umbrella phone read write strap fist salute crawl wide namaste throw thrown bed`.

Afterwards: `p.head()`, `p.palm('R')`, `p.tip('R')`, `p.onFace(x, y, z)`, `p.part('chest')`, `p.hold(thing, 'R', at, rot)` puts a thing into a hand, `p.wear(thing, 'head', at, rot)` fixes it for good (once, not in a shot; it must be made visible in each shot if it came from `K.own`).

## Acting: imported from `kit.js`

Call them instead of `person.at`; all options of `at` go through.

- `nap(p, t, { side, hand, k })` asleep on a bench; `hand` 0..1 raises one arm without waking anybody
- `writeAt(p, pen, t, point, o)` the point of the pen touches `point`; for a wall see shot 7 of episode 1
- `hugRegister(p, reg, t, o)`, `phoneAtEar(p, phone, t, { side })`
- `underUmbrella(a, b, umb, t, { x, z, yaw, walk, tilt, a: {...}, b: {...} })` a holds it, `tilt` towards b
- The stick of `umbrella(K, { long })` is longer than in life, so that the roof clears the hair; two people under it need `r.cam` or a `fov` of 46 and more to show the roof
- Two people who `nap` side by side need 1.2 m between them, or give both the same `side`
- `lookAtEachOther(a, b, t, { a, b, k })`, `almostTouch(a, b, t, { point, gap, sideA, sideB, a, b })`
- `const w = wires(K); w.at(a, 'R', b, 'L', point)` one pair of earphones for two
- `const kids = crowd(K, [[n, x, z, yaw], ...]); kids.at(t, { look, lookK, hands: { 3: 1 }, faces: { all: 'shock' }, pose: { 2: 'asleep' }, hide: [0, 1] })` a class; indexes are places in the list. Ten to twelve lite students are about 200k triangles: hide those who stand behind the camera.

## The register: `register(K, { marks, right, left })` in `register.js`

`marks` = number of episodes it has lived through, so episode N starts with N - 1 and ends with N: 1 staple and slips, 2 samosa oil, 3 wavy pages, 4 coffee ring, 5 tablet strip, 6 pencil, 7 petal, 8 turmeric thumb, 9 bus ticket, 10 blank copy, 11 red line.
`reg.at(t, { open: 0..1, turn: 0..1 (a page turns by itself), alive: 0..1 (breath, ribbon), peep: 0..1 (the cover opens a little, like somebody who talks), staple, slips, stain, wavy, keep: { pencil: false }, write, wl })`; then set `reg.root.position` and `rotation`. The origin is the middle of the lower side of the closed book, 0.46 x 0.60 x 0.13; the text can be read from +z. Open, the left page lies at -x.
`write` changes the right page and `wl` the left one: `{ now: { 49: ['P', k] }, marks: { 49: 'PPAPP' }, light: { 49: 1 }, redline: { 52: k }, pencil: { 49: 'PPP' }, strike: {...} }` with `k` 0..1 for strokes that are being written. `right: { rows: [47, ...], names: {...} }` chooses the names (`NAMES`: 49 Kabir, 52 Meher, 58 Tanvi, 60 Vicky, 61 Rohan). `reg.pen()` is the point of the pen, `reg.onPage(u, v)` and `reg.onCover(u, v)` are points on it (0..1, from the upper left).
`slip(49)` is one of the two attendance slips. Handwriting everywhere: `pen(g, text, x, y, h, k)` in `writing.js`.

## The counter

`K.counter = [{ line, meher, kabir, plus, secs }]`: at each line the values roll to the new ones; below 75 red, from 75 green. The first entry is the start (`at: -9` shows it from the first frame). In what a shot returns: `counter: { k: 0..1, only: 'kabir', blink: 'meher', flicker: 0..1, y, big, extra: { name: 'ROHAN', value: 100, k } }`. Hide it (`k: 0`) when a love scene is quiet. It lies at 18 % of the height, left and right, clear of captions, badge, watermark and buttons; keep eyes away from there.

## Places

Each file has its coordinates in the first lines. All: `place.at(t, o)`, `place.spots`, `place.cam(t, name)`.

| Place | Options of `at` | Notes |
|---|---|---|
| `classroom(K)` | `mood: day, morning, rain`, `clock`, `fan`, `hide: [rows]`, `lift: { 4: 0.12 }`, `notice`, `bags`, `tubes` | rows 0..4, `ROW(i)`, `room.seat(row, x)`; sir sits at `spots.sir`; the class looks to -z |
| `gate(K)` | `mood: dawn, day, night, rain`, `open: { meher, warden }` shutters, `warden` light, `lit`, `gate`, `water`, `clock` | `spots.meher`, `spots.warden` stand in their windows; `spots.guard`, `spots.table` |
| `hostelRoom(K, { who })` | `mood: dawn, day, night, rain`, `lamp`, `fairy`, `clock` | `who: 'kabir'` is his room |
| `corridor(K, { kind })` | `mood`, `tube`, `torch: { from, to, k }`, `clock` | `college` or `hostel` (the wall without a geyser at `spots.geyser`); `flicker(t, life)` for a dying tube |
| `washroom(K)` | `tube`, `fog` 0..1 breath on the glass | the mirror is a hole: put a second `cast` at `w.twin({ x, z, yaw })` with the same face |
| `cafe(K)` | `clock`, `door`, `lamp`, `dawn`, `steam` | `spots.barista`, `guest`, `hide` (behind the counter), `poster` |
| `road(K)` | `mood: rain, day, night, evening`, `water` metres, `neon`, `wedding`, `clock` | `water: 0.42` is knee-deep; people keep y = 0 and stand in it; `wedding: 1` for episode 7 |

Things: `props.js` (pens, stapler, phone with `callScreen`, toothbrush, alarm clock, guard's `gateBook`, `umbrella`, `stamp`, `owl`), `things.js` (`neonOwl paperCup apron owlCap mop card evidenceBag catOnChair brochure thermos`). Posters: `poster(w, h, colour, [[text, share, colour], ...])` in `places/common.js`. Words on walls: at most three short ones, large; no real logos.

### A new place

Lift, mess and kitchen hatch, bus, xerox shop, the bathroom with the geyser and the lab door are not built. Copy `places/pattern.js` (a small room that works), keep its order, and put the file into `places/`:

1. `Paint` for everything that stands still (one mesh, one call), a second `Paint` with `.glow()` for lamps, `board` or `poster` for text.
2. Three layers: something close to the camera, the action, something behind a door or window. Never a black background.
3. `light(t, o)`: `F.sky` (hour, way of the light), `F.fog`, `F.focus` (where shadows are sharp), `F.level`, then at most four `F.lamp`.
4. `spots`: places to stand as `{ x, z, yaw }`, points as vectors, `cams`.
5. Signs of thirty years: scratches, tape, a lost sock, a clock, dust in the light. One joke that can be read in a second.
6. Look at it from the cameras you need, then measure it: below 90k triangles and 35 calls without people.

Only one builder writes a place. If two episodes need it (the corridor, the mess), the first one builds it and the second one waits or uses options.

## Traps

- `K.rimFor` takes at most two faces. `K.sky` comes before `K.level`; a place does both.
- A thing that a person wears moves with the bone, a thing in `hold` must be set after `person.at`.
- `look` turns a head at most 77 degrees. To meet somebody behind a shoulder add `twist`.
- The camera is always a little alive; for inserts give `hand: 0.006`.
- People blink by themselves. In a shot shorter than a second and in the last picture before the end card (it is frozen at `endAt`) give `shut: 0`, or a face may stand still with closed eyes.
- Real voices are shorter or longer than the guessed clock. Hang cuts and effects on words and on the end of a line (`K.after`), never on seconds after its start, and look at every cut again when the voices have arrived.
- `sub: 6` in what a shot returns blurs a whip pan; use it for a quarter of a second only.
- Episode texts stay in `script.json`. After a change there run `engine/clock.py`, then look at the cuts again.
