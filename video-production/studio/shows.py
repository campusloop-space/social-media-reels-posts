"""The CampusLoop Originals: their bibles and episodes from series/, and the script of any reel."""
import re

import making
import paths

# Who speaks, as the owner knows them. A new series works without an entry here: its people then have the names from its files.
KNOWN = {
    'daksha': {'mark': 'dk', 'people': {
        'n': 'Prince, telling it', 'prince': 'Prince', 'parrot': 'Daksha, as a parrot', 'daksha': 'Daksha', 'uncle': 'Uncle', 'scout': 'A scout'}},
    'seventy-five': {'mark': 'sf', 'people': {
        'n': 'The register', 'k': 'Kabir', 'm': 'Meher', 'p': 'Sir', 'g': 'Guard uncle', 'v': 'Vicky', 't': 'Tanvi', 'maa': 'Meher’s mother',
        'boy-cold': 'a boy with a cold', 'boy-deep': 'a deep voice', 'boy-eager': 'an eager boy', 'girl-sleepy': 'a sleepy girl', 'class': 'the whole class'}}}
NARRATOR, CROWD = 'n', 'x'  # in a script, `x` is somebody without a name: the voice says who
SHOT = re.compile(r'^\d+\. (\w+) \| (.+)$')  # a row of a story's shots.md
WANTS = re.compile(r'\s+(?=\*(?:Wants|Wound|Talks|Running jokes)\b)')


def playbook_version():
    return int(paths.PLAYBOOK.stat().st_mtime) if paths.PLAYBOOK.is_file() else None


def slug(title):
    """The folder's ending, as series/build.py makes it."""
    return re.sub(r'[^a-z0-9]+', '-', title.lower().replace("'", '')).strip('-')


def _folders():
    return sorted(f for f in paths.SERIES.iterdir() if (f / 'bible.md').is_file()) if paths.SERIES.is_dir() else []


# --- the bible

def _sections(text):
    parts = re.split(r'^## +(.+)$', text, flags=re.M)
    return dict(zip((p.strip() for p in parts[1::2]), (p.strip() for p in parts[2::2])))


def _labelled(text, word):
    found = re.search(rf'^\*\*{word}[.:]\*\* *(.+)$', text, re.M)
    return found[1].strip() if found else None


def _section(sections, *starts):
    return next((body for name, body in sections.items() if name.lower().startswith(starts)), '')


def _first(text):
    return re.split(r'\n\s*\n', text)[0].strip() or None


def _capital(text):
    return text and text[0].upper() + text[1:]


def _cast(text):
    """[{name, about, points}] from blocks that start with a name in bold."""
    people = []
    for block in re.split(r'\n\s*\n', text):
        found = re.match(r'\*\*([^*]+)\*\*(.*)', block, re.S)
        if not found:
            continue
        about, *points = re.split(r'\n- ', found[2])
        about, *more = WANTS.split(' ' + about.strip(' ,\n'))
        people.append({'name': found[1].strip(' .,'), 'about': _capital(' '.join(about.split())), 'points': [' '.join(p.split()) for p in (*more, *points)]})
    return people


def bible(folder):
    text = (folder / 'bible.md').read_text(encoding='utf-8')
    sections = _sections(text)
    name = re.search(r'^# +([^,\n]+)', text, re.M)
    later = [(re.match(r'Season (\d+): *[“"](.+?)[”"] *(.*)', head), body) for head, body in sections.items()]
    return {'title': name[1].strip() if name else folder.name.replace('-', ' ').title(),
            'promise': _capital(_first(_section(sections, 'the promise')) or _labelled(text, 'Promise')), 'theme': _capital(_labelled(text, 'Theme')), 'tone': _labelled(text, 'Tone'),
            'teller': _first(_section(sections, 'who tells')), 'cast': _cast(_section(sections, 'characters', 'people')),
            'ideas': [{'season': int(head[1]), 'title': head[2], 'note': head[3].strip('()') or None, 'text': body} for head, body in later if head]}


# --- the episodes

def _reel(folder, season, number, title):
    """The reel folder of an episode. Without a known mark, the title has to fit."""
    mark = KNOWN.get(folder.name, {}).get('mark')
    wanted = re.compile(rf'{mark or "[a-z]{2}"}-{season}{number:02d}-{".+" if mark else re.escape(slug(title))}')
    return next((f.name for f in sorted(paths.REELS.glob(f'*-{season}{number:02d}-*')) if wanted.fullmatch(f.name)), None)


