"""python -m unittest test_hear  (needs faster-whisper, like hear.py)"""
import unittest

import hear

LINE = ["You ask the tree one question. If I am *absent,* will anyone notice?"]


class Ending(unittest.TestCase):
    def test_the_whole_line_has_its_end(self):
        self.assertGreater(hear.ending("You ask the tree one question if I'm absent will anyone notice.", LINE), 0.95)

    def test_a_line_that_stops_early_has_not(self):
        self.assertLess(hear.ending("You ask the tree one question. If I am absent.", LINE), 0.6)

    def test_a_swallowed_last_word_is_noticed(self):
        self.assertLess(hear.ending("one very awake wa-", ["One very awake *warden.*"]), 0.75)


if __name__ == "__main__":
    unittest.main()
