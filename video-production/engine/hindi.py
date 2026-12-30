"""Compares what a listener wrote down with what a Hindi or Hinglish line should say.

Speech recognition spells one sound in many ways (कॉलेज, college, कालेज; ७५%, पचहत्तर परसेंट), so words are compared by how they sound:

    errors("मैं इस college में हूँ", "मैं इस कॉलेज में हूं")  ->  (0.0, 0.0)    word error rate, letter error rate
"""
import re
import unicodedata
from difflib import SequenceMatcher

NUMBERS = """शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस
तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन
चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी
अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ""".split()
SAME = {"यह": "ये", "वह": "वो", "छः": "छह", "छे": "छह", "नही": "नहीं", "क्यो": "क्यों", "मै": "मैं", "न": "ना", "हां": "हाँ"}
HINDI = {"क": "k", "ख": "k", "ग": "g", "घ": "g", "ङ": "n", "च": "c", "छ": "c", "ज": "j", "झ": "j", "ञ": "n", "ट": "t", "ठ": "t", "ड": "d", "ढ": "d", "ण": "n", "त": "t", "थ": "t",
         "द": "d", "ध": "d", "न": "n", "प": "p", "फ": "f", "ब": "b", "भ": "b", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "s", "ष": "s", "स": "s", "ह": "h", "ं": "n"}
LATIN = [("exa", "gja"), ("tion", "sn"), ("sch", "sk"), ("ch", "c"), ("sh", "s"), ("ph", "f"), ("th", "t"), ("kh", "k"), ("gh", "g"), ("dh", "d"), ("bh", "b"), ("jh", "j"), ("ck", "k"), ("qu", "kv"),
         ("ce", "s"), ("ci", "s"), ("cy", "s"), ("ge", "j"), ("x", "ks"), ("q", "k"), ("c", "k"), ("w", "v"), ("z", "j")]
ALIKE = 0.7
VOWELS = "अआइईउऊऋएऐओऔऑ"
SIGNS = "ािीुूृेैोौॉ"
VIRAMA = "्"


def tidy(word):
    """A Hindi word without the spelling choices that sound the same."""
    word = unicodedata.normalize("NFD", word).replace("\u093c", "").replace("ँ", "ं")
    word = re.sub(r"[नमणञङ]्(?=[क-ह])", "ं", word)
    word = SAME.get(word, word).replace("ँ", "ं")
    return word.translate(str.maketrans("ीूॉऑईऊः", "िुाआइउह"))


def words(text):
    text = text.lower().replace("%", " परसेंट ").translate(str.maketrans("०१२३४५६७८९", "0123456789"))
    text = re.sub(r"\d+", lambda number: " " + (NUMBERS[int(number[0])] if int(number[0]) <= 100 else number[0]) + " ", text)
    return [word for word in re.sub(r"[^\w\u0900-\u0963\u0970-\u097f]|_", " ", text).split() if word]


def bones(word):
    """The consonants of a word, whichever script it is in."""
    if re.search(r"[a-z]", word):
        for old, new in LATIN:
            word = word.replace(old, new)
        word = re.sub(r"(?<=.)y(?![aeiou])|[aeiou]", "", word)
    else:
        word = "".join(HINDI.get(letter, "") for letter in tidy(word))
    return re.sub(r"(.)\1+", r"\1", word)


def closeness(heard, wanted):
    """1 for the same word, 0 for another word, in between for the same word in the other script or a slip of spelling."""
    a, b = tidy(heard), tidy(wanted)
    if a == b:
        return 1.0
    x, y = bones(heard), bones(wanted)
    english = [bool(re.search(r"[a-z]", word)) for word in (heard, wanted)]
    if not x or not y or all(english):
        return 0.0
    if any(english):
        near = SequenceMatcher(None, x, y).ratio()
    else:
        near = SequenceMatcher(None, a, b).ratio() if x == y else 0.0
    return near if near >= ALIKE else 0.0


def alike(heard, wanted):
    return closeness(heard, wanted) > 0


def distance(a, b, same=lambda x, y: x == y):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (not same(x, y)))
    return row[-1]


def errors(wanted, heard):
    """(word error rate, letter error rate) of what was heard; 0 is perfect."""
    want, got = words(wanted), words(heard)
    if not want:
        return 0.0, 0.0
    # A word that sounds right takes the wanted spelling before letters are counted.
    nearest = [max(want, key=lambda w: closeness(g, w)) for g in got]
    settled = [tidy(w if alike(g, w) else g) for g, w in zip(got, nearest)]
    a, b = "".join(tidy(w) for w in want), "".join(settled)
    return min(1.0, distance(want, got, lambda w, g: alike(g, w)) / len(want)), min(1.0, distance(a, b) / max(1, len(a)))


def syllables(text):
    """About how many syllables a line has, to tell a rushed take from a slow one."""
    count = 0
    for word in words(text):
        if re.search(r"[a-z]", word):
            count += max(1, len(re.findall(r"[aeiouy]+", re.sub(r"e$", "", word))))
            continue
        for i, letter in enumerate(word):
            follows = word[i + 1] if i + 1 < len(word) else ""
            if letter in VOWELS or letter in SIGNS:
                count += 1
            elif "क" <= letter <= "ह" and follows and follows not in SIGNS and follows not in VIRAMA + "\u093c":
                count += 1
    return max(1, count)
