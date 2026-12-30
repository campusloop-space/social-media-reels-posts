"""Shared by the generators: the lines, the takes, a stopwatch, and the output layout <out>/<candidate>/<line>.<take>.wav."""
import json
import os
import resource
import time

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
TAKES = int(os.environ.get("TAKES", 3))


def lines():
    with open(os.path.join(HERE, "lines.json"), encoding="utf-8") as file:
        data = json.load(file)
    only = os.environ.get("ONLY", "").split()
    return data["characters"], [line for line in data["lines"] if not only or line["id"] in only]


class Folder:
    """Collects the takes of one candidate and how long they took."""

    def __init__(self, out, name):
        self.path, self.name, self.log = os.path.join(out, name), name, []
        os.makedirs(self.path, exist_ok=True)

    def take(self, line, number, speak, text=""):
        start = time.time()
        try:
            sound, rate = speak()
        except Exception as problem:  # one bad take must not lose the others
            print(self.name, line, number, "FAILED", type(problem).__name__, problem, flush=True)
            return
        spent, sound = time.time() - start, np.asarray(sound, dtype=np.float32).squeeze()
        if sound.size < rate // 10:
            print(self.name, line, number, "EMPTY", flush=True)
            return
        sf.write(os.path.join(self.path, f"{line}.{number}.wav"), np.clip(sound, -1, 1), rate)
        seconds = len(sound) / rate
        self.log.append({"line": line, "take": number, "seconds": round(seconds, 2), "spent": round(spent, 1), "text": text})
        print(self.name, line, number, f"{seconds:.2f}s in {spent:.1f}s = {spent / seconds:.1f}x", repr(text), flush=True)
        with open(os.path.join(self.path, "speed.json"), "w", encoding="utf-8") as file:
            json.dump({"times_real_time": round(sum(t["spent"] for t in self.log) / sum(t["seconds"] for t in self.log), 2),
                       "memory_gb": round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e6, 1), "takes": self.log}, file, indent=1, ensure_ascii=False)
