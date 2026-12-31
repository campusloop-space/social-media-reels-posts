"""usage: python test_sfx.py (a second or two)"""
import unittest

import numpy as np

import sfx


def heard(x):
    """The pitch in Hz: the lowest strong peak of the spectrum around middle C."""
    part = x[2400:2400 + 32768]
    level = np.abs(np.fft.rfft(part * np.hanning(len(part)), 1 << 18)); hz = np.fft.rfftfreq(1 << 18, 1 / sfx.SR)
    near = (hz > 230) & (hz < 560); hz, level = hz[near], level[near]
    first = np.argmax(level > 0.3 * level.max()); peak = level[first:first + 60]
    return hz[first + np.argmax(peak)]


class Piano(unittest.TestCase):
    def test_every_note_of_the_octave_has_its_pitch(self):
        for step in range(13):
            want = 261.63 * 2 ** (step / 12)
            with self.subTest(hz=round(want, 1)):
                got = heard(sfx.MAKERS['piano']({'freq': want}))
                self.assertLess(abs(1200 * np.log2(got / want)), 12)

    def test_a_note_starts_at_once_and_ends_in_silence(self):
        x = sfx.MAKERS['piano']({'freq': 392.0, 'secs': 0.8})
        self.assertEqual(len(x), int(0.8 * sfx.SR))
        self.assertGreater(np.abs(x[:int(0.06 * sfx.SR)]).max(), 0.3)
        self.assertLess(np.abs(x[-50:]).max(), 0.01)
        self.assertLessEqual(np.abs(x).max(), 1.0)


if __name__ == '__main__':
    unittest.main()
