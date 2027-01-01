# CampusLoop Reels

## Backup in Google Drive (strict)

The owner's rule of 1 January 2027: every raw clip, every finished Reel and this dashboard are always in the owner's Google Drive, in order, so nothing is lost when the computer breaks.

- After every finished Reel and every new raw clip, run `./studio backup --drive` in the hey.shaswat repository next to this project. It also runs every hour by itself. It copies only what is new and compares every copy with the original.
- A Reel is not done before its copy is in Drive. If the copy failed, say so.
- A new folder with footage, finished videos or music needs a line in the settings of that backup on the same day.
- Never delete, replace or rename a file in the backup, and never make its folder public.
- Keys, tokens, cookies and sign-ins never go into the backup or into Git.
