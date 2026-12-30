"""How the English voices should say Hindi words: espeak reads "bhaiya" as "bay-ya" and "Golu" as "gah-loo"."""
import re

HINDI = {
    "aarav": "ˈɑːɹəv", "beta": "bˈeɪtə", "bhaiya": "bˈaɪjɑː", "dal": "dˈɑːl", "golu": "ɡˈoʊluː", "ji": "dʒˈiː",
    "paneer": "pənˈiːɹ", "roti": "ɹˈoʊtiː", "thali": "tˈɑːliː",
}


def sounds_of(text, phonemize):
    """The phonemes of a line. `phonemize(text)` is the ordinary English reading."""
    sounds = phonemize(text)
    for word, right in HINDI.items():
        if re.search(rf"\b{word}\b", text, re.IGNORECASE):
            sounds = sounds.replace(phonemize(word), right)
    return sounds
