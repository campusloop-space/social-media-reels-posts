"""Build plan/schedule.json (read by the daily poster) and plan/README.md from order.txt and the stories.

usage: python plan/schedule.py
"""
import json
import re
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
REELS = HERE.parent / "reels"
FILES = "https://github.com/campusloop-space/social-media-reels-posts/releases/download/"
TIMES = ("13:05", "21:05")
SERIES = "rm-"                         # ROOM 217: one episode every evening, in the order of the folder names
SERIES_START, SERIES_TIME = date(2027, 1, 1), "21:05"
TIMES_BESIDE_SERIES = ("13:05", "18:05")
RAW = "https://raw.githubusercontent.com/campusloop-space/social-media-reels-posts/main/video-production/reels/"


def opener():
    """The first reel was made by hand before the stories, so it has its own files and its own slot."""
    name = "2026-12-29-end-sem-aura"
    return {"n": 0, "at": f"2026-12-29T{TIMES[1]}:00+05:30", "reel": name, "title": "End-Sem Aura", "mood": "trap",
            "video": f"{RAW}{name}/end-sem-aura.mp4", "cover": f"{RAW}{name}/cover.jpg", "caption": (REELS / name / "caption.txt").read_text(encoding="utf-8").strip(),
            # Uploaded by hand with another caption, so the poster cannot recognise it on the account.
            "posted": "https://www.instagram.com/reel/DhiiURbTvTM/"}


EARLY = {"cl-01-semester-wrapped": ("2026-12-30T00:57:00+05:30", "https://www.instagram.com/reel/Dhi03FyB3KJ/")}  # went out before its slot


def entry(n, at, name):
    story, files = header(name), f"{FILES}{'series-01' if name.startswith(SERIES) else 'stories-02'}/{name}"
    title = f"ROOM 217 {story['episode']}: {story['title']}" if "episode" in story else story["title"]
    return {"n": n, "at": at, "reel": name, "title": title, "mood": story["mood"], "video": f"{files}.mp4", "cover": f"{files}.jpg", "caption": credited(story)}


def credited(story):
    """The caption, with the music credit that a CC BY licence asks for above the hashtags."""
    library = json.loads((HERE.parent / "music" / "library.json").read_text(encoding="utf-8"))
    tracks = [library[t.split("@")[0]] for t in story.get("track", "").split()]
    titles = " and ".join(f'"{t["title"]}"' for t in tracks if t["licence"].startswith("CC BY"))
    if not titles:
        return story["caption"]
    text, _, tags = story["caption"].rpartition("\n")
    return f"{text}\nMusic: {titles} by Kevin MacLeod, incompetech.com, CC BY 4.0 (creativecommons.org/licenses/by/4.0), edited\n{tags}"


def header(name):
    """The `key: value` lines above `---`, with continued caption lines joined, and what an episode shares with its series."""
    fields, key = {}, None
    for row in (REELS / name / "story.txt").read_text(encoding="utf-8").split("\n---")[0].splitlines():
        found = re.match(r"^(\w+):\s*(.*)$", row)
        if found:
            key = found[1]
            fields[key] = found[2]
        elif key:
            fields[key] += "\n" + row.strip()
    if "series" in fields:
        shared = (HERE.parent / "stories" / "series" / f"{fields['series']}.txt").read_text(encoding="utf-8")
        return {**dict(re.findall(r"^(\w+):\s*(.*)$", shared, re.M)), **fields}
    return fields


def slots(rows, start):
    """(time, reel) for each row. A row with a day and a time keeps that slot, the others fill the free ones in order."""
    days = (start + timedelta(days=i) for i in range(len(rows)))
    times = [f"{day}T{time}:00+05:30" for day in days for time in (TIMES if day < SERIES_START else TIMES_BESIDE_SERIES)][: len(rows)]
    fixed = {f"{day}T{time}:00+05:30": name for name, day, time in (r.split() for r in rows if " " in r)}
    if len(fixed) != sum(" " in r for r in rows) or not set(fixed) <= set(times):
        raise SystemExit("a fixed slot in order.txt is used twice or lies outside the plan")
    free = iter(r for r in rows if " " not in r)
    return [(at, fixed.get(at) or next(free)) for at in times]


def episodes():
    """(time, reel) for the series, one a day."""
    names = sorted(p.parent.name for p in REELS.glob(f"{SERIES}*/story.txt"))
    return [(f"{SERIES_START + timedelta(days=i)}T{SERIES_TIME}:00+05:30", name) for i, name in enumerate(names)]


def build():
    rows = [r.strip() for r in (HERE / "order.txt").read_text().splitlines() if r.strip() and not r.startswith("#")]
    start, names = date.fromisoformat(rows[0].split()[1]), [r.split()[0] for r in rows[1:]]
    if len(set(names) | set(EARLY)) != len(names) + len(EARLY):
        raise SystemExit("a reel is listed twice in order.txt, or it was already posted")
    posts = [opener()] + [{**entry(i + 1, at, name), "posted": link} for i, (name, (at, link)) in enumerate(EARLY.items())]
    for at, name in sorted(slots(rows[1:], start) + episodes()):
        posts.append(entry(len(posts), at, name))
    return posts


def table(posts):
    lines = ["# Posting plan", "", f"{len(posts)} reels from {posts[0]['at'][:10]} to {posts[-1]['at'][:10]}, two a day at {' and '.join(TIMES)} IST.",
             f"From {SERIES_START} there are three a day: {' and '.join(TIMES_BESIDE_SERIES)}, and an episode of the series ROOM 217 at {SERIES_TIME}.",
             "", "Made by `python plan/schedule.py` from `order.txt`. Change the order there, not here.", "", "| # | Day | Time | Reel | Mood |", "|---|---|---|---|---|"]
    for p in posts:
        day = date.fromisoformat(p["at"][:10])
        lines.append(f"| {p['n']} | {day:%a %d %b} | {p['at'][11:16]} | [{p['title']}]({p.get('posted') or p['video']}) | {p['mood']} |")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    made = build()
    (HERE / "schedule.json").write_text(json.dumps({"account": "campusloop.space", "posts": made}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (HERE / "README.md").write_text(table(made), encoding="utf-8")
    print(f"{len(made)} posts, {made[0]['at']} to {made[-1]['at']}")
