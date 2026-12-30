"""Checks for conversations: script syntax (timeline.py), gestures (talk.py) and lip-sync (mouth.py).

usage: python engine/test_talk.py
"""
import glob
import os
import re
import tempfile
import unittest

import numpy as np
import soundfile as sf

import mouth
import say
import talk
import timeline

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.join(HERE, "..", "reels")
RATE = 24000
HEAD = """slug: test
title: Test
hook: A / B
mood: lofi
style: talk
phone: mom
voices: me=am_puck+hm_psi/1.0 pal=am_fenrir/1.1
caption: Test.
 #test
---
"""


def compiled(*rows, head=HEAD):
    with tempfile.TemporaryDirectory() as folder:
        with open(os.path.join(folder, "story.txt"), "w", encoding="utf-8") as f:
            f.write(head + "\n".join(rows))
        return timeline.compile_story(folder)


EPISODE = """slug: test
title: Test
series: room-217
episode: S1 E1
next: TO BE CONTINUED / Episode 2
mood: funny
caption: Test.
---
"""


def mouth_of(sound):
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, "a.wav")
        sf.write(path, sound, RATE)
        return mouth.shapes(path)


def tone(freqs, secs=0.5):
    t = np.arange(int(secs * RATE)) / RATE
    return 0.3 * sum(np.sin(2 * np.pi * f * t) for f in freqs) / len(freqs)


class Series(unittest.TestCase):
    def test_an_episode_takes_what_it_does_not_say_from_its_series(self):
        script = compiled("room.lamp | cu me | me@bedL | - | guard: Which bed?", head=EPISODE)
        self.assertEqual((script["series"], script["mood"], script["talk"]), ("ROOM 217", "funny", True))
        self.assertIn("+", script["voices"]["guard"]["voice"])

    def test_an_episode_stops_on_a_card_that_names_the_next_one(self):
        script = compiled("room.lamp | cu me | me@bedL | - | me: Hello there.", head=EPISODE)
        spoken = script["lines"][-1]["at"] + script["lines"][-1]["max"]
        self.assertGreater(script["endAt"], spoken)
        self.assertAlmostEqual(script["duration"] - script["endAt"], timeline.END_CARD - 0.15, places=2)
        self.assertIn({"fx": "boom", "at": script["endAt"], "gain": 0.9}, script["fx"])

    def test_a_single_reel_has_no_card(self):
        self.assertNotIn("endAt", compiled("room.lamp | cu me | me@bedL | - | me: Hello there."))


class Script(unittest.TestCase):
    def test_two_people_answer_each_other_in_one_shot(self):
        shot = compiled("room.lamp | two me pal | me@bedL pal@bedR | - | pal: Are you *awake?* // me: No.")["shots"][0]
        self.assertEqual([s["who"] for s in shot["speaks"]], ["pal", "me"])
        self.assertLess(shot["speaks"][0]["until"], shot["speaks"][1]["at"])

    def test_interruption_starts_before_the_other_line_ends(self):
        shot = compiled("room.lamp | two me pal | me@bedL pal@bedR | - | pal: I was just about to say it. // me: ^Don't.")["shots"][0]
        self.assertLess(shot["speaks"][1]["at"], shot["speaks"][0]["until"])

    def test_words_of_the_interrupter_are_on_screen_at_once(self):
        script = compiled("room.lamp | two me pal | me@bedL pal@bedR | - | pal: I was just about to say it. // me: ^Don't.")
        at = script["lines"][1]["at"] + 0.02
        self.assertEqual([c["text"] for c in script["words"] if c["at"] <= at < c["until"]], ["Don't."])

    def test_pause_moves_the_next_line(self):
        def gap(words):
            a, b = compiled("room.lamp | two me pal | me@bedL pal@bedR | - | " + words)["shots"][0]["speaks"]
            return b["at"] - a["until"]
        self.assertAlmostEqual(gap("pal: Hi. // [0.5] // me: Hi.") - gap("pal: Hi. // me: Hi."), 0.5, places=2)

    def test_slow_line_gets_its_own_speed(self):
        lines = compiled("room.lamp | cu me 0 | me@bedL | - | me: {0.9} Slow. // me: Normal.")["lines"]
        self.assertEqual(lines[0]["speed"], 0.9)
        self.assertNotIn("speed", lines[1])

    def test_somebody_outside_the_picture_is_heard_without_the_name(self):
        lines = compiled("room.lamp | cu x5 0 | x5@bedL | - | x5: Hi.\n. | cu me 0 | me@bedR | - | x5: Look at me.")["lines"]
        self.assertEqual(lines[1]["text"], "Look at me.")

    def test_absent_phone_voice_sounds_like_a_phone(self):
        lines = compiled("room.lamp | cu me 0 | me@bedL:phone | - | mom: Hello? // me: Maa.")["lines"]
        self.assertTrue(lines[0]["phone"])
        self.assertNotIn("phone", lines[1])

    def test_every_reel_compiles(self):
        stories = sorted(glob.glob(os.path.join(REELS, "[ctr][lkm]-*", "story.txt")))
        self.assertGreater(len(stories), 70)
        for story in stories:
            with self.subTest(os.path.basename(os.path.dirname(story))):
                script = timeline.compile_story(os.path.dirname(story))
                ends = [s["end"] for s in script["shots"]]
                self.assertEqual(ends, sorted(ends))
                self.assertTrue(10 < script["duration"] < 90)
                self.assertEqual([l["text"] for l in script["lines"] if re.match(r"\w+:", l["text"])], [], "a name is read aloud")


