"""Tests for the studio: what it may change, who may enter, and how files are sent. Nothing here talks to the network.

usage: python studio/test_studio.py
"""
import contextlib
import http.client
import io
import json
import os
import socket
import tempfile
import threading
import time
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest import mock

ROOM = Path(tempfile.mkdtemp(prefix='studio-test-'))
os.environ.update(REELS_STATE=str(ROOM / 'state'), STUDIO_CONFIG=str(ROOM / 'config'), STUDIO_CACHE=str(ROOM / 'cache'), COMPOSIO_KEY_FILE=str(ROOM / 'key'), STUDIO_UPLOADS=str(ROOM / 'uploads'))

import paths  # noqa: E402
import auth  # noqa: E402
import board  # noqa: E402
import changes  # noqa: E402
import desk  # noqa: E402
import instagram  # noqa: E402
import making  # noqa: E402
import post  # noqa: E402
import previews  # noqa: E402
import server  # noqa: E402
import shows  # noqa: E402
import uploads  # noqa: E402

NOW = datetime.fromisoformat('2027-01-02T15:00:00+05:30')
PASSWORD = 'a long test password'
OUT = 'https://www.instagram.com/reel/out/'


def reel(name, at, **more):
    return {'n': 1, 'reel': name, 'title': name, 'mood': 'lofi', 'at': f'{at}:00+05:30', 'caption': f'{name} line\ntext\n#tag', 'video': 'v', 'cover': 'c', **more}


POSTS = [reel('out', '2027-01-01T13:05', posted=OUT), reel('late', '2027-01-02T13:05'), reel('evening', '2027-01-02T18:05'),
         reel('rm-101-one', '2027-01-02T21:05'), reel('song', '2027-01-03T13:05', caption='song line\nMusic: "At Rest", CC BY 4.0\n#tag'),
         reel('rm-102-two', '2027-01-03T21:05'), reel('rm-103-three', '2027-01-04T21:05')]


class Case(unittest.TestCase):
    def setUp(self):
        self.work = ROOM / 'work' / self.id()  # stands in for the repo's reels/, series/ and playbook
        (self.work / 'reels').mkdir(parents=True)
        (self.work / 'series').mkdir()
        for folder in ('state', 'config', 'cache'):
            (ROOM / folder).mkdir(exist_ok=True)
            for file in (ROOM / folder).iterdir():
                file.unlink()
        (ROOM / 'schedule.json').write_text(json.dumps({'account': 'campusloop.space', 'posts': POSTS}))
        (ROOM / 'reels-tried.json').unlink(missing_ok=True)
        for patch in (mock.patch.object(post, 'HERE', ROOM), mock.patch.object(paths, 'UPLOADS', ROOM / 'uploads' / self.id()), mock.patch.object(instagram, 'real_now', lambda: NOW),
                      mock.patch.multiple(paths, REELS=self.work / 'reels', SERIES=self.work / 'series', PLAYBOOK=self.work / 'PLAYBOOK.md', WEBSITE=self.work / 'plan/originals.json'),
                      mock.patch.object(board.Cron, 'read', classmethod(lambda cls: [(12, 50), (17, 50), (20, 50)]))):
            patch.start()
            self.addCleanup(patch.stop)

    def refused(self, words, act, *given):
        before = changes.load()
        with self.assertRaises(desk.Refused) as caught:
            act(*given)
        self.assertIn(words, str(caught.exception))
        self.assertEqual(changes.load(), before)

    def plan(self, *posts):
        (ROOM / 'schedule.json').write_text(json.dumps({'account': 'campusloop.space', 'posts': posts}))

    def put(self, name, content='x', *, age=60):
        """A file in the pretended repo, last changed `age` seconds ago."""
        file = self.work / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(content if isinstance(content, str) else json.dumps(content))
        os.utime(file, (time.time() - age,) * 2)
        return file

    def show(self):
        return board.show(mock.Mock(running=False, problem=None), None)

    def at(self, name):
        return board.Plan().find(name)['at'][:16]


