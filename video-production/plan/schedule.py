"""Build plan/schedule.json (read by the daily poster) and plan/README.md from order.txt and the reels.

usage: python plan/schedule.py
"""
import json
import re
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
REELS = HERE.parent / "reels"
FILES = "https://github.com/campusloop-space/social-media-reels-posts/releases/download/"
AURA, STORIES = "aura-01", "stories-02"  # the releases that hold the videos
TIMES = ("13:05", "21:05")
RAW = "https://raw.githubusercontent.com/campusloop-space/social-media-reels-posts/main/video-production/reels/"


def opener():
    """The first reel was made by hand, so it has its own files and its own slot."""
    name = "2026-12-29-end-sem-aura"
    return {"n": 0, "at": f"2026-12-29T{TIMES[1]}:00+05:30", "reel": name, "title": "End-Sem Aura", "mood": "trap",
            "video": f"{RAW}{name}/end-sem-aura.mp4", "cover": f"{RAW}{name}/cover.jpg", "caption": (REELS / name / "caption.txt").read_text(encoding="utf-8").strip(),
            # Uploaded by hand with another caption, so the poster cannot recognise it on the account.
            "posted": "https://www.instagram.com/reel/DhiiURbTvTM/"}


OUT = {"cl-01-semester-wrapped": ("2026-12-30T00:57:00+05:30", "https://www.instagram.com/reel/Dhi03FyB3KJ/"),
       "tk-01-podcast-attendance": ("2026-12-30T13:10:00+05:30", "https://www.instagram.com/reel/DhkIr1gCwEO/"),
       "st-01-time-library": ("2026-12-30T21:20:00+05:30", "https://www.instagram.com/reel/DhlBHS8OSbj/")}  # sent by hand, outside the two slots a day; None until the link is known


def entry(n, at, name):
    """A plan row. A story keeps its texts in story.txt, an aura reel in script.json and caption.txt."""
    if (REELS / name / "story.txt").exists():
        story, release = header(name), STORIES
    else:
        script = json.loads((REELS / name / "script.json").read_text(encoding="utf-8"))
        story = {"title": re.sub(r"[*“”]", "", script["title"]).replace("/", " "), "mood": Path(script["song"]["file"]).stem.split("-")[0],
                 "caption": (REELS / name / "caption.txt").read_text(encoding="utf-8").strip()}
        release = AURA
    return {"n": n, "at": at, "reel": name, "title": story["title"], "mood": story["mood"], "video": f"{FILES}{release}/{name}.mp4",
            "cover": f"{FILES}{release}/{name}.jpg", "caption": story["caption"]}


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
    """(time, reel) for each row. A row with a day and a time keeps that slot, the others fill the free ones in order."""
    days = (start + timedelta(days=i) for i in range(len(rows)))
    times = [f"{day}T{time}:00+05:30" for day in days for time in TIMES][: len(rows)]
    fixed = {f"{day}T{time}:00+05:30": name for name, day, time in (r.split() for r in rows if " " in r)}
    if len(fixed) != sum(" " in r for r in rows) or not set(fixed) <= set(times):
        raise SystemExit("a fixed slot in order.txt is used twice or lies outside the plan")
    free = iter(r for r in rows if " " not in r)
    return [(at, fixed.get(at) or next(free)) for at in times]


def build():
    rows = [r.strip() for r in (HERE / "order.txt").read_text().splitlines() if r.strip() and not r.startswith("#")]
    start, names = date.fromisoformat(rows[0].split()[1]), [r.split()[0] for r in rows[1:]]
    if len(set(names) | set(OUT)) != len(names) + len(OUT):
        raise SystemExit("a reel is listed twice in order.txt, or it was already posted")
    posts = [opener()] + [{**entry(i + 1, at, name), **({"posted": link} if link else {})} for i, (name, (at, link)) in enumerate(OUT.items())]
    return posts + [entry(len(posts) + i, at, name) for i, (at, name) in enumerate(slots(rows[1:], start))]


def table(posts):
    lines = ["# Posting plan", "", f"{len(posts)} reels from {posts[0]['at'][:10]} to {posts[-1]['at'][:10]}, two a day at {' and '.join(TIMES)} IST.",
             "", "Made by `python plan/schedule.py` from `order.txt`. Change the order there, not here.", "", "| # | Day | Time | Reel | Song |", "|---|---|---|---|---|"]
    for p in posts:
        day = date.fromisoformat(p["at"][:10])
        lines.append(f"| {p['n']} | {day:%a %d %b} | {p['at'][11:16]} | [{p['title']}]({p.get('posted') or p['video']}) | {p['mood']} |")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    made = build()
    (HERE / "schedule.json").write_text(json.dumps({"account": "campusloop.space", "posts": made}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (HERE / "README.md").write_text(table(made), encoding="utf-8")
    print(f"{len(made)} posts, {made[0]['at']} to {made[-1]['at']}")
