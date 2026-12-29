"""What a speaker's hands do: one gesture per phrase, chosen from its words. The poses are in web/acting.js."""
import re

SHORT = 0.42  # a phrase shorter than this only gets a nod
RULES = [  # the first match wins
    ("open", r"\?$"),
    ("chop", r"\b(no|not|never|nobody|nothing|none|stop|don't|doesn't|can't|won't|isn't|didn't)\b"),
    ("wide", r"\b(every|everything|everyone|all|whole|anything|lots|huge)\b"),
    ("count", r"\b(one|two|three|four|five|six|ten|forty|sixty|hundred|\d+)\b"),
    ("you", r"\byou(r|'ve|'re|'ll)?\b"),
    ("self", r"\b(i|i'm|i've|i'll|me|my|mine)\b"),
]
GUESS = "saAaMEaSsOaM"  # a mouth for layout stills, before there is a voice


def guess_mouth(secs, fps=30):
    return "".join(GUESS[(i // 2) % len(GUESS)] for i in range(int(secs * fps))) + "M"


def phrases(captions):
    """Join the short captions back into phrases that end at a comma, full stop or question mark."""
    out, group = [], []
    for caption in captions:
        group.append(caption)
        if re.search(r"[.?!,\u2026:;]$", caption["text"]):
            out.append(group)
            group = []
    return out + ([group] if group else [])


def beats(captions):
    """[{at, g}] with the gesture for each phrase. The same gesture never comes twice in a row."""
    out = []
    for group in phrases(captions):
        text, at = " ".join(c["text"] for c in group).lower(), group[0]["at"]
        kind = next((g for g, rule in RULES if re.search(rule, text)), "beat")
        if group[-1]["until"] - at < SHORT:
            kind = "still"
        elif out and out[-1]["g"] == kind:
            kind = "beatL" if kind == "beat" else "beat"
        out.append({"at": at, "g": kind})
    return out