class Gestures(unittest.TestCase):
    def kinds(self, *texts):
        return [b["g"] for b in talk.beats([{"at": i * 2.0, "until": i * 2.0 + 1.5, "text": t} for i, t in enumerate(texts)])]

    def test_words_choose_the_gesture(self):
        self.assertEqual(self.kinds("Every single one.", "I never asked.", "Is it you?"), ["wide", "chop", "open"])

    def test_no_gesture_comes_twice_in_a_row(self):
        kinds = self.kinds("No.", "Not me.", "Never.", "Nothing.")
        self.assertTrue(all(a != b for a, b in zip(kinds, kinds[1:])), kinds)

    def test_short_phrase_is_only_a_nod(self):
        self.assertEqual(talk.beats([{"at": 0, "until": 0.3, "text": "No."}])[0]["g"], "still")


class Mouth(unittest.TestCase):
    def test_one_shape_per_frame_and_closed_at_the_end(self):
        shape = mouth_of(tone([700]))
        self.assertEqual(len(shape), 16)
        self.assertEqual(shape[-1], "M")

    def test_silence_closes_the_mouth(self):
        shape = mouth_of(np.concatenate([tone([700, 900]), np.zeros(RATE // 2), tone([700, 900])]))
        self.assertIn("MMMMMM", shape[15:32])

    def test_vowels_and_hiss_look_different(self):
        self.assertIn("A", mouth_of(tone([700, 900])))
        self.assertIn("O", mouth_of(tone([300, 400])))
        self.assertIn("S", mouth_of(tone([5000, 7000])))
        self.assertIn("E", mouth_of(tone([300, 2300, 2500])))

    def test_empty_sound(self):
        self.assertEqual(set(mouth_of(np.zeros(RATE // 4))), {"M"})


class Pronunciation(unittest.TestCase):
    READING = {"Thanks, bhaiya!": "θˈæŋks, bˈeɪjə!", "bhaiya": "bˈeɪjə", "Beta version": "bˈeɪɾə vˈɜːʒən", "beta": "bˈeɪɾə", "Sandals": "sˈændəlz"}

    def test_hindi_words_get_their_own_sounds(self):
        self.assertEqual(say.sounds_of("Thanks, bhaiya!", self.READING.get), "θˈæŋks, bˈaɪjɑː!")

    def test_a_word_inside_another_word_is_left_alone(self):
        self.assertEqual(say.sounds_of("Sandals", self.READING.get), "sˈændəlz")


if __name__ == "__main__":
    unittest.main()
