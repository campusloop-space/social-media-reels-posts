"""python judge.py <out>: listens to every take of every candidate in <out> and writes <out>/judged.json and a table.

Word errors: Whisper large-v3 (Hindi). Naturalness: UTMOS and NISQA (predicted listener score, 1 to 5). Cleanness: DNSMOS. Pitch, pace, hiss and
clipping are measured; "same" is how alike the lines of one character sound (ECAPA, cosine)."""
import json
import os
import re
import sys
from collections import defaultdict
from glob import glob

import librosa
import numpy as np
import parselmouth
import torch
from faster_whisper import WhisperModel
from speechbrain.inference.speaker import EncoderClassifier
from torchmetrics.functional.audio.dnsmos import deep_noise_suppression_mean_opinion_score as dnsmos
from torchmetrics.functional.audio.nisqa import non_intrusive_speech_quality_assessment as nisqa

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import hindi  # noqa: E402

RATE = 16000


def number(value):
    return None if value is None or not np.isfinite(value) else round(float(value), 3)


def guarded(measure):
    try:
        return measure()
    except Exception as problem:
        print("   could not measure:", type(problem).__name__, str(problem)[:120])
        return None


def measure(path, text, lang, ears, taste, faces):
    raw, rate = librosa.load(path, sr=None, mono=True)
    sound = librosa.resample(raw, orig_sr=rate, target_sr=RATE)
    sound, edges = librosa.effects.trim(sound, top_db=40)
    seconds = len(sound) / RATE
    parts, _ = ears.transcribe(sound, language=lang, beam_size=5, condition_on_previous_text=False, temperature=0)
    heard = " ".join(part.text.strip() for part in parts)
    wer, cer = hindi.errors(text, heard)
    wave = torch.from_numpy(sound)
    pitch = parselmouth.Sound(sound.astype(np.float64), RATE).to_pitch_ac(time_step=0.01, pitch_floor=60, pitch_ceiling=500).selected_array["frequency"]
    voiced = pitch[pitch > 0]
    tones = 12 * np.log2(voiced / np.median(voiced)) if len(voiced) > 10 else np.array([])
    power = librosa.feature.rms(y=sound, frame_length=400, hop_length=160)[0]
    lively = [value for value in (guarded(lambda: nisqa(wave, RATE)), guarded(lambda: dnsmos(wave, RATE, False)))]
    with torch.no_grad():
        face = faces.encode_batch(wave[None]).squeeze().numpy()
        utmos = float(taste(wave[None], RATE)[0])
    return {"heard": heard, "wer": number(wer), "cer": number(cer), "seconds": number(seconds), "utmos": number(utmos), "nisqa": number(lively[0][0]) if lively[0] is not None else None,
            "dnsmos": number(lively[1][3]) if lively[1] is not None else None, "clean": number(lively[1][2]) if lively[1] is not None else None,
            "pitch": number(np.median(voiced)) if len(voiced) else None, "melody": number(np.std(tones)) if len(tones) else None,
            "range": number(np.percentile(tones, 95) - np.percentile(tones, 5)) if len(tones) else None, "voiced": number(np.mean(pitch > 0)),
            "pace": number(hindi.syllables(text) / seconds), "clipped": number(np.mean(np.abs(raw) > 0.99)), "floor_db": number(20 * np.log10(np.percentile(power, 5) / power.max() + 1e-6))}, face / np.linalg.norm(face)


def main(out):
    with open(os.path.join(HERE, "lines.json"), encoding="utf-8") as file:
        wanted = {line["id"]: (line["hi"], "hi", line["who"], line["mood"]) for line in json.load(file)["lines"]}
    with open(os.path.join(HERE, "english.json"), encoding="utf-8") as file:
        wanted.update({line["id"]: (line["text"], "en", line["who"], "") for line in json.load(file)["lines"]})
    ears = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=os.cpu_count())
    taste = torch.hub.load("tarepan/SpeechMOS:v1.2.0", "utmos22_strong", trust_repo=True)
    faces = EncoderClassifier.from_hparams("speechbrain/spkrec-ecapa-voxceleb", savedir="/tmp/ecapa")
    report, table = {}, []
    for folder in sorted(glob(os.path.join(out, "*", ""))):
        name, takes, people = os.path.basename(folder.rstrip("/")), [], defaultdict(list)
        if os.path.exists(os.path.join(folder, "texts.json")):
            with open(os.path.join(folder, "texts.json"), encoding="utf-8") as file:
                wanted.update({line: (text, "hi", name, "") for line, text in json.load(file).items()})
        for path in sorted(glob(os.path.join(folder, "*.wav"))):
            numbered = re.match(r"(.+)\.(\d+)\.wav", os.path.basename(path))
            if not numbered:
                continue
            line, take = numbered.groups()
            if line not in wanted and name != "refs" and "." not in line:
                continue
            text, lang, who, mood = wanted.get(line) or wanted.get(line.split(".")[0]) or ("अच्छा सुनो, आज कॉलेज में एक बात हुई। पहले तो मुझे यकीन ही नहीं हुआ, लेकिन फिर सबने कहा कि सच है। अब तुम ही बताओ, मैं क्या करूँ?", "hi", line, "")
            result = guarded(lambda: measure(path, text, lang, ears, taste, faces))
            if result is None:
                continue
            facts, face = result
            people[line.partition(".")[2] or who].append((line, face))
            takes.append({"line": line, "take": int(take), "who": who, "mood": mood, **facts})
            print(name, line, take, facts["wer"], facts["utmos"], facts["nisqa"], repr(facts["heard"]), flush=True)
        if not takes:
            continue
        same = []
        for faces_ in people.values():
            for i, (line, face) in enumerate(faces_):
                others = [other for other_line, other in faces_ if other_line != line]
                if others:
                    same.append(float(np.dot(face, np.mean(others, 0) / np.linalg.norm(np.mean(others, 0)))))
        best = [min((t for t in takes if t["line"] == line), key=lambda t: (t["wer"], -t["utmos"])) for line in dict.fromkeys(t["line"] for t in takes)]
        def mean(rows, key):
            values = [row[key] for row in rows if row[key] is not None]
            return round(float(np.mean(values)), 3) if values else None
        speed = os.path.join(folder, "speed.json")
        summary = {"takes": len(takes), "wer": mean(takes, "wer"), "cer": mean(takes, "cer"), "best_wer": mean(best, "wer"), "utmos": mean(takes, "utmos"), "best_utmos": mean(best, "utmos"),
                   "nisqa": mean(takes, "nisqa"), "dnsmos": mean(takes, "dnsmos"), "melody": mean(takes, "melody"), "range": mean(takes, "range"), "pace": mean(takes, "pace"),
                   "same": round(float(np.mean(same)), 3) if same else None, "clipped": mean(takes, "clipped"), "floor_db": mean(takes, "floor_db"),
                   "speed": json.load(open(speed, encoding="utf-8"))["times_real_time"] if os.path.exists(speed) else None}
        report[name] = {"summary": summary, "takes": takes}
        table.append((name, summary))
        with open(os.path.join(out, "judged.json"), "w", encoding="utf-8") as file:
            json.dump(report, file, indent=1, ensure_ascii=False)
    keys = list(table[0][1])
    text = "\n".join(["| candidate | " + " | ".join(keys) + " |", "|---" * (len(keys) + 1) + "|"] + [f"| {name} | " + " | ".join(str(s[key]) for key in keys) + " |" for name, s in table])
    print(text)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as file:
            file.write(text + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