class Changes(Case):
    def test_a_free_slot_is_taken(self):
        self.assertIsNone(desk.move('evening', '2027-01-04T13:05:00+05:30'))
        self.assertEqual(self.at('evening'), '2027-01-04T13:05')

    def test_two_reels_change_places(self):
        self.assertEqual(desk.move('evening', '2027-01-03T13:05:00+05:30'), 'song')
        self.assertEqual((self.at('evening'), self.at('song')), ('2027-01-03T13:05', '2027-01-02T18:05'))

    def test_moving_back_leaves_no_change_behind(self):
        desk.move('evening', '2027-01-04T13:05:00+05:30')
        desk.move('evening', '2027-01-02T18:05:00+05:30')
        self.assertEqual(changes.load()['reels'], {})

    def test_bad_slots_are_refused(self):
        for at, words in (('2027-01-04T14:00:00+05:30', 'go out at'), ('2027-01-04T13:05:00+00:00', 'go out at'), ('2027-01-04T13:05:00', 'go out at'),
                          ('nonsense', 'go out at'), (None, 'go out at'), ('2027-01-04T13:05:00.5+05:30', 'go out at'), ('2027-02-30T13:05:00+05:30', 'no such day'), ('2027-01-02T13:05:00+05:30', 'slot is over')):
            with self.subTest(at):
                self.refused(words, desk.move, 'evening', at)

    def test_episodes_stay_in_order(self):
        self.refused('wrong order', desk.move, 'rm-103-three', '2027-01-02T21:05:00+05:30')
        self.refused('wrong order', desk.move, 'rm-102-two', '2027-01-05T21:05:00+05:30')

    def test_a_missed_reel_cannot_push_another_into_the_past(self):
        self.refused('missed its own', desk.move, 'late', '2027-01-02T18:05:00+05:30')
        desk.move('late', '2027-01-04T18:05:00+05:30')
        self.assertEqual(self.at('late'), '2027-01-04T18:05')

    def test_a_posted_reel_cannot_be_changed(self):
        for act in (lambda: desk.move('out', '2027-01-04T13:05:00+05:30'), lambda: desk.set_hold('out', True), lambda: desk.set_caption('out', 'new')):
            self.refused('already on Instagram', act)
        self.refused('no such reel', desk.set_hold, '../x', True)

    def test_captions(self):
        desk.set_caption('evening', 'A better line\r\n#tag')
        self.assertEqual(board.Plan().find('evening')['caption'], 'A better line\n#tag')
        desk.set_caption('evening', None)
        self.assertEqual(changes.load()['reels'], {})

    def test_bad_captions_are_refused(self):
        for text, words in (('', 'first line'), ('late line\nx', 'first line'), ('x' * 2201, '2200'), ('new\n' + '#a ' * 6, '5 hashtags'), ('Exam week #hostel', 'Leave # and %'), ('100% done', 'Leave # and %')):
            with self.subTest(text[:20]):
                self.refused(words, desk.set_caption, 'evening', text)
        self.refused('music licence', desk.set_caption, 'song', 'Another line\n#tag')

    def test_a_caption_that_was_sent_once_stays(self):
        """The poster knows a reel by its first line. With another line it could post the reel twice."""
        (ROOM / 'reels-tried.json').write_text(json.dumps({'evening': (NOW - timedelta(days=1)).isoformat()}))
        with mock.patch.object(post, 'TRIED', ROOM / 'reels-tried.json'):
            self.refused('already sent', desk.set_caption, 'evening', 'A better line')

    def test_nothing_changes_while_the_poster_works(self):
        with post.alone(wait=0):
            self.refused('working right now', desk.set_paused, True)


class NextReel(Case):
    def test_the_due_reel_then_the_missed_one(self):
        self.assertEqual(board.Plan().next()['reel'], 'evening')

    def test_a_hold_lets_the_missed_reel_go(self):
        desk.set_hold('evening', True)
        self.assertEqual((board.Plan().next()['reel'], board.Plan().next()['late']), ('late', True))

    def test_nothing_while_posting_is_off(self):
        desk.set_paused(True)
        self.assertIsNone(board.Plan().next())

    def test_status(self):
        (paths.LOG).write_text('2027-01-02 18:06:00 posted 3 evening https://www.instagram.com/reel/x/ \n')
        desk.set_hold('song', True)
        plan = board.Plan()
        self.assertEqual({p['reel']: plan.status(p) for p in plan.posts},
                         {'out': 'posted', 'late': 'missed', 'evening': 'posted', 'rm-101-one': 'planned', 'song': 'held', 'rm-102-two': 'planned', 'rm-103-three': 'planned'})


class ThePosterObeys(Case):
    """The studio's changes reach plan/post.py."""

    def run_poster(self, now, *, reel=None):
        account = mock.Mock(now=datetime.fromisoformat(now))
        account.media.return_value = [{'caption': 'out line', 'timestamp': '2027-01-01T07:40:00+0000'}]
        (ROOM / 'key').write_text('k')
        sent = []
        with mock.patch.object(post, 'Composio', return_value=account), mock.patch.object(post, 'TRIED', ROOM / 'reels-tried.json'), \
                mock.patch.object(post, 'publish', lambda _, p: sent.append(p) or {'permalink': 'x'}), mock.patch('builtins.print'):
            post.post_due(mock.Mock(reel=reel, dry_run=False))
        return sent[0]

    def test_a_move_and_a_caption(self):
        desk.move('evening', '2027-01-03T13:05:00+05:30')
        desk.set_caption('song', 'New words\nMusic: "At Rest", CC BY 4.0\n#tag')
        sent = self.run_poster('2027-01-02T18:06:00+05:30')
        self.assertEqual((sent['reel'], post.first_line(sent['caption'])), ('song', 'New words'))

    def test_a_held_episode_keeps_the_later_ones_back(self):
        desk.set_hold('rm-101-one', True)
        self.assertEqual(self.run_poster('2027-01-03T21:06:00+05:30')['reel'], 'late')

    def test_posting_switched_off_stops_the_schedule_but_not_a_chosen_reel(self):
        desk.set_paused(True)
        with self.assertRaises(post.Stop):
            self.run_poster('2027-01-02T18:06:00+05:30')
        self.assertEqual(self.run_poster('2027-01-02T18:06:00+05:30', reel='song')['reel'], 'song')

    def test_a_reel_never_goes_out_twice_even_if_instagram_changes_its_caption(self):
        self.assertEqual(self.run_poster('2027-01-02T18:06:00+05:30')['reel'], 'evening')
        self.assertEqual(self.run_poster('2027-01-02T18:36:00+05:30')['reel'], 'late')
        with self.assertRaises(post.Stop):
            self.run_poster('2027-01-02T18:36:00+05:30', reel='evening')
        self.assertEqual(board.Plan().status(board.Plan().find('evening')), 'posted')

    def test_a_damaged_file_stops_the_poster(self):
        changes.path().write_text('{"paused": tr')
        with self.assertRaises(ValueError):
            self.run_poster('2027-01-02T18:06:00+05:30')


