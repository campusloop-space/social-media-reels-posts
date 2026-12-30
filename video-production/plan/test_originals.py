"""Tests for the website's episode list. Nothing here talks to the network.

usage: python plan/test_originals.py
"""
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import originals

CAPTION = "A line.\n\nEpisode 1 of 12. Follow @campusloop.space for the next one.\n\n#tag"


def post(reel, at="2027-01-01T21:05:00+05:30", **more):
    return {"reel": reel, "at": at, **more}


class Names(unittest.TestCase):
    def test_only_episodes_have_a_short_name(self):
        self.assertEqual(originals.number("dk-102-do-not-laugh"), "dk-102")
        self.assertIsNone(originals.number("st-02-fifth-tuesday"))
        self.assertEqual(originals.following("sf-109-the-empty-seat"), "sf-110")

    def test_the_hook_reads_like_a_sentence(self):
        self.assertEqual(originals.hook("IT KNEW/MY *NAME*"), "It knew my name")
        self.assertEqual(originals.hook("This boy is *five* people"), "This boy is five people")
        self.assertEqual(originals.hook("WHO AM *I* TELLING?"), "Who am I telling?")


class Promise(unittest.TestCase):
    def test_promises_the_early_episode_only_when_it_is_on_the_website(self):
        self.assertIn("a day early on campusloop.space", originals.with_promise(CAPTION, "dk-101-a", {"dk-102"}))
        self.assertEqual(originals.with_promise(CAPTION, "dk-101-a", {"dk-101", "sf-102"}), CAPTION)

    def test_leaves_other_reels_alone(self):
        self.assertEqual(originals.with_promise(CAPTION, "st-07-after-two", {"dk-102"}), CAPTION)


class Shows(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.here = Path(folder.name)
        (self.here / "series/daksha").mkdir(parents=True)
        show = {"slug": "daksha", "mark": "dk", "title": "Daksha", "season": 1, "total": 12}
        (self.here / "series/daksha/show.json").write_text(json.dumps(show))
        for n in (1, 2, 3):
            script = {"season": 1, "episode": n, "title": f"Part {n}", "cover": "IT *KNEW*", "logline": "A story."}
            (self.here / f"series/daksha/e{n:02d}.json").write_text(json.dumps(script))
            (self.here / f"reels/dk-10{n}-part").mkdir(parents=True)
            (self.here / f"reels/dk-10{n}-part/script.json").write_text(json.dumps({"duration": 54.6} if n == 1 else {}))
        (self.here / "reels/dk-101-part/cover-540.jpg").write_text("")
        for name, value in (("HERE", self.here), ("SERIES", self.here / "series"), ("REELS", self.here / "reels")):
            patch = mock.patch.object(originals, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def test_lists_the_planned_episodes_with_what_is_finished(self):
        [show] = originals.shows([post("dk-101-part", posted="https://www.instagram.com/reel/a/"), post("dk-102-part")], {"dk-101"})
        first, second = show["episodes"]
        self.assertNotIn("mark", show)
        self.assertEqual((first["id"], first["hook"], first["seconds"]), ("dk-101", "It knew", 55))
        self.assertTrue(first["video"].endswith("/originals-web/dk-101.mp4"))
        self.assertTrue(first["cover"].endswith("/reels/dk-101-part/cover-540.jpg"))
        self.assertEqual((second["video"], second["cover"], second["seconds"], second["instagram"]), (None, None, None, None))

    def test_a_series_without_a_place_in_the_plan_is_not_listed(self):
        self.assertEqual(originals.shows([post("st-07-after-two")], set()), [])

    def test_the_file_stays_as_it_is_when_nothing_changed(self):
        originals.write([post("dk-101-part")], set())
        file = self.here / "originals.json"
        file.write_text(file.read_text().replace(json.loads(file.read_text())["updated"], "2020-01-01T00:00:00+05:30"))
        originals.write([post("dk-101-part")], set())
        self.assertIn("2020-01-01", file.read_text())
        originals.write([post("dk-101-part")], {"dk-101"})
        self.assertNotIn("2020-01-01", file.read_text())


if __name__ == "__main__":
    unittest.main()
