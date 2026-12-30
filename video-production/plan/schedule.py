"""Build plan/schedule.json (read by the daily poster), plan/originals.json (read by the website) and plan/README.md from order.txt and the reels.

usage: python plan/schedule.py
"""
import json
import re
import urllib.request
from datetime import date, timedelta
from pathlib import Path
from urllib.error import HTTPError

import changes
import originals

HERE = Path(__file__).resolve().parent
REELS = HERE.parent / "reels"
REPO = "campusloop-space/social-media-reels-posts"
FILES = f"https://github.com/{REPO}/releases/download/"
AURA, STORIES = "aura-01", "stories-02"  # the releases that hold the videos
TIMES = ("09:35", "13:05", "18:05", "21:05")  # four a day, at least three hours apart
RAW = f"https://raw.githubusercontent.com/{REPO}/main/video-production/reels/"


def opener():
    """The first reel was made by hand, so it has its own files and its own slot."""
    name = "2026-12-29-end-sem-aura"
    return {"n": 0, "at": "2026-12-29T21:05:00+05:30", "reel": name, "title": "End-Sem Aura", "mood": "trap",
            "video": f"{RAW}{name}/end-sem-aura.mp4", "cover": f"{RAW}{name}/cover.jpg", "caption": (REELS / name / "caption.txt").read_text(encoding="utf-8").strip(),
            # Uploaded by hand with another caption, so the poster cannot recognise it on the account.
            "posted": "https://www.instagram.com/reel/DhiiURbTvTM/"}


OUT = {"cl-01-semester-wrapped": ("2026-12-30T00:57:00+05:30", "https://www.instagram.com/reel/Dhi03FyB3KJ/"),
       "tk-01-podcast-attendance": ("2026-12-30T13:10:00+05:30", "https://www.instagram.com/reel/DhkIr1gCwEO/"),
       "st-01-time-library": ("2026-12-30T21:20:00+05:30", "https://www.instagram.com/reel/DhlBHS8OSbj/"),
       "au-02-deadline": ("2026-12-31T00:20:00+05:30", "https://www.instagram.com/reel/DhlXfMiy1xN/")}  # sent by hand, outside the two slots a day; None until the link is known


def files_of(release):
    """The names of the files in a release. A release that was not made yet has none."""
    request = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases/tags/{release}", headers={"user-agent": "reel-plan"})
    for tries_left in range(4, -1, -1):
        try:
            with urllib.request.urlopen(request, timeout=10) as reply:
                return {a["name"] for a in json.load(reply)["assets"]}
        except OSError as problem:  # GitHub does not always answer from here
            if isinstance(problem, HTTPError) and problem.code == 404:
                return set()
            if not tries_left:
                raise


def finished(files):
    """The reels whose video and cover are in the release. A reel that is planned but not finished is marked, and the poster passes it by."""
    return {f[:-4] for f in files if f.endswith(".mp4") and f[:-4] + ".jpg" in files}


def entry(n, at, name, on_web=()):
    """A plan row. A story keeps its texts in story.txt, every other reel in script.json and caption.txt."""
    if (REELS / name / "story.txt").exists():
        story, release = header(name), STORIES
    else:
        script = json.loads((REELS / name / "script.json").read_text(encoding="utf-8"))
        title = f"{script['series'].title()} {script['episode']}: {script['name']}" if "series" in script else re.sub(r"[*“”]", "", script["title"]).replace("/", " ")
        story = {"title": title, "mood": Path(script.get("song", {}).get("file", "score")).stem.split("-")[0],
                 "caption": (REELS / name / "caption.txt").read_text(encoding="utf-8").strip()}
        release = AURA
    return {"n": n, "at": at, "reel": name, "title": story["title"], "mood": story["mood"], "video": f"{FILES}{release}/{name}.mp4",
            "cover": f"{FILES}{release}/{name}.jpg", "caption": originals.with_promise(story["caption"], name, on_web)}


def header(name):
    """The `key: value` lines above `---`, with continued caption lines joined."""
    fields, key = {}, None
    for row in (REELS / name / "story.txt").read_text(encoding="utf-8").split("\n---")[0].splitlines():
        found = re.match(r"^(\w+):\s*(.*)$", row)
        if found:
            key = found[1]
            fields[key] = found[2]
        elif key:
            fields[key] += "\n" + row.strip()
    return fields


def slots(rows, start):
    """(time, reel) for each row. A row with a day and a time keeps that slot, the others fill the free ones in order.

    `start` is the first day, or the first day and time. Fixed rows may lie weeks ahead (a festival), the free ones close up.
    """
    fixed = {f"{day}T{time}:00+05:30": name for name, day, time in (r.split() for r in rows if " " in r)}
    if len(fixed) != sum(" " in r for r in rows) or any(at[11:16] not in TIMES or at < start for at in fixed):
        raise SystemExit("a fixed slot in order.txt is used twice, lies before the start or is not one of the daily times")
    first, free = date.fromisoformat(start[:10]), [r for r in rows if " " not in r]
    days = (first + timedelta(days=i) for i in range(len(rows) + 1))
    times = [at for at in (f"{day}T{time}:00+05:30" for day in days for time in TIMES) if at >= start and at not in fixed]
    return sorted([*fixed.items(), *zip(times, free)])


def build(files, on_web):
    rows = [r.strip() for r in (HERE / "order.txt").read_text().splitlines() if r.strip() and not r.startswith("#")]
    start, names = "T".join(rows[0].split()[1:]), [r.split()[0] for r in rows[1:]]
    if len(set(names) | set(OUT)) != len(names) + len(OUT):
        raise SystemExit("a reel is listed twice in order.txt, or it was already posted")
    posts = [opener()] + [{**entry(i + 1, at, name), **({"posted": link} if link else {})} for i, (name, (at, link)) in enumerate(OUT.items())]
    ready = finished(files)
    planned = [entry(len(posts) + i, at, name, on_web) for i, (at, name) in enumerate(slots(rows[1:], start))]
    return posts + [p if p["reel"] in ready else {**p, "making": True} for p in planned]


def table(posts):
    lines = ["# Posting plan", "", f"{len(posts)} reels from {posts[0]['at'][:10]} to {posts[-1]['at'][:10]}, up to four a day at {', '.join(TIMES)} IST.",
             "", "Made by `python plan/schedule.py` from `order.txt`. Change the order there, not here.", "", "| # | Day | Time | Reel | Song | State |", "|---|---|---|---|---|---|"]
    for p in posts:
        day = date.fromisoformat(p["at"][:10])
        lines.append(f"| {p['n']} | {day:%a %d %b} | {p['at'][11:16]} | [{p['title']}]({p.get('posted') or p['video']}) | {p['mood']} | {'posted' if p.get('posted') else 'in the making' if p.get('making') else 'ready'} |")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    on_web = {f[:-4] for f in files_of(originals.WEB)}
    made = build(files_of(AURA), on_web)
    (HERE / "schedule.json").write_text(json.dumps({"account": "campusloop.space", "posts": made}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (HERE / "README.md").write_text(table(made), encoding="utf-8")
    originals.write(changes.apply(made, changes.load()), on_web)
    print(f"{len(made)} posts, {made[0]['at']} to {made[-1]['at']}")