class PostNow(Case):
    def setUp(self):
        super().setUp()
        self.poster = desk.Poster(after=lambda: None)
        started = mock.patch.object(self.poster, '_run')
        self.started = started.start()
        self.addCleanup(started.stop)

    def test_a_reel_without_a_video_is_not_sent(self):
        self.plan(reel('evening', '2027-01-02T18:05', making=True))
        with self.assertRaises(desk.Refused) as caught:
            self.poster.post('evening')
        self.assertIn('in the making', str(caught.exception))
        self.started.assert_not_called()

    def test_starts_the_poster_for_one_reel(self):
        self.poster.post('song')
        self.started.assert_called_once_with('post', 'song', ['--reel', 'song'])

    def test_refuses_what_would_break_the_plan(self):
        desk.set_hold('evening', True)
        for name, words in (('out', 'already on Instagram'), ('rm-102-two', 'comes first'), ('evening', 'on hold'), ('--dry-run', 'no such reel')):
            with self.subTest(name), self.assertRaises(desk.Refused) as caught:
                self.poster.post(name)
            self.assertIn(words, str(caught.exception))
        self.started.assert_not_called()


SCRIPT = {'slug': 'one', 'duration': 58.5, 'lines': [{'id': 'n1', 'who': 'n', 'text': 'It *knew* me.'}, {'id': 'a1', 'who': 'prince', 'text': 'Who?'}]}


class HowFar(Case):
    """The state of a reel comes from its files."""

    def steps(self, name='dk-101-one', **more):
        return making.made(name, **more)['steps']

    def test_each_file_moves_the_reel_on(self):
        self.assertEqual(self.steps(), {'script': '', 'voices': '', 'picture': '', 'video': ''})
        self.put('reels/dk-101-one/script.json', SCRIPT)
        self.assertEqual(self.steps(), {'script': 'done', 'voices': '', 'picture': '', 'video': ''})
        self.put('reels/dk-101-one/build/voice/n1.wav')
        self.assertEqual((self.steps()['voices'], making.made('dk-101-one')['spoken']), ('part', 1))
        self.put('reels/dk-101-one/build/voice/a1.wav')
        self.put('reels/dk-101-one/scene.js')
        self.assertEqual(self.steps(), {'script': 'done', 'voices': 'done', 'picture': 'part', 'video': ''})
        self.put('reels/dk-101-one/build/sheet.jpg')
        self.put('reels/dk-101-one/one.mp4')
        self.assertEqual(set(self.steps().values()), {'done'})
        self.assertEqual(making.made('dk-101-one')['step'], 'video')

    def test_a_video_that_is_still_written_does_not_count(self):
        self.put('reels/dk-101-one/script.json', SCRIPT)
        self.put('reels/dk-101-one/one.mp4', age=2)
        self.assertEqual(self.steps()['video'], '')

    def test_a_video_in_the_release_is_enough(self):
        self.assertEqual(set(self.steps(finished=True).values()), {'done'})

    def test_the_final_sheet_comes_before_the_first_one(self):
        self.put('reels/dk-101-one/build/sheet.jpg')
        self.assertEqual(making.file_of('dk-101-one', 'sheet').name, 'sheet.jpg')
        self.put('reels/dk-101-one/build/final-sheet.jpg')
        self.assertEqual(making.file_of('dk-101-one', 'sheet').name, 'final-sheet.jpg')

    def test_half_a_script_is_no_fault(self):
        self.put('reels/dk-101-one/script.json', '{"lines": [{"id')
        self.assertEqual(self.steps()['script'], '')

    def test_no_name_leaves_the_reels(self):
        self.put('secret/cover.jpg')
        (self.work / 'reels' / 'link').symlink_to(self.work / 'secret')
        self.put('reels/dk-101-one/script.json', {**SCRIPT, 'slug': '../../secret/film'})
        self.put('secret/film.mp4')
        for name in ('../secret', '..', '.', '', '/etc', 'link', 'a/b', 'A', None):
            self.assertIsNone(making.file_of(name, 'still'), name)
        self.assertIsNone(making.file_of('dk-101-one', 'draft'))


