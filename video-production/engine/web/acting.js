// Acting for conversations: hand gestures on the speaker's phrases, nods on stressed words, and eyes that follow whoever talks.
// Everything is a pure function of t. The phrases come from talk.py.
import { clamp, smooth, noise } from './lib.js';
import { mix } from './cast.js';

const S = Math.sin;
const both = (arm, elbow) => ({ armL: arm, armR: arm, elbowL: elbow, elbowR: elbow });
// Arm targets on top of the pose the person already has. Hands stay below the chin, or they hide the mouth.
const GESTURES = {
  still: {},
  beat: { armR: [0.78, 0.16, -0.2], elbowR: 1.42 },
  beatL: { armL: [0.78, 0.16, -0.2], elbowL: 1.42 },
  self: { armR: [0.8, 0.02, -0.62], elbowR: 1.72 },
  you: { armR: [1.12, 0.08, -0.06], elbowR: 0.6 },
  open: { ...both([0.6, 0.48, 0.42], 1.35), headZ: 0.07 },
  wide: both([0.92, 0.7, 0.3], 0.8),
  chop: { armR: [0.95, 0.12, -0.12], elbowR: 1.05 },
  count: { armR: [0.72, 0.24, 0.02], elbowR: 1.85 },
};
export const FREE_HANDS = new Set(['stand', 'sit', 'desk', 'floor']);
const ON_PHONE = new Set(['phone', 'floorphone', 'liephone']); // they talk to somebody who is not in the room
const FIXED_EYES = new Set(['sleep', 'lie', 'liephone', 'phone', 'write', 'type', 'down', 'palm', 'look', 'floorphone', 'nod', 'walk', 'run']);
const RAISE = 0.07, MOVE = 0.24, SETTLE = 0.4, NOTICE = 0.14, TURN = 0.28;

const pulse = (d, w) => Math.exp(-((d / w) ** 2));
const lastAt = (list, t) => { let i = -1; while (i + 1 < list.length && list[i + 1].at <= t) i++; return i; };

// The speaker: arms move from phrase to phrase, the head and forearms hit the stressed words.
export function speak(p, line, t, seed, freeHands) {
  const live = clamp((t - line.at) / 0.15) * (1 - smooth((t - line.until) / SETTLE)); let q = p;
  if (freeHands && line.beats.length) {
    const T = t + RAISE, i = lastAt(line.beats, T), pose = (j) => (j < 0 ? p : { ...p, ...GESTURES[line.beats[j].g] });
    if (i >= 0) q = mix(mix(pose(i - 1), pose(i), smooth((T - line.beats[i].at) / MOVE)), p, smooth((t - line.until + 0.05) / SETTLE));
  }
  const hit = line.stress.reduce((s, at) => s + pulse(t - at - 0.05, 0.1), 0);
  return { ...q, elbowL: (q.elbowL || 0) - (q === p ? 0 : 0.16 * hit), elbowR: (q.elbowR || 0) - (q === p ? 0 : 0.24 * hit), lean: (q.lean || 0) + 0.035 * hit + 0.03 * live,
    headX: (q.headX || 0) + 0.11 * hit + live * noise(t * 1.6, seed) * 0.05, headY: (q.headY || 0) + live * noise(t * 1.1, seed + 3) * 0.09, headZ: (q.headZ || 0) + live * noise(t * 0.9, seed + 7) * 0.07 };
}
// The listener: a slow nod now and then, and weight that shifts.
export function listen(p, t, seed) {
  const nod = Math.max(0, S(t * 5.2 + seed)) ** 2 * Math.max(0, S(t * 0.83 + seed * 2.1)) ** 6;
  return { ...p, headX: (p.headX || 0) + 0.13 * nod, headZ: (p.headZ || 0) + S(t * 0.6 + seed) * 0.035, lean: (p.lean || 0) + S(t * 0.5 + seed) * 0.012 };
}

// Who looks at whom. `lines` are all spoken lines of the reel in order.
export class Eyes {
  constructor(lines) { this.lines = lines; }
  partner(i, who, here) { // the last other person who spoke, or the next one, as long as they are here
    const fits = (l) => l.who !== who && here.includes(l.who);
    return (this.lines.slice(0, i).findLast(fits) || this.lines.slice(i + 1).find(fits))?.who || here.find((n) => n !== who);
  }
  target(n, who, here) { const i = Math.max(0, n), l = this.lines[i]; return l && l.who !== who && here.includes(l.who) ? l.who : this.partner(i, who, here); }
  // The two people a gaze moves between, and how far it has moved.
  at(who, pose, t, here) {
    if (FIXED_EYES.has(pose) || !this.lines.length) return null;
    const i = lastAt(this.lines, t - NOTICE); return { from: this.target(i - 1, who, here), to: this.target(i, who, here), k: smooth((t - NOTICE - (this.lines[Math.max(0, i)].at)) / TURN) };
  }
  // The one person somebody faces for most of a shot: the camera is placed by this, so that it does not sway with the head.
  main(who, shot) { if (ON_PHONE.has(shot.cast.find((c) => c.who === who)?.pose)) return null; const own = shot.speaks.find((l) => l.who !== who) || shot.speaks[0], i = own ? this.lines.indexOf(own) : lastAt(this.lines, shot.at); return this.target(i, who, shot.cast.map((c) => c.who)); }
}
export const mouthAt = (line, t) => { const i = Math.floor((t - line.at) * 30); return i >= 0 && i < line.mouth.length ? line.mouth[i] : 'M'; };
