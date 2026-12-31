"""Set the clock of a told story: every line starts when the one before it has ended, and captions follow the words.

usage: python clock.py <script.json> <voice dir>

Reads the length of <voice dir>/<line>.wav. A line may have "gap", the pause after it in seconds, and "speed". Without a voice file the length is
guessed from the text. An effect may name a "line" and "plus", its distance from that line in seconds. Writes "at", "secs" and "max" of every line, "at" of those effects, the captions and the duration back into script.json.
"""
import json
import os
import re
import sys

import soundfile as sf

LEAD, GAP, TAIL = 0.15, 0.3, 1.6
PADDING = 0.11    # silence that speak.py leaves at the end of a take
WIDE = 30         # letters in one caption
SHORT = 18        # two phrases share a caption up to this length
SECONDS_A_LETTER = 0.062


def pieces(text):
    """The caption phrases of a line: cut at punctuation, long phrases again in the middle, and never one word alone if it fits beside another."""
    found = []
    for phrase in re.findall(r"(?:[^,.;:?!…]|(?<=\d)[,.:](?=\d))+[,.;:?!…]*[”’\"]?[*]*", text):  # 1:59 and 74.9 stay whole
        words, plain = phrase.split(), phrase.replace("*", "").strip()
        parts = min(len(words), -(-len(plain) // WIDE))
        size = -(-len(words) // parts) if parts else 1
        found += [" ".join(words[i:i + size]) for i in range(0, len(words), size)]
    joined = []
    for piece in found:
        if joined and piece.lstrip("*")[0] != "“" and fits(joined[-1], piece):  # words in quotes get a caption of their own
            joined[-1] += " " + piece
        else:
            joined.append(piece)
    return balanced(joined)


def fits(before, after):
    """Short neighbours share a caption. A single word may make it a little wider."""
    lone = min(len(before.split()), len(after.split())) == 1
    return len((before + " " + after).replace("*", "")) <= (WIDE + 6 if lone else SHORT)


def balanced(parts):
    """Close and reopen *stars* that run over a cut."""
    out, on = [], False
    for part in parts:
        whole = ("*" if on else "") + part
        on = whole.count("*") % 2 == 1
        out.append(whole + ("*" if on else ""))
    return out


def set_clock(script, folder):
    now, lines, captions = LEAD, [], []
    for line in script["lines"]:
        path = os.path.join(folder, line["id"] + ".wav")
        plain = line["text"].replace("*", "")
        secs = sf.info(path).duration - PADDING if os.path.exists(path) else 0.25 + SECONDS_A_LETTER * len(plain)
        secs /= line.get("speed", 1)
        lines.append({**line, "at": round(now, 3), "secs": round(secs, 3), "max": round(secs + 0.02, 3)})
        parts = pieces(line["text"])
        total, start = sum(len(part) + 2 for part in parts), now
        for part in parts:
            end = start + secs * (len(part) + 2) / total
            captions.append({"text": part, "at": round(start, 3), "until": round(end, 3)})
            start = end
        captions[-1]["until"] = round(now + secs + min(0.22, line.get("gap", GAP)), 3)
        now += secs + line.get("gap", GAP)
    start = {line["id"]: line["at"] for line in lines}
    fx = [{**e, "at": round(start[e["line"]] + e.get("plus", 0), 3)} if "line" in e else e for e in script.get("fx", [])]
    duration = round((now + script.get("tail", TAIL)) * script["fps"]) / script["fps"]
    card = {"endAt": round(duration - script["card"], 3)} if "card" in script else {}  # an episode ends on a still picture that names the next one
    return {**script, **card, "fx": fx, "lines": lines, "captions": captions, "duration": duration}


def main(path, folder):
    with open(path, encoding="utf-8") as file:
        script = json.load(file)
    made = set_clock(script, folder)
    with open(path, "w", encoding="utf-8") as file:
        file.write(json.dumps(made, indent=1, ensure_ascii=False) + "\n")
    for line in made["lines"]:
        print(f"{line['at']:6.2f} {line['secs']:5.2f}  {line['id']:4} {line['text']}")
    print("duration", made["duration"])


if __name__ == "__main__":
    main(*sys.argv[1:])