class InTheMaking(Case):
    def setUp(self):
        super().setUp()
        self.plan(reel('au-one', '2027-01-02T18:05'), reel('st-two', '2027-01-02T21:05', making=True), reel('au-three', '2027-01-03T09:35'),
                  reel('dk-101-one', '2027-01-04T21:05', making=True), reel('st-old', '2027-01-02T13:05', making=True))
        self.put('reels/st-two/script.json', SCRIPT)

    def test_the_board_says_so_instead_of_missed(self):
        shown = {r['reel']: r for r in self.show()['reels']}
        self.assertEqual({n: r['status'] for n, r in shown.items()}, {'st-old': 'making', 'au-one': 'planned', 'st-two': 'making', 'au-three': 'planned', 'dk-101-one': 'making'})
        self.assertEqual((shown['st-two']['made']['step'], shown['au-one']['made']), ('script', None))

    def test_the_poster_passes_it_by(self):
        self.assertEqual(self.show()['next']['reel'], 'au-one')

    def test_a_reel_that_was_not_finished_in_time_needs_a_look(self):
        self.assertEqual([p['reel'] for p in self.show()['problems'] if p.get('reel')], ['st-old'])

    def test_a_reel_that_is_out_is_not_in_the_making(self):
        self.plan(reel('st-two', '2027-01-02T13:05', making=True, posted=OUT))
        self.assertEqual([(r['status'], r['making'], r['made']) for r in self.show()['reels']], [('posted', False, None)])

    def test_a_held_reel_can_be_in_the_making_too(self):
        desk.set_hold('st-two', True)
        found = next(r for r in self.show()['reels'] if r['reel'] == 'st-two')
        self.assertEqual((found['status'], found['making']), ('held', True))

    def test_the_production_line(self):
        line = self.show()['production']
        self.assertEqual((line['ready'], line['making'], line['needed']), (2, 3, 'st-old'))
        self.assertEqual(line['steps'], {'script': 1, 'idea': 2})
        self.assertEqual([at[:16] for at in line['free']], ['2027-01-03T13:05', '2027-01-03T18:05', '2027-01-03T21:05', '2027-01-04T09:35'])
        self.assertEqual(line['freeCount'], 6)

    def test_an_empty_plan_has_no_line(self):
        self.plan()
        self.assertEqual(self.show()['production'], {'ready': 0, 'making': 0, 'steps': {}, 'needed': None, 'free': ['2027-01-02T18:05:00+05:30', '2027-01-02T21:05:00+05:30'], 'freeCount': 2})

    def test_kinds_and_events(self):
        for name, kind in (('dk-101-one', 'series'), ('sf-112-present', 'series'), ('au-03-dal', 'aura'), ('2026-12-29-end-sem-aura', 'aura'), ('st-04-kite', 'story'), ('cl-02-proxy', 'story')):
            self.assertEqual(board.kind(name), kind, name)
        for caption, event in (('Kite\n#makarsankranti #storytime', 'Makar Sankranti'), ('x #NewYear2027 #a', 'New Year'), ('Not an event #awkward #newyear2027', None), ('no tags', None)):
            self.assertEqual(board.event(caption), event, caption)

    def test_only_finished_reels_get_a_preview(self):
        import run
        self.assertEqual({p['reel'] for p in run.next_ones_first()}, {'au-one', 'au-three'})

    def test_between_two_rounds_only_new_reels_are_looked_at(self):
        (paths.CACHE / 'au-one.json').write_text('{"version": 1}')
        items = [{'reel': 'au-one'}, {'reel': 'au-three'}]
        self.assertEqual(previews.due(items, True), items)
        self.assertEqual(previews.due(items, False), items[1:])


DAKSHA = """# Daksha, season 1: the bible

## The promise

a boy finds a parrot.

**Theme.** Who says "present" for you?

## Who tells the story

Prince tells it.

More.

## Characters

**Prince**, 19, first year. *Wants* to be noticed. *Wound:* nobody asks.

**Uncle**, night guard.

## Season 2: "Absent" (outline, from the second book)

**Start.** Zyn asks.
"""
SEVENTY = """# Seventy-Five

**Promise:** two students, one number.

## People

**Meher, 20.** Topper.
- Wants: 75.
- Secret: the cafe.

## Season 2: "Sixty Days"

1. Two knocks.
"""


def episode(show, number, title, lines, **more):
    return {'series': show, 'season': 1, 'episode': number, 'title': title, 'cover': 'IT *KNEW*', 'logline': f'{title} happens.', 'lines': lines, 'planted': ['the lace'], 'hangs_on': 'Who heard it?',
            'shots': [{'line': 'n1', 'place': 'clearing', 'size': 'close', 'see': 'A parrot.', 'sound': 'insects'}], **more}


