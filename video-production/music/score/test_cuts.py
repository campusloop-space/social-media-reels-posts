"""Checks for cuts.py: every story finds a cut, and the four newest cues have one for every length and turn that can come.

usage: python test_cuts.py          (about a minute: a grid of half seconds and single percents)
"""
import glob
import json
import os
import unittest

import cuts

GRID_CUES = ('story-home', 'story-climb', 'story-lullaby', 'story-straight-face')
LENGTHS = [48 + i / 2 for i in range(29)]
TURNS = [t / 100 for t in range(55, 81)]
SHORTEST = 2.0          # seconds: no part is shorter than that


class Cuts(unittest.TestCase):
    def test_the_grid_of_lengths_and_turns(self):
        for cue in GRID_CUES:
            worst, rings, joins = 0, [], []
            for length in LENGTHS:
                for share in TURNS:
                    with self.subTest(cue=cue, length=length, turn=share):
                        found = cuts.cut(cue, length, length * share)
                        self.assertIsNotNone(found, 'no cut')
                        parts, off, ring = found
                        self.assertAlmostEqual(sum(b - a for a, b in parts), length, delta=0.02)
                        self.assertLessEqual(abs(off), cuts.NEAR)
                        self.assertGreaterEqual(ring, cuts.RING)
                        self.assertGreaterEqual(min(b - a for a, b in parts), SHORTEST)
                        worst, rings, joins = max(worst, abs(off)), rings + [ring], joins + [len(parts) - 1]
            print(f'{cue}: {len(rings)} of {len(LENGTHS) * len(TURNS)} cuts, turn at most {worst:.1f} s off, rings {min(rings):.1f} to {max(rings):.1f} s, {sum(joins) / len(joins):.1f} joins')

    def test_every_new_story_finds_a_cut(self):
        for name in [n for n in cuts.CHOICE if n >= 'st-27']:
            with self.subTest(story=name):
                length, turn, _, _ = cuts.story(name)
                parts, off, ring = cuts.cut('story-' + cuts.CHOICE[name], length, turn)
                self.assertLessEqual(abs(off), cuts.NEAR)
                self.assertGreaterEqual(ring, cuts.RING)

    def test_the_turn_is_still_the_longest_pause_of_the_first_stories(self):
        for name in [n for n in cuts.CHOICE if n < 'st-27']:
            with self.subTest(story=name), open(glob.glob(os.path.join(cuts.REELS, name + '*', 'script.json'))[0], encoding='utf-8') as file:
                lines = json.load(file)['lines']
                k = max(range(len(lines) - 1), key=lambda i: lines[i].get('gap', 0))
                self.assertEqual(cuts.story(name)[2]['id'], lines[k + 1]['id'])


if __name__ == '__main__':
    unittest.main()
