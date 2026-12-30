# CampusLoop studio

The dashboard for the reels: https://studio.campusloop.space

| Page | What it is for |
|---|---|
| Today | The next reel with its countdown, what needs a look, the last and next posts, the production line (ready ahead, in the making, next free slots), the account's numbers |
| Timetable | Every reel by day and time, with a search and filters for series, stories, aura and events. Free slots show as dashed boxes |
| Watch | All reels one after the other. Arrow keys, `j` and `k`, or a swipe change the reel |
| Series | Each CampusLoop Original as a show: poster, promise, people, episodes and the ideas for season 2. An episode opens with its video, storyboard, cliffhanger and full script |
| Numbers | Accounts reached and new followers per day, views per reel, all posts in a table |
| Comments | What people wrote under the last posts |
| Music | Every track, its licence, and the reels it is in |
| Playbook | How this account posts and what its audience likes, from `plan/PLAYBOOK.md`, with today's figures beside the rules |
| Uploads | Reference videos, songs and any other file. Each gets an ID, such as `V-7K3Q`, to paste in a chat |
| Controls | Posting on or off, a test run that posts nothing, the poster's log, the password |

A click on a reel opens it: move it to another slot, hold it, change its caption, or post it now. A story also shows its storyboard and script there.

## Reels in the making

`plan/schedule.py` marks a reel as "in the making" when its video or cover is not in the GitHub release. So after a finished reel is uploaded there, run `plan/schedule.py` again. Until then the studio shows how far the reel is instead of a broken video, the poster passes it by, and it cannot be posted by hand. `making.py` reads the state from the reel's folder each time, so nobody has to keep a list:

| Step | Done when |
|---|---|
| Script | `script.json` has lines |
| Voices | `build/voice/` has a recording for every line. Half done while some are missing |
| Picture | There is a `scene.js` and a storyboard, `build/final-sheet.jpg` or `build/sheet.jpg`. Half done with one of the two |
| Video | The reel's `.mp4` exists and has not changed for 30 seconds |

`shows.py` builds the Series page from `series/`. A new folder there with a `bible.md` and episodes `e01.json`, `e02.json` and so on appears by itself. An entry in `KNOWN` gives its speakers their full names. The poster is the first cover that exists. Until then the page draws one.

A reel counts as an event reel when the first hashtag of its planned caption starts with an event's tag, such as `#newyear2027`. The tags are in `EVENTS` in `board.py`.

The small previews are made within five minutes after a reel is finished and in the plan. Every six hours all of them are compared with the release again.

## How it works

- `run.py` runs everything: the web server, the Cloudflare tunnel, the Instagram sync and the small previews. Cron calls it every five minutes, and it ends at once if it already runs.
- Changes are kept in `~/.local/state/campusloop-reels/changes.json` and lie over `plan/schedule.json`. The plan in Git stays as it was made. `plan/post.py` reads both. A new `plan/schedule.json` keeps the changes, so look at the timetable after making one.
- `plan/post.py` still does all the posting, from cron. If the studio is down, the reels go out as planned.
- The poster and the studio share one lock, so nothing changes while a reel is being posted.
- The poster knows a reel on Instagram by the first line of its caption, and notes each reel that it has posted. The studio therefore refuses a first line that is empty, used twice or contains `#` or `%`, and any new caption for a reel that was already sent.
- Parts of a story stay in order. Holding an episode holds the ones after it.
- Composio counts every read of Instagram's numbers. New reels are read every four hours, reels up to four weeks old once a day, older ones once.

## Run it

```bash
python3 studio/run.py --restart        # after a change to the code
python3 studio/run.py --new-password   # writes STUDIO-PASSWORD.txt beside the repo and signs everyone out
python3 studio/test_studio.py          # the tests, without network
```

It needs Python 3.12, `ffmpeg`, `cloudflared`, and these files, which are never in this repo:

| File | Content |
|---|---|
| `~/.config/campusloop-studio/tunnel.json` | The credentials of the Cloudflare tunnel `campusloop-studio` |
| `~/.config/campusloop-studio/sign-in.json` | The password's hash and the key that signs the sessions |
| `~/.local/share/campusloop-studio/uploads/` | The uploads. `python3 studio/uploads.py V-7K3Q` says where a file is, `--add FILE NOTE` adds one from this computer |
| `~/.config/composio/consumer-key` | The Composio key, used by the poster too |

Logs: `studio.log` and `studio-tunnel.log` in `~/.local/state/campusloop-reels/`.

## Safety

- Without the password only the sign-in page and its files open. Five wrong passwords stop a visitor for 15 minutes.
- The server listens on a private socket file, not on a port, because this computer has other users.
- Each answer closes its connection. The tunnel shares connections between visitors, so an open one would let a stranger's leftover bytes become the start of the owner's request.
- Every change needs this site's own `Origin`, because the other `campusloop.space` sites count as the same site for cookies.

The fonts are Baloo 2 and Mukta by Ek Type, SIL Open Font License 1.1.
