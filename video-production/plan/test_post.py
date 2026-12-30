"""Tests for the poster's decisions. Nothing here talks to the network.

usage: python plan/test_post.py
"""
import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock

import post
import schedule


def reel(name, at, **more):
    return {"reel": name, "at": at, "caption": f"{name} line\n#tag", "video": "v", "cover": "c", **more}


PLAN = [reel("aura", "2026-12-29T21:05:00+05:30", posted="link"), reel("wrapped", "2026-12-30T13:05:00+05:30"),
        reel("proxy", "2026-12-30T21:05:00+05:30"), reel("doomsday-1", "2026-12-31T13:05:00+05:30"),
        reel("lyrics", "2026-12-31T21:05:00+05:30"), reel("doomsday-2", "2027-01-01T13:05:00+05:30")]


def best(plan, live, now, unclear=()):
    found = post.choices(plan, [f"{name} line\nother text" for name in live], datetime.fromisoformat(now), unclear)
    return found[0][0]["reel"] if found else None


def picked(live, now):
    return best(PLAN, live, now)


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


class Episodes(unittest.TestCase):
    PLAN = [reel("cl-late", "2027-01-05T18:05:00+05:30"), reel("rm-104", "2027-01-04T21:05:00+05:30"), reel("rm-105", "2027-01-05T21:05:00+05:30")]

    def picked(self, live, now):
        return best(self.PLAN, live, now)

    def test_an_episode_goes_before_a_late_reel_at_its_hour(self):
        self.assertEqual(self.picked(["rm-104"], "2027-01-05T21:03:00+05:30"), "rm-105")

    def test_a_missed_episode_goes_out_before_the_next_one(self):
        self.assertEqual(self.picked(["cl-late"], "2027-01-05T21:05:00+05:30"), "rm-104")
        self.assertEqual(self.picked(["cl-late", "rm-104"], "2027-01-05T23:20:00+05:30"), "rm-105")

    def test_a_reel_with_the_letters_rm_in_its_name_is_no_episode(self):
        plan = [reel("cl-05-alarm-boss", "2027-01-01T13:05:00+05:30"), reel("rm-101", "2027-01-01T21:05:00+05:30")]
        self.assertEqual(best(plan, [], "2027-01-01T21:07:00+05:30"), "rm-101")

    def test_no_episode_overtakes_one_whose_publish_gave_no_clear_answer(self):
        self.assertIsNone(best(self.PLAN, ["cl-late"], "2027-01-05T21:07:00+05:30", unclear={"rm-104"}))
        self.assertEqual(best(self.PLAN, [], "2027-01-05T21:07:00+05:30", unclear={"rm-104"}), "cl-late")


class Making(unittest.TestCase):
    """Reels that are planned but whose video is not finished."""

    def test_an_unfinished_reel_is_passed_by_and_a_missed_one_takes_its_slot(self):
        plan = [reel("au-1", "2027-01-01T09:35:00+05:30"), reel("st-1", "2027-01-01T13:05:00+05:30", making=True)]
        self.assertEqual(best(plan, [], "2027-01-01T13:07:00+05:30"), "au-1")
        self.assertIsNone(best(plan, ["au-1"], "2027-01-01T13:07:00+05:30"))

    def test_an_unfinished_episode_keeps_the_later_ones_of_its_series_back(self):
        plan = [reel("dk-101", "2027-01-01T21:05:00+05:30", making=True), reel("dk-102", "2027-01-02T21:05:00+05:30"), reel("sf-101", "2027-01-02T18:05:00+05:30")]
        self.assertEqual(best(plan, [], "2027-01-02T21:07:00+05:30"), "sf-101")
        self.assertIsNone(best(plan, ["sf-101"], "2027-01-02T21:07:00+05:30"))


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

    def test_a_missed_reel_that_cannot_be_uploaded_makes_way_for_the_next(self):
        with mock.patch.object(post, "publish", side_effect=[post.NoUpload("bad file"), {"permalink": "p"}]):
            self.assertEqual(post.post_one(self.composio, [(PLAN[1], False), (PLAN[2], False)]), (PLAN[2], {"permalink": "p"}))

    def test_nothing_takes_the_place_of_a_due_reel_or_of_one_that_may_be_public(self):
        for problem, due in ((post.NoUpload("busy"), True), (post.Stop("no clear answer"), False)):
            with self.subTest(str(problem)), mock.patch.object(post, "publish", side_effect=problem) as sent, self.assertRaises(post.Stop):
                post.post_one(self.composio, [(PLAN[1], due), (PLAN[2], False)])
            self.assertEqual(sent.call_count, 1)

    def test_says_that_the_reel_is_made_with_ai(self):
        self.composio.run.return_value = {"id": "1", "permalink": "p"}
        post.publish(self.composio, PLAN[1])
        self.assertIs(self.composio.run.call_args_list[0].args[1]["is_ai_generated"], True)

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
    START = "2026-12-30T13:05"

    def test_four_reels_a_day_from_the_start_on(self):
        made = schedule.slots(["a", "b", "c", "d"], self.START)
        self.assertEqual([at[:16] for at, _ in made], ["2026-12-30T13:05", "2026-12-30T18:05", "2026-12-30T21:05", "2026-12-31T09:35"])

    def test_a_fixed_reel_keeps_its_slot_and_the_others_flow_around_it(self):
        made = schedule.slots(["a", "b", "new-year 2026-12-30 18:05", "c"], self.START)
        self.assertEqual([name for _, name in made], ["a", "new-year", "b", "c"])

    def test_a_festival_may_lie_weeks_ahead(self):
        made = schedule.slots(["a", "kite 2027-01-14 18:05"], self.START)
        self.assertEqual([(at[:16], name) for at, name in made], [("2026-12-30T13:05", "a"), ("2027-01-14T18:05", "kite")])

    def test_a_slot_cannot_be_taken_twice_lie_before_the_start_or_have_another_hour(self):
        for rows in (["a 2026-12-30 13:05", "b 2026-12-30 13:05"], ["a 2026-12-30 09:35"], ["a 2026-12-30 14:00"]):
            with self.subTest(rows), self.assertRaises(SystemExit):
                schedule.slots(rows, self.START)


class Plan(unittest.TestCase):
    def test_first_caption_lines_are_all_different(self):
        posts = json.loads((post.HERE / "schedule.json").read_text(encoding="utf-8"))["posts"]
        self.assertEqual(len({post.first_line(p["caption"]) for p in posts}), len(posts))

    def test_only_reels_that_are_out_come_from_the_dropped_stories(self):
        posts = json.loads((post.HERE / "schedule.json").read_text(encoding="utf-8"))["posts"]
        self.assertTrue(all(p["reel"].startswith(("au-", "st-", "dk-", "sf-")) for p in posts if not p.get("posted")))

    def test_captions_fit_the_limits_of_instagram(self):
        for p in json.loads((post.HERE / "schedule.json").read_text(encoding="utf-8"))["posts"]:
            with self.subTest(p["reel"]):
                self.assertLessEqual(len(p["caption"]), 2200)
                if not p.get("posted"):
                    self.assertLessEqual(p["caption"].count("#"), 5)

    def test_reels_are_at_least_two_hours_apart_and_never_share_a_slot(self):
        posts = json.loads((post.HERE / "schedule.json").read_text(encoding="utf-8"))["posts"]
        times = [datetime.fromisoformat(p["at"]) for p in posts]
        self.assertTrue(all(b - a >= post.MIN_GAP for a, b in zip(times, times[1:])))


if __name__ == "__main__":
    unittest.main()
