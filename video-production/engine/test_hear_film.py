"""python -m unittest test_hear_film  (needs faster-whisper, like hear_film.py)"""
import unittest

import hear
import hear_film


class Spelled(unittest.TestCase):
    def test_digits_become_the_words_of_the_script(self):
        self.assertEqual(hear_film.spelled("Mira, you have 98%."), "Mira, you have ninety eight percent.")
        self.assertEqual(hear_film.spelled("by lunch 40,000 views"), "by lunch forty thousand views")
        self.assertEqual(hear_film.spelled("room 217"), "room two hundred seventeen")

    def test_zero_and_very_long_numbers(self):
        self.assertEqual(hear_film.spelled("0 likes"), "zero likes")
        self.assertEqual(hear_film.spelled("9876543210"), "9876543210")

    def test_a_line_with_a_number_is_understood(self):
        self.assertGreater(hear.likeness(hear_film.spelled("Meera, you have 98%."), ["Meera? You have ninety-eight percent."]), 0.95)


if __name__ == "__main__":
    unittest.main()
