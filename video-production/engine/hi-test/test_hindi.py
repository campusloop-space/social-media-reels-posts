import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from hindi import NUMBERS, alike, errors, syllables


def test_same_sound_other_spelling():
    assert len(NUMBERS) == 101
    for wanted, heard in [("इस कॉलेज में अटेंडेंस ही सब कुछ है।", "इस college में attendance ही सब कुछ है"), ("पचहत्तर परसेंट।", "75%"), ("पचहत्तर percent", "७५ परसेंट"), ("वो वहीं खड़ा है।", "वह वहीं खड़ा है"),
                          ("प्रोजेक्ट पार्टनर है", "project partner है"), ("प्रॉक्सी", "proxy"), ("मैं हूँ", "मैं हूं"), ("असाइनमेंट आज सबमिट करना था", "assignment आज submit करना था"), ("library में", "लाइब्रेरी में"), ("हिन्दी", "हिंदी"),
                          ("एग्ज़ाम", "exam"), ("टाइम पे", "time पे"), ("क्लास", "class"), ("शॉर्ट", "short")]:
        assert errors(wanted, heard) == (0.0, 0.0), (wanted, heard, errors(wanted, heard))


def test_real_mistakes_count():
    assert errors("कभी नहीं", "अभी नहीं")[0] == 0.5
    assert errors("प्यार बाद में", "")[0] == 1.0
    assert not alike("partner", "project")
    assert not alike("काम", "नाम")
    assert errors("Will you mark my attendance", "Will you mark my attention")[0] == 0.2


def test_syllables():
    assert syllables("कभी नहीं") == 4
    assert syllables("Is college mein attendance hi") == 8
