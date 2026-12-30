"""Checks for recorded music under a story (track.py) and for the tracks that the stories name.

usage: python engine/test_track.py
"""
import glob
import json
import os
import tempfile
import unittest
from unittest import mock

import numpy as np
import soundfile as sf

import timeline
import track

HERE = os.path.dirname(os.path.abspath(__file__))
STORIES = sorted(glob.glob(os.path.join(HERE, "..", "reels", "*", "story.txt")))
SHOTS = [{"at": 0.0}, {"at": 4.0}, {"at": 9.0}]


def tone(secs, level):
    t = np.arange(int(secs * track.SR)) / track.SR
    return np.repeat((level * np.sin(2 * np.pi * 220 * t))[:, None], 2, 1)


class Parts(unittest.TestCase):
    def test_a_second_track_takes_over_at_its_shot(self):
        self.assertEqual(track.parts("a b@3", SHOTS, 12.0), [("a", 0.0, 9.0), ("b", 9.0, 12.0)])

    def test_refuses_an_unknown_shot_and_a_wrong_order(self):
        for bad in ("a b@4", "a b@0", "a b@3 c@2", "a@2"):
            with self.subTest(bad), self.assertRaises(SystemExit):
                track.parts(bad, SHOTS, 12.0)


class Drop(unittest.TestCase):
    def test_finds_the_moment_the_music_rises(self):
        music = np.vstack([tone(10, 0.02), tone(12, 0.4)])
        self.assertAlmostEqual(track.find_drop(music, 5, 5), 10.0, delta=0.05)

    def test_gives_nothing_when_the_track_is_too_short(self):
        self.assertIsNone(track.find_drop(tone(8, 0.2), 6, 6))


class Tempo(unittest.TestCase):
    def test_small_differences_are_stretched_also_at_half_and_double_time(self):
        self.assertAlmostEqual(track.tempo_ratio(120, 130), 130 / 120)
        self.assertAlmostEqual(track.tempo_ratio(60, 130), 130 / 120)
        self.assertAlmostEqual(track.tempo_ratio(180, 84), 84 / 90)

    def test_large_differences_are_left_alone(self):
        self.assertEqual(track.tempo_ratio(100, 140), 1.0)


class Lay(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.music = folder.name
        for sub in ("tracks", "private"):
            os.mkdir(os.path.join(self.music, sub))
        about = {"rise": {"title": "Rise"}, "mine": {"title": "Mine", "private": True}}
        with open(os.path.join(self.music, "library.json"), "w", encoding="utf-8") as f:
            json.dump(about, f)
        patch = mock.patch.object(track, "MUSIC", self.music)
        patch.start()
        self.addCleanup(patch.stop)
        self.wav = os.path.join(self.music, "tracks", "rise.mp3")  # ffmpeg reads it by content
        sf.write(self.wav, np.vstack([tone(20, 0.02), tone(30, 0.4)]), track.SR, format="WAV")

    def story(self, **more):
        path = os.path.join(self.music, "script.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"track": "rise", "duration": 16.0, "bpm": 100, "talk": True, "shots": SHOTS, "drops": [9.0], **more}, f)
        return path, os.path.join(self.music, "out.wav")

    def test_the_rise_of_the_track_falls_on_the_drop_shot(self):
        path, out = self.story()
        track.main(path, out)
        sound = sf.read(out)[0]
        level = track.loudness(sound)
        before, after = level[int(8.5 / track.HOP)], level[int(9.5 / track.HOP)]
        self.assertGreater(after, before * 5)

    def test_the_closing_card_is_quieter(self):
        path, out = self.story(drops=[], endAt=12.0)
        track.main(path, out)
        level = track.loudness(sf.read(out)[0])
        self.assertAlmostEqual(level[int(14 / track.HOP)] / level[int(11 / track.HOP)], track.CARD_LEVEL, delta=0.05)

    def test_a_track_that_may_be_passed_on_is_downloaded(self):
        os.rename(self.wav, self.wav + ".release")

        def download(url, path):
            self.assertEqual(url, track.RELEASE + "rise.mp3")
            os.rename(self.wav + ".release", path)
        path, out = self.story()
        with mock.patch.object(track.urllib.request, "urlretrieve", download):
            track.main(path, out)
        self.assertTrue(os.path.exists(out))

    def test_a_story_without_a_track_leaves_the_music_to_the_composer(self):
        path, out = self.story(track="")
        with self.assertRaises(SystemExit) as stop:
            track.main(path, out)
        self.assertEqual(stop.exception.code, track.NO_TRACK)

    def test_a_private_track_that_is_absent_is_never_downloaded(self):
        path, out = self.story(track="mine")
        with mock.patch.object(track.urllib.request, "urlretrieve") as download, mock.patch("sys.stderr"), self.assertRaises(SystemExit) as stop:
            track.main(path, out)
        self.assertEqual(stop.exception.code, track.MISSING)
        download.assert_not_called()


class Stories(unittest.TestCase):
    def test_every_track_is_in_the_library_and_starts_at_a_real_shot(self):
        known = track.library()
        for path in STORIES:
            meta, rows = timeline.read_story(path)
            if "track" not in meta:
                continue
            with self.subTest(meta["slug"]):
                shots = [{"at": float(i)} for i in range(len(rows))]
                self.assertLessEqual({name for name, _, _ in track.parts(meta["track"], shots, float(len(rows)))}, set(known))

    def test_the_library_says_who_made_each_track_and_under_which_licence(self):
        for name, about in track.library().items():
            with self.subTest(name):
                self.assertTrue(about["title"] and about["author"] and about["source"] and about["licence"])
                self.assertEqual(about.get("private", False), "CC BY" not in about["licence"])


if __name__ == "__main__":
    unittest.main()