class Series(Case):
    def setUp(self):
        super().setUp()
        self.put('series/build.py')
        self.put('series/daksha/bible.md', DAKSHA)
        self.put('series/daksha/e01.json', episode('daksha', 1, 'One', SCRIPT['lines']))
        self.put('series/daksha/e02.json', episode('daksha', 2, 'Two', SCRIPT['lines']))
        self.put('series/seventy-five/bible.md', SEVENTY)
        self.put('series/seventy-five/e01.json', episode('seventy-five', 1, 'Roll', [
            {'id': 'n1', 'who': 'n', 'text': 'Five people.', 'en': 'Five people.'}, {'id': 'k1', 'who': 'k', 'voice': 'boy-cold', 'text': 'Haan, *sir.*', 'en': 'Yes, *sir.*'}, {'id': 'x1', 'who': 'x', 'voice': 'cook', 'text': 'Present.'}]))
        for name in ('dk-101-one', 'dk-102-two', 'sf-101-roll'):
            self.put(f'reels/{name}/script.json', SCRIPT)
        self.plan(reel('dk-101-one', '2027-01-01T21:05', posted=OUT), reel('dk-102-two', '2027-01-02T21:05', making=True))

    def shown(self):
        return {s['id']: s for s in self.show()['series']}

    def test_what_the_bible_says(self):
        daksha, seventy = self.shown()['daksha'], self.shown()['seventy-five']
        self.assertEqual((daksha['title'], daksha['promise'], daksha['theme'], daksha['teller']), ('Daksha', 'A boy finds a parrot.', 'Who says "present" for you?', 'Prince tells it.'))
        self.assertEqual(daksha['cast'], [{'name': 'Prince', 'about': '19, first year.', 'points': ['*Wants* to be noticed.', '*Wound:* nobody asks.']}, {'name': 'Uncle', 'about': 'Night guard.', 'points': []}])
        self.assertEqual(daksha['ideas'], [{'season': 2, 'title': 'Absent', 'note': 'outline, from the second book', 'text': '**Start.** Zyn asks.'}])
        self.assertEqual((seventy['title'], seventy['promise']), ('Seventy-Five', 'Two students, one number.'))
        self.assertEqual(seventy['cast'], [{'name': 'Meher, 20', 'about': 'Topper.', 'points': ['Wants: 75.', 'Secret: the cafe.']}])
        self.assertEqual(seventy['ideas'][0]['title'], 'Sixty Days')

    def test_the_states_come_from_the_plan_and_the_files(self):
        one, two = self.shown()['daksha']['episodes']
        self.assertEqual((one['reel'], one['status'], one['link'], one['made']['steps']['video']), ('dk-101-one', 'posted', OUT, 'done'))
        self.assertEqual((two['status'], two['at'][:16], two['planned'], two['made']['step']), ('making', '2027-01-02T21:05', True, 'script'))
        roll = self.shown()['seventy-five']['episodes'][0]
        self.assertEqual((roll['reel'], roll['status'], roll['at'], roll['planned']), ('sf-101-roll', 'making', None, False))
        self.put('reels/sf-101-roll/one.mp4')
        self.assertEqual(self.shown()['seventy-five']['episodes'][0]['status'], 'finished')

    def test_an_episode_before_its_reel_folder(self):
        self.put('series/daksha/e03.json', episode('daksha', 3, 'Three', SCRIPT['lines']))
        three = self.shown()['daksha']['episodes'][2]
        self.assertEqual((three['reel'], three['status'], three['made']['steps']['script'], three['made']['lines']), (None, 'making', 'done', 2))

    def test_the_poster_is_the_first_cover(self):
        self.assertIsNone(self.shown()['daksha']['poster'])
        self.put('reels/dk-102-two/cover.jpg')
        self.assertEqual(self.shown()['daksha']['poster'], 'dk-102-two')

    def test_says_whether_the_website_has_the_video(self):
        self.assertIsNone(self.shown()['daksha']['episodes'][0]['website'])
        rows = [{'episode': 1, 'at': '2027-01-01T21:05:00+05:30', 'video': 'https://x.test/a.mp4'}, {'episode': 2, 'at': '2027-01-02T21:05:00+05:30', 'video': None}]
        self.put('plan/originals.json', {'shows': [{'slug': 'daksha', 'episodes': rows}]})
        one, two = (e['website'] for e in self.shown()['daksha']['episodes'][:2])
        self.assertEqual(one, {'link': 'https://campusloop.space/originals/daksha/1', 'at': '2027-01-01T21:05:00+05:30', 'ready': True})
        self.assertFalse(two['ready'])

    def test_a_damaged_episode_does_not_close_the_studio(self):
        self.put('series/daksha/e02.json', '{"title": "Tw')
        two = self.shown()['daksha']['episodes'][1]
        self.assertEqual((two['title'], two['reel']), ('Episode 2', 'dk-102-two'))
        self.assertIn('cannot be read', two['logline'])

    def test_a_new_series_works_without_an_entry(self):
        self.put('series/night-bus/bible.md', '# Night Bus\n')
        self.put('series/night-bus/e01.json', episode('night-bus', 1, "It's Late", [{'id': 'd1', 'who': 'driver', 'text': 'Get in.'}]))
        self.put('reels/nb-101-its-late/script.json', SCRIPT)
        bus = self.shown()['night-bus']
        self.assertEqual((bus['title'], bus['cast'], bus['ideas'], bus['episodes'][0]['reel']), ('Night Bus', [], [], 'nb-101-its-late'))
        self.assertEqual(shows.script('nb-101-its-late')['lines'][0]['who'], 'Driver')

    def test_who_says_what(self):
        found = shows.script('sf-101-roll')
        self.assertEqual([(line['who'], line['english']) for line in found['lines']], [('The register', None), ('Kabir, as a boy with a cold', 'Yes, *sir.*'), ('Cook', None)])
        self.assertEqual((found['hangsOn'], found['planted']), ('Who heard it?', ['the lace']))
        self.assertEqual(found['shots'], [{'line': 'n1', 'see': 'A parrot.', 'sound': 'insects', 'where': ['clearing', 'close']}])

    def test_the_script_of_a_told_story(self):
        self.put('reels/st-05-gate/script.json', {'lines': [{'id': 'n1', 'who': 'n', 'text': 'A guard.'}, {'id': 't1', 'who': 'tara', 'text': 'Hi.'}]})
        self.put('reels/st-05-gate/shots.md', '# x\n\nLine | Seen\n\n1. n1 | A gate | It bows | Low, slow\n')
        found = shows.script('st-05-gate')
        self.assertEqual([line['who'] for line in found['lines']], ['Narrator', 'Tara'])
        self.assertEqual(found['shots'], [{'line': 'n1', 'see': 'A gate', 'joke': 'It bows', 'sound': None, 'where': ['Low, slow']}])
        self.assertIsNone(shows.script('st-06-nothing'))

    def test_the_real_series_can_be_read(self):
        """The bibles are written by hand, so this looks at the ones in the repo."""
        with mock.patch.multiple(paths, SERIES=paths.PROJECT / 'series', REELS=paths.PROJECT / 'reels'):
            for show in shows.everything({}):
                self.assertTrue(show['promise'] and show['cast'] and show['ideas'] and show['episodes'], show['id'])


class Reading(unittest.TestCase):
    """Composio counts every read, so only numbers that still move are read again."""

    def test_new_reels_every_time_older_ones_daily_very_old_ones_once(self):
        now = datetime.fromisoformat('2027-01-30T12:00:00+00:00')
        ago = lambda **t: now - timedelta(**t)
        media = [{'id': name, 'media_product_type': kind, 'timestamp': at.strftime('%Y-%m-%dT%H:%M:%S+0000')} for name, kind, at in (
            ('new', 'REELS', ago(days=1)), ('fresh', 'REELS', ago(days=9)), ('stale', 'REELS', ago(days=9)), ('old', 'REELS', ago(days=60)),
            ('unread', 'REELS', ago(days=60)), ('photo', 'FEED', ago(days=1)))]
        read = {'new': ago(hours=1), 'fresh': ago(hours=5), 'stale': ago(hours=23), 'old': ago(days=20)}
        self.assertEqual(instagram.due(media, {k: {'read': v.isoformat()} for k, v in read.items()}, now), ['new', 'stale', 'unread'])


