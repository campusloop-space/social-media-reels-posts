"""python -m unittest test_speak  (needs onnxruntime and tokenizers, like speak.py)"""
import unittest

import speak

SLOWEST = 0.09  # seconds a letter, slower than any take that was kept so far


class Longest(unittest.TestCase):
    def test_a_long_line_gets_the_time_to_end(self):
        line = "You ask the tree one question, forty-one times. If I am absent, will anyone notice?"
        self.assertGreater(speak.longest(line) / speak.TOKENS, SLOWEST * len(line))

    def test_a_short_line_cannot_run_away(self):
        self.assertLess(speak.longest("No.") / speak.TOKENS, 3)


if __name__ == "__main__":
    unittest.main()