def _episodes(folder):
    """(file, what it says, reel) for each episode, in order."""
    for file in sorted(folder.glob('e*.json')):
        said = making.read(file)
        number = said.get('episode') or int(re.sub(r'\D', '', file.stem) or 0)
        season = said.get('season', 1)
        yield file, {**said, 'season': season, 'episode': number, 'title': said.get('title', f'Episode {number}')}, _reel(folder, season, number, said.get('title', ''))


def _state(reel, made):
    """The state of an episode: the plan's if it is in the plan, else what the files say."""
    if reel:
        return {'status': reel['status'], 'at': reel['postedAt'] or reel['at'], 'link': reel['link'], 'views': (reel['numbers'] or {}).get('views'), 'version': reel['version'], 'planned': True, 'making': reel['making']}
    return {'status': 'finished' if made['draft'] else 'making', 'at': None, 'link': None, 'views': None, 'version': None, 'planned': False, 'making': True}


def _on_website():
    """{(series, episode): its page and whether the video is there} for campusloop.space/originals."""
    return {(show['slug'], e['episode']): {'link': f"https://campusloop.space/originals/{show['slug']}/{e['episode']}", 'at': e['at'], 'ready': bool(e.get('video'))}
            for show in making.read(paths.WEBSITE).get('shows', []) for e in show['episodes']}


def _episode(file, said, name, reels):
    reel = reels.get(name)
    made = making.made(name, finished=bool(reel) and not reel['making'])
    if not name and said.get('lines'):  # written, but its reel folder is not made yet
        made = {**made, 'steps': {**made['steps'], 'script': 'done'}, 'step': 'script', 'lines': len(said['lines'])}
    return {'reel': name, 'season': said['season'], 'episode': said['episode'], 'title': said['title'], 'cover': said.get('cover'), 'edited': file.stat().st_mtime_ns // 10 ** 6,
            'logline': said.get('logline') or 'This script cannot be read right now.', 'made': made, **_state(reel, made)}


def everything(reels):
    """Every series with its episodes. `reels` are the reels of the plan by name."""
    shown, website = [], _on_website()
    for folder in _folders():
        episodes = [{**e, 'website': website.get((folder.name, e['episode']))} for e in (_episode(*x, reels) for x in _episodes(folder))]
        poster = next((e for e in episodes if e['version'] or e['made']['cover']), None)
        shown.append({'id': folder.name, **bible(folder), 'episodes': episodes, 'poster': poster and poster['reel']})
    return shown


# --- scripts

def _speaker(line, people):
    who, voice = line.get('who', NARRATOR), line.get('voice')
    named = lambda key: people.get(key) or ('Narrator' if key == NARRATOR else str(key).replace('-', ' ').capitalize())
    if who == CROWD:
        return _capital(named(voice or 'somebody'))
    return f'{named(who)}, as {named(voice)}' if voice and voice != who else named(who)


def _lines(script, people):
    return [{'id': line.get('id'), 'who': _speaker(line, people), 'narrator': line.get('who', NARRATOR) == NARRATOR, 'text': line.get('text', ''), 'feel': line.get('feel'),
             'english': line.get('en') if line.get('en') != line.get('text') else None} for line in script.get('lines', [])]


def _shots(script):
    return [{'line': s.get('line'), 'see': s.get('see', ''), 'sound': s.get('sound'), 'where': [s[k] for k in ('place', 'time', 'size', 'camera') if s.get(k)]} for s in script.get('shots', [])]


def _story_shots(home):
    """The shots of a told story: `1. n1 | what is seen | the joke in it | camera`."""
    file = home / 'shots.md'
    rows = map(SHOT.match, file.read_text(encoding='utf-8').splitlines()) if file.is_file() else ()
    parts = [(row[1], [p.strip() for p in row[2].split(' | ')]) for row in rows if row]
    return [{'line': line, 'see': see, 'joke': more[0] if more else None, 'sound': None, 'where': more[1:]} for line, (see, *more) in parts]


def script(name):
    """Who says what in a reel, with its shots, or None."""
    home = making.folder(name)
    if not home:
        return None
    for folder in _folders():
        for _, said, reel in _episodes(folder):
            if reel == name and said.get('lines'):
                return {'lines': _lines(said, KNOWN.get(folder.name, {}).get('people', {})), 'shots': _shots(said), 'planted': said.get('planted', []), 'hangsOn': said.get('hangs_on')}
    told = making.read(home / 'script.json')
    return {'lines': _lines(told, {}), 'shots': _story_shots(home), 'planted': [], 'hangsOn': None} if told.get('lines') else None
