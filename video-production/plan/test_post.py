"""Tests for the poster's decisions. Nothing here talks to the network.

usage: python plan/test_post.py
"""
import json
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path
from unittest import mock

import post
import schedule


def reel(name, at, **more):
    return {"reel": name, "at": at, "caption": f"{name} line\n#tag", "video": "v", "cover": "c", **more}


PLAN = [reel("aura", "2026-12-29T21:05:00+05:30", posted="link"), reel("wrapped", "2026-12-30T13:05:00+05:30"),
        reel("proxy", "2026-12-30T21:05:00+05:30"), reel("doomsday-1", "2026-12-31T13:05:00+05:30"),
        reel("lyrics", "2026-12-31T21:05:00+05:30"), reel("doomsday-2", "2027-01-01T13:05:00+05:30")]


def picked(live, now):
    found = post.choose(PLAN, [f"{name} line\nother text" for name in live], datetime.fromisoformat(now))
    return found and found["reel"]


class Choose(unittest.TestCase):
    def test_takes_the_reel_that_is_due(self):
        self.assertEqual(picked(["wrapped"], "2026-12-30T20:50:00+05:30"), "proxy")

    def test_posts_nothing_when_the_due_reel_is_already_live(self):
        self.assertIsNone(picked(["wrapped"], "2026-12-30T13:20:00+05:30"))

    def test_never_takes_a_reel_marked_as_posted(self):
        self.assertIsNone(picked([], "2026-12-29T21:10:00+05:30"))

    def test_catches_up_on_the_oldest_missed_reel(self):
        self.assertEqual(picked([], "2026-12-31T04:00:00+05:30"), "wrapped")

    def test_keeps_the_doomsday_parts_in_order(self):
        self.assertEqual(picked(["wrapped", "proxy", "lyrics"], "2027-01-01T13:05:00+05:30"), "doomsday-1")


class Publish(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        for patch in (mock.patch.object(post.time, "sleep"), mock.patch.object(post, "final_url", lambda url: url),
                      mock.patch.object(post, "TRIED", Path(folder.name) / "tried.json"), mock.patch("sys.stderr")):
            patch.start()
            self.addCleanup(patch.stop)
        self.composio = mock.Mock(now=datetime.fromisoformat("2026-12-30T13:05:00+05:30"))

    def sent(self, slug):
        return sum(call.args[0] == slug for call in self.composio.run.call_args_list)

    def test_finds_the_reel_when_the_publish_answer_was_lost(self):
        self.composio.run.side_effect = [{"id": "1"}, post.Stop("timed out")]
        self.composio.media.return_value = [{"caption": "wrapped line\n#tag", "permalink": "p"}]
        self.assertEqual(post.publish(self.composio, PLAN[1])["permalink"], "p")

    def test_never_publishes_twice_when_the_reel_does_not_show_up(self):
        self.composio.run.side_effect = [{"id": "1"}, post.Stop("timed out")]
        self.composio.media.return_value = []
        with self.assertRaises(post.Stop):
            post.publish(self.composio, PLAN[1])
        self.assertEqual(self.sent("INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH"), 1)
        self.assertIn("wrapped", post.tried())

    def test_tries_the_upload_with_both_links_and_then_stops(self):
        self.composio.run.side_effect = post.Stop("no")
        with self.assertRaises(post.Stop):
            post.publish(self.composio, PLAN[1])
        self.assertEqual(self.sent("INSTAGRAM_POST_IG_USER_MEDIA"), 2)
        self.assertEqual(self.sent("INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH"), 0)
        self.assertEqual(post.tried(), {})


class Send(unittest.TestCase):
    def tries(self, arguments):
        with mock.patch.object(post.urllib.request, "urlopen", side_effect=TimeoutError("slow")) as opened:
            with self.assertRaises(post.Stop):
                post.Composio("key").tool("COMPOSIO_MULTI_EXECUTE_TOOL", arguments)
        return opened.call_count

    def test_repeats_a_stalled_read(self):
        self.assertEqual(self.tries({"tools": [{"tool_slug": "INSTAGRAM_GET_USER_INFO"}]}), post.READ_TRIES)

    def test_sends_a_write_once(self):
        self.assertEqual(self.tries({"tools": [{"tool_slug": "INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH"}]}), 1)


class Slots(unittest.TestCase):
    START = date(2026, 12, 30)

    def test_a_fixed_reel_keeps_its_slot_and_the_others_flow_around_it(self):
        made = schedule.slots(["a", "b", "new-year 2026-12-31 13:05", "c"], self.START)
        self.assertEqual([name for _, name in made], ["a", "b", "new-year", "c"])
        made = schedule.slots(["new-year 2026-12-31 21:05", "a", "b", "c"], self.START)
        self.assertEqual([(at[:16], name) for at, name in made][3], ("2026-12-31T21:05", "new-year"))

    def test_a_slot_cannot_be_taken_twice_or_lie_outside_the_plan(self):
        for rows in (["a 2026-12-30 13:05", "b 2026-12-30 13:05"], ["a 2027-06-01 13:05"], ["a 2026-12-30 14:00"]):
            with self.subTest(rows), self.assertRaises(SystemExit):
                schedule.slots(rows, self.START)


class Plan(unittest.TestCase):
    def test_first_caption_lines_are_all_different(self):
        posts = json.loads((post.HERE / "schedule.json").read_text(encoding="utf-8"))["posts"]
        self.assertEqual(len({post.first_line(p["caption"]) for p in posts}), len(posts))


if __name__ == "__main__":
    unittest.main()