class Uploads(Case):
    def test_a_file_comes_in_parts_and_gets_an_id(self):
        made = uploads.start('../My song.MP3', 10)
        self.assertRegex(made['id'], uploads.ID)
        self.assertEqual((made['id'][0], made['name']), ('M', 'My song.MP3'))
        self.assertEqual(uploads.part(made['id'], 0, io.BytesIO(b'01234'), 5), 5)
        self.assertFalse(uploads.read(made['id'])['done'])
        self.assertEqual(uploads.part(made['id'], 5, io.BytesIO(b'56789'), 5), 10)
        self.assertTrue(uploads.read(made['id'])['done'])
        self.assertEqual(uploads.file_of(made).read_bytes(), b'0123456789')

    def test_a_part_can_be_sent_again_but_none_may_be_left_out(self):
        name = uploads.start('a.zip', 6)['id']
        with self.assertRaises(ConnectionResetError):
            uploads.part(name, 0, io.BytesIO(b'ab'), 4)
        uploads.part(name, 0, io.BytesIO(b'abcd'), 4)
        uploads.part(name, 0, io.BytesIO(b'ABCD'), 4)
        for offset, length, words in ((5, 1, 'missing'), (4, 3, 'larger')):
            with self.assertRaises(uploads.Refused) as caught:
                uploads.part(name, offset, io.BytesIO(b'xxx'), length)
            self.assertIn(words, str(caught.exception))
        uploads.part(name, 4, io.BytesIO(b'ef'), 2)
        self.assertEqual(uploads.file_of(uploads.read(name)).read_bytes(), b'ABCDef')

    def test_what_cannot_be_uploaded(self):
        for name, size, words in (('', 5, 'no name'), ('a/', 5, 'no name'), ('a', 0, 'empty'), ('a', '5', 'empty'), ('a', None, 'empty'), ('a', uploads.LARGEST + 1, '3 GB')):
            with self.subTest(f'{name} {size}'), self.assertRaises(uploads.Refused) as caught:
                uploads.start(name, size)
            self.assertIn(words, str(caught.exception))
        with mock.patch.object(uploads, 'ALL_TOGETHER', 4), self.assertRaises(uploads.Refused):
            uploads.start('a', 5)

    def test_an_upload_that_stopped_is_thrown_away_later(self):
        with mock.patch.object(uploads.time, 'time', lambda: 1000.0):
            old = uploads.start('a', 5)['id']
        new = uploads.start('b', 5)['id']
        self.assertEqual([i['id'] for i in uploads.everything()], [new])
        self.assertNotEqual(old, new)

    def test_a_strange_id_reaches_no_folder(self):
        for name in ('../state', 'V-0000', '', 'M-AAAA/..', None):
            with self.subTest(name), self.assertRaises(uploads.Refused):
                uploads.remove(name)

    def test_a_chat_finds_a_file_by_its_id(self):
        song = ROOM / 'viral.mp3'
        song.write_bytes(b'not really a song')
        with contextlib.redirect_stdout(io.StringIO()) as out:
            uploads.main(['--add', str(song), 'for', 'the', 'mess', 'reel'])
            name = uploads.everything()[0]['id']
            uploads.main([name.lower()])
        found = out.getvalue().splitlines()[-2:]
        self.assertEqual((Path(found[0].strip()).read_bytes(), found[1].strip()), (b'not really a song', 'note: for the mess reel'))


class Unix(http.client.HTTPConnection):
    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.connect(str(ROOM / 's.sock'))


