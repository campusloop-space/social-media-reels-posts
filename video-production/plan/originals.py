"""The series for campusloop.space/originals: plan/originals.json, which the website reads every five minutes.

`plan/schedule.py` calls this after every change of the plan. The format is described in docs/ORIGINALS.md of the website.
A finished episode has two small files next to the ones for Instagram: `<id>.mp4` in the release WEB (made by
`engine/finish.sh <reel> web`) and `cover-540.jpg` in its reel folder. The website itself keeps an episode closed until its
time, and opens it for members one day earlier.
"""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
SERIES, REELS = HERE.parent / "series", HERE.parent / "reels"
REPO = "campusloop-space/social-media-reels-posts"
WEB = "originals-web"
RAW = f"https://raw.githubusercontent.com/{REPO}/main/video-production/reels/"
NEXT = "Follow @campusloop.space for the next one."
SOONER = "The next episode is a day early on campusloop.space."
EPISODE = re.compile(r"^((?:dk|sf)-\d)(\d\d)-")


def number(reel):
    """The short name of an episode ("dk-102"), or None for every other reel."""
    found = EPISODE.match(reel)
    return found[1] + found[2] if found else None


def following(reel):
    """The short name of the next episode."""
    found = EPISODE.match(reel)
    return f"{found[1]}{int(found[2]) + 1:02d}"


def with_promise(caption, reel, on_web):
    """A caption may only promise the early episode when that episode is really on the website already."""
    return caption.replace(NEXT, SOONER) if number(reel) and following(reel) in on_web else caption


def hook(cover):
    """The words of the cover as a sentence: IT KNEW MY *NAME* becomes "It knew my name"."""
    words = cover.replace("*", "").replace("/", " ")
    return re.sub(r"\bi\b", "I", words.capitalize()) if words.isupper() else words


def episode(script, post, on_web):
    reel = post["reel"]
    short, folder = number(reel), REELS / reel
    length = json.loads((folder / "script.json").read_text(encoding="utf-8")).get("duration")
    return {"id": short, "episode": script["episode"], "title": script["title"], "hook": hook(script["cover"]), "text": script["logline"], "at": post["at"],
            "seconds": round(length) if length else None,
            "cover": f"{RAW}{reel}/cover-540.jpg" if (folder / "cover-540.jpg").exists() else None,
            "video": f"https://github.com/{REPO}/releases/download/{WEB}/{short}.mp4" if short in on_web else None,
            "instagram": post.get("posted")}


def shows(posts, on_web):
    """Every series with the episodes that have a place in the plan."""
    planned = {number(p["reel"]): p for p in posts if number(p["reel"])}
    made = []
    for file in sorted(SERIES.glob("*/show.json")):
        show = json.loads(file.read_text(encoding="utf-8"))
        scripts = [json.loads(f.read_text(encoding="utf-8")) for f in sorted(file.parent.glob("e[0-9]*.json"))]
        rows = [(s, planned.get(f"{show['mark']}-{s['season']}{s['episode']:02d}")) for s in scripts]
        made.append({**{k: v for k, v in show.items() if k != "mark"}, "poster": None, "episodes": [episode(s, p, on_web) for s, p in rows if p]})
    return [s for s in made if s["episodes"]]


def write(posts, on_web):
    """`updated` only moves when something else did, so that the file does not change for nothing."""
    target = HERE / "originals.json"
    made = shows(posts, on_web)
    if target.exists() and json.loads(target.read_text(encoding="utf-8"))["shows"] == made:
        return
    now = datetime.now(timezone(timedelta(hours=5, minutes=30))).isoformat(timespec="seconds")
    target.write_text(json.dumps({"version": 1, "updated": now, "shows": made}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
