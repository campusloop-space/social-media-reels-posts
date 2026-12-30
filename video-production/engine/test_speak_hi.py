"""Checks for Hindi speech: comparing words by sound (hindi.py), reading a line (speak_hi.py) and choosing a take (hear_hi.py).

usage: python engine/test_speak_hi.py
"""
import unittest

import numpy as np

import hear_hi
import speak_hi
from hindi import NUMBERS, alike, errors, syllables


class Words(unittest.TestCase):
    def test_same_sound_in_another_spelling_is_no_mistake(self):
        self.assertEqual(len(NUMBERS), 101)
        for wanted, heard in [("इस कॉलेज में अटेंडेंस ही सब कुछ है।", "इस college में attendance ही सब कुछ है"), ("पचहत्तर परसेंट।", "75%"), ("पचहत्तर percent", "७५ परसेंट"),
                              ("वो वहीं खड़ा है।", "वह वहीं खड़ा है"), ("प्रोजेक्ट पार्टनर है", "project partner है"), ("प्रॉक्सी", "proxy"), ("मैं हूँ", "मैं हूं"), ("हिन्दी", "हिंदी"),
                              ("असाइनमेंट आज सबमिट करना था", "assignment आज submit करना था"), ("library में", "लाइब्रेरी में"), ("एग्ज़ाम", "exam"), ("टाइम पे", "time पे"), ("शॉर्ट", "short")]:
            with self.subTest(wanted=wanted):
                self.assertEqual(errors(wanted, heard), (0.0, 0.0))

    def test_real_mistakes_count(self):
        self.assertEqual(errors("कभी नहीं", "अभी नहीं")[0], 0.5)
        self.assertEqual(errors("प्यार बाद में", "")[0], 1.0)
        self.assertEqual(errors("Will you mark my attendance", "Will you mark my attention")[0], 0.2)
        self.assertFalse(alike("partner", "project"))
        self.assertFalse(alike("काम", "नाम"))

    def test_syllables(self):
        self.assertEqual(syllables("कभी नहीं"), 4)
        self.assertEqual(syllables("Is college mein attendance hi"), 8)


class Reading(unittest.TestCase):
    def test_stars_become_stress_on_the_word(self):
        words, spans = speak_hi.stress("तू *proxy* लगा देगा?")
        self.assertEqual(words, "तू proxy लगा देगा?")
        self.assertEqual([words[start:end] for start, end in spans], ["proxy"])

    def test_a_lone_star_is_dropped(self):
        self.assertEqual(speak_hi.stress("तू *proxy लगा"), ("तू proxy लगा", []))

    def test_numbers_are_written_out(self):
        self.assertEqual(speak_hi.spelled({"id": "a", "text": "75% चाहिए"}), "पचहत्तर परसेंट चाहिए")

    def test_say_goes_before_text(self):
        self.assertEqual(speak_hi.spelled({"id": "a", "text": "Kabhi nahi…", "say": "कभी नहीं…"}), "कभी नहीं...")

    def test_hindi_in_latin_letters_is_refused(self):
        with self.assertRaises(SystemExit):
            speak_hi.spelled({"id": "a", "text": "Tu proxy laga degi meri?"})

    def test_silence_is_cut_from_both_ends(self):
        rate = 1000
        sound = np.concatenate([np.zeros(500), np.full(300, 0.5), np.zeros(500)]).astype(np.float32)
        self.assertAlmostEqual(len(speak_hi.trim(sound, rate)) / rate, 0.3 + speak_hi.LEAD_IN + speak_hi.TAIL + speak_hi.PAD, delta=0.005)
        self.assertIsNone(speak_hi.trim(np.zeros(100, dtype=np.float32), rate))


class Choosing(unittest.TestCase):
    def test_a_clear_take_wins(self):
        line = ["कभी नहीं यार, कभी नहीं", "Kabhi nahi yaar, kabhi nahi"]
        self.assertGreater(hear_hi.judge("कभी नहीं यार कभी नहीं", line, 1.6, 2), hear_hi.judge("अभी नहीं यार", line, 1.6, 2))

    def test_a_drawn_out_or_late_take_loses(self):
        line = ["कभी नहीं यार, कभी नहीं"]
        good = hear_hi.judge("कभी नहीं यार कभी नहीं", line, 1.6, 2)
        self.assertEqual(good, 1)
        self.assertEqual(hear_hi.judge("कभी नहीं यार कभी नहीं", line, 1.6), 1)
        self.assertLess(hear_hi.judge("कभी नहीं यार कभी नहीं", line, 3, 2), good)
        self.assertLess(hear_hi.judge("कभी नहीं यार कभी नहीं", line, 9, 20), good)

    def test_finds_where_a_short_line_babbles_on(self):
        words = [("नहीं", 0.5, 0.9), ("तू", 1.0, 1.0), ("से", 1.1, 1.2), ("नहीं", 1.5, None)]
        self.assertEqual(hear_hi.babble(words, ["*नहीं*."], 1.6), (0.5, 0.9))
        self.assertIsNone(hear_hi.babble([("कभी", 0.3, 0.3), ("नहीं", 0.7, None)], ["कभी नहीं"], 0.8))
        self.assertIsNone(hear_hi.babble([("नहीं", 0.5, None)], ["नहीं"], 0.6))

    def test_cuts_in_the_pause_and_fades_out(self):
        rate = 1000
        wave = np.concatenate([np.full(500, 0.3), np.zeros(200), np.full(400, 0.3)]).astype(np.float32)
        kept = hear_hi.cut(wave, rate, 0.48, 0.72)
        self.assertTrue(0.5 < len(kept) / rate < 0.5 + 0.2 + hear_hi.PAD)
        self.assertEqual(kept.max(), np.float32(0.3))
        self.assertFalse(kept[-int(hear_hi.PAD * rate):].any())


if __name__ == "__main__":
    unittest.main()