class Web(Case):
    def setUp(self):
        super().setUp()
        auth._wrong.clear()
        cheap = mock.patch.dict(auth.COST, n=2 ** 10)
        cheap.start()
        self.addCleanup(cheap.stop)
        auth.set_password(PASSWORD)
        (ROOM / 's.sock').unlink(missing_ok=True)
        self.web = server.Studio(ROOM / 's.sock', mock.Mock(running=False, problem=None))
        threading.Thread(target=self.web.serve_forever, kwargs={'poll_interval': 0.01}, daemon=True).start()
        self.addCleanup(self.web.server_close)
        self.addCleanup(self.web.shutdown)

    def ask(self, method, path, data=None, cookie=None, **headers):
        line = Unix('studio')
        sent = {'Host': paths.HOST, **({'Origin': f'https://{paths.HOST}', 'Content-Type': 'application/json'} if method == 'POST' else {}), **headers}
        line.request(method, path, json.dumps(data) if data is not None else None, {k: v for k, v in {**sent, 'Cookie': cookie}.items() if v})
        reply = line.getresponse()
        reply.body = reply.read()
        line.close()
        return reply

    def sign_in(self, password=PASSWORD):
        return self.ask('POST', '/api/sign-in', {'password': password})

    def cookie(self):
        return self.sign_in().headers['Set-Cookie'].split(';')[0]

    def test_a_stranger_sees_only_the_sign_in_page(self):
        self.assertIn(b'id="sign-in"', self.ask('GET', '/').body)
        (paths.CACHE / 'song.mp4').write_bytes(b'0123456789')
        self.put('reels/song/cover.jpg')
        for path in ('/api/board', '/api/playbook', '/api/script/song', '/media/reel/song.mp4', '/media/still/song.jpg', '/media/music/at-rest.mp3'):
            self.assertEqual(self.ask('GET', path).status, 401, path)
        for path in ('pause', 'hold', 'move', 'caption', 'post', 'test', 'sync', 'password', 'sign-out'):
            self.assertEqual(self.ask('POST', f'/api/{path}', {}).status, 401, path)
        self.assertEqual(self.ask('GET', '/api/board', cookie='__Host-studio=9999999999.x.y').status, 401)

    def test_the_password_opens_it_and_the_cookie_is_safe(self):
        reply = self.sign_in()
        for word in ('__Host-studio=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'):
            self.assertIn(word, reply.headers['Set-Cookie'])
        seen = self.ask('GET', '/api/board', cookie=self.cookie())
        self.assertEqual((seen.status, len(json.loads(seen.body)['reels'])), (200, len(POSTS)))
        self.assertTrue(seen.headers['Cache-Control'].startswith('private'))

    def test_guessing_is_stopped_for_one_visitor_only(self):
        ask = lambda password, address: self.ask('POST', '/api/sign-in', {'password': password}, **{'CF-Connecting-IP': address})
        for i in range(auth.TRIES):
            self.assertIn('wrong', json.loads(ask('wrong', f'2001:db8:1:2::{i}').body)['error'])
        self.assertIn('Too many', json.loads(ask(PASSWORD, '2001:db8:1:2::99').body)['error'])
        self.assertEqual(ask(PASSWORD, '2001:db8:1:3::1').status, 200)

    def test_bytes_left_behind_by_a_stranger_never_become_a_request(self):
        """The tunnel shares connections, so the owner's cookie could land on a request that a stranger began."""
        hidden = f'POST /api/pause HTTP/1.1\r\nHost: {paths.HOST}\r\nOrigin: https://{paths.HOST}\r\nContent-Type: application/json\r\nContent-Length: 15\r\nX-Pad: '
        owner = f'GET /api/board HTTP/1.1\r\nHost: {paths.HOST}\r\nCookie: {self.cookie()}\r\n\r\n{{"paused":true}}'
        for method, extra in (('GET', f'Content-Length: {len(hidden)}'), ('HEAD', f'Content-Length: {len(hidden)}'), ('POST', f'Content-Length: {len(hidden)}'),
                              ('GET', 'Transfer-Encoding: chunked'), ('PUT', f'Content-Length: {len(hidden)}')):
            with self.subTest(f'{method} {extra}'), socket.socket(socket.AF_UNIX) as line:
                line.settimeout(5)
                line.connect(str(ROOM / 's.sock'))
                line.sendall(f'{method} /robots.txt HTTP/1.1\r\nHost: {paths.HOST}\r\n{extra}\r\n\r\n{hidden}{owner}'.encode())
                said = b''
                with contextlib.suppress(ConnectionResetError):
                    while block := line.recv(65536):
                        said += block
                self.assertEqual(said.count(b'HTTP/1.1 '), 1)
                self.assertFalse(changes.load()['paused'])

    def test_a_strange_cookie_of_a_sibling_site_does_not_sign_the_owner_out(self):
        for strange in ('x={"a":1}', 'x=a b', 'foo', '@=1', '__Host-studio=wrong'):
            self.assertEqual(self.ask('GET', '/api/board', cookie=f'{strange}; {self.cookie()}').status, 200, strange)

    def test_other_sites_cannot_send_changes(self):
        cookie = self.cookie()
        for headers in ({'Origin': 'https://t3.campusloop.space'}, {'Origin': None}, {'Content-Type': 'text/plain'}):
            self.assertEqual(self.ask('POST', '/api/pause', {'paused': True}, cookie=cookie, **headers).status, 403, headers)
        self.assertEqual(self.ask('GET', '/', Host='evil.example').status, 421)
        self.assertFalse(changes.load()['paused'])
        self.assertEqual(self.ask('POST', '/api/pause', {'paused': True}, cookie=cookie).status, 200)
        self.assertTrue(changes.load()['paused'])

    def test_a_refusal_says_why(self):
        reply = self.ask('POST', '/api/hold', {'reel': 'out', 'hold': True}, cookie=self.cookie())
        self.assertEqual((reply.status, json.loads(reply.body)['error']), (409, 'This reel is already on Instagram.'))

    def test_signing_out_everywhere_and_a_new_password_end_old_sessions(self):
        old = self.cookie()
        self.ask('POST', '/api/sign-out', {'everywhere': True}, cookie=old)
        self.assertEqual(self.ask('GET', '/api/board', cookie=old).status, 401)
        old = self.cookie()
        self.assertEqual(self.ask('POST', '/api/password', {'old': PASSWORD, 'new': 'short'}, cookie=old).status, 409)
        self.assertEqual(self.ask('POST', '/api/password', {'old': PASSWORD, 'new': 'another long password'}, cookie=old).status, 200)
        self.assertEqual(self.ask('GET', '/api/board', cookie=old).status, 401)
        self.assertEqual(self.sign_in('another long password').status, 200)

    def test_an_old_session_ends(self):
        with mock.patch.object(auth, 'DAYS', -1):
            old = auth.new_session()
        self.assertFalse(auth.signed_in(old))

    def test_parts_of_a_video(self):
        (paths.CACHE / 'song.mp4').write_bytes(b'0123456789')
        cookie = self.cookie()
        for asked, status, body in ((None, 200, b'0123456789'), ('bytes=0-', 206, b'0123456789'), ('bytes=2-4', 206, b'234'), ('bytes=-3', 206, b'789'), ('bytes=20-', 416, b'')):
            reply = self.ask('GET', '/media/reel/song.mp4', cookie=cookie, Range=asked)
            self.assertEqual((reply.status, reply.body), (status, body), asked)

    def send_part(self, name, offset, body, **headers):
        line = Unix('studio')
        self.addCleanup(line.close)
        with contextlib.suppress(BrokenPipeError, ConnectionResetError):  # a refused part is answered before its bytes are read, so the line can close first
            line.request('POST', f'/api/part/{name}/{offset}', body, {'Host': paths.HOST, 'Origin': f'https://{paths.HOST}', 'Content-Type': 'application/octet-stream', **headers})
        reply = line.getresponse()
        reply.body = reply.read()
        return reply

    def test_an_upload_through_the_page(self):
        cookie = self.cookie()
        name = json.loads(self.ask('POST', '/api/upload', {'name': 'viral song.mp3', 'size': 6}, cookie=cookie).body)['id']
        self.assertEqual(self.send_part(name, 0, b'abc').status, 401)
        self.assertEqual(self.send_part(name, 0, b'abc', Cookie=cookie, Origin='https://t3.campusloop.space').status, 403)
        self.assertEqual(self.send_part(name, 0, b'abc', Cookie=cookie, **{'Content-Type': 'text/plain'}).status, 403)
        with mock.patch.object(uploads, 'PART', 2):
            self.assertEqual(self.send_part(name, 0, b'abc', Cookie=cookie).status, 413)
        self.assertEqual(json.loads(self.send_part(name, 0, b'abc', Cookie=cookie).body), {'have': 3})
        self.assertEqual(json.loads(self.send_part(name, 3, b'def', Cookie=cookie).body), {'have': 6})
        self.ask('POST', '/api/upload-note', {'id': name, 'note': 'for the hostel reel'}, cookie=cookie)
        shown = json.loads(self.ask('GET', '/api/board', cookie=cookie).body)['uploads']
        self.assertEqual([(u['id'], u['done'], u['note']) for u in shown], [(name, True, 'for the hostel reel')])
        reply = self.ask('GET', f'/media/upload/{name}', cookie=cookie, Range='bytes=2-3')
        self.assertEqual((reply.status, reply.body, reply.headers['Content-Type']), (206, b'cd', 'audio/mpeg'))
        self.assertEqual(self.ask('GET', f'/media/upload/{name}').status, 401)
        self.assertIn('viral%20song.mp3', self.ask('GET', f'/media/upload/{name}/download', cookie=cookie).headers['Content-Disposition'])
        self.assertEqual(self.ask('POST', '/api/upload-remove', {'id': name}, cookie=cookie).status, 200)
        self.assertEqual(self.ask('GET', f'/media/upload/{name}', cookie=cookie).status, 409)

    def test_an_uploaded_page_never_runs_here(self):
        cookie = self.cookie()
        for file in ('page.html', 'drawing.svg', 'code.js', 'noending'):
            name = json.loads(self.ask('POST', '/api/upload', {'name': file, 'size': 3}, cookie=cookie).body)['id']
            self.send_part(name, 0, b'<b>', Cookie=cookie)
            reply = self.ask('GET', f'/media/upload/{name}', cookie=cookie)
            self.assertEqual((reply.status, reply.headers['Content-Type']), (200, 'application/octet-stream'), file)
            self.assertTrue(reply.headers['Content-Disposition'].startswith('attachment'), file)

    def test_the_script_the_playbook_and_the_pictures_of_a_reel(self):
        cookie = self.cookie()
        self.assertEqual(self.ask('GET', '/api/playbook', cookie=cookie).status, 404)
        self.put('PLAYBOOK.md', '# Playbook')
        self.assertEqual(json.loads(self.ask('GET', '/api/playbook', cookie=cookie).body), {'text': '# Playbook'})
        evil = '<img src=x onerror=alert(1)>'
        self.put('reels/st-one/script.json', {**SCRIPT, 'lines': [{'id': 'n1', 'who': 'n', 'text': evil}]})
        self.put('reels/st-one/cover.jpg', 'still')
        self.put('reels/st-one/build/sheet.jpg', 'sheet')
        self.put('reels/st-one/one.mp4', '0123456789')
        reply = self.ask('GET', '/api/script/st-one', cookie=cookie)
        self.assertEqual((reply.headers['Content-Type'], reply.headers['X-Content-Type-Options'], json.loads(reply.body)['lines'][0]['text']), ('application/json; charset=utf-8', 'nosniff', evil))
        for path, body, kind in (('still/st-one.jpg', b'still', 'image/jpeg'), ('sheet/st-one.jpg', b'sheet', 'image/jpeg'), ('draft/st-one.mp4', b'0123456789', 'video/mp4')):
            reply = self.ask('GET', f'/media/{path}', cookie=cookie)
            self.assertEqual((reply.status, reply.body, reply.headers['Content-Type']), (200, body, kind), path)
            self.assertTrue(reply.headers['Cache-Control'].startswith('private'))
        for path in ('/api/script/st-none', '/media/still/st-none.jpg', '/media/still/st-one.mp4', '/media/draft/st-one.jpg'):
            self.assertEqual(self.ask('GET', path, cookie=cookie).status, 404, path)

    def test_no_way_out_of_the_folders(self):
        cookie = self.cookie()
        for path in ('/media/reel/../sign-in.json', '/media/reel/..%2fx.mp4', '/static/../auth.py', '/static/pages/../../auth.py', '/media/music/../library.mp3',
                     '/media/still/../../plan/x.jpg', '/media/still/..%2f..%2fx.jpg', '/media/sheet/...jpg', '/api/script/..', '/api/script/../../plan/schedule', '/api/script/..%2fplan'):
            self.assertEqual(self.ask('GET', path, cookie=cookie).status, 404, path)


if __name__ == '__main__':
    unittest.main()
