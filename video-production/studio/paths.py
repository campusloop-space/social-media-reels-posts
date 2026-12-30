"""Where the studio keeps its things, and the poster's modules from plan/."""
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
sys.path.insert(0, str(PROJECT / 'plan'))

import changes  # noqa: E402  (needs the path above)

HOST = os.environ.get('STUDIO_HOST', 'studio.campusloop.space')
WEB = HERE / 'web'
REELS, SERIES, PLAYBOOK = PROJECT / 'reels', PROJECT / 'series', PROJECT / 'plan' / 'PLAYBOOK.md'
WEBSITE = PROJECT / 'plan' / 'originals.json'  # what campusloop.space/originals reads
CONFIG = Path(os.environ.get('STUDIO_CONFIG', Path.home() / '.config/campusloop-studio'))
CACHE = Path(os.environ.get('STUDIO_CACHE', Path.home() / '.cache/campusloop-studio'))
UPLOADS = Path(os.environ.get('STUDIO_UPLOADS', Path.home() / '.local/share/campusloop-studio/uploads'))
STATE = changes.STATE
LOG = STATE / 'post.log'
SYNCED = STATE / 'instagram.json'

write = changes.write
