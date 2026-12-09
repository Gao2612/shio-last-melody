"""The composition script of this piece.  It writes song.json beside it: python compose.py

studio.py start wrote this skeleton.  musiclib.builder does the bookkeeping (note ids, a performance entry for
each note, each note checked against its part's keys as it is written, a save that validates); every note is
yours.  Bars and beats count from 1; a beat is a quarter note; a pitch is a MIDI number or a name (C4 is 60)."""
import os
import sys

# Python looks first in a script's own folder, so a file there named as a library (json.py, pathlib.py) would run
# in its place: this folder leaves the import path before anything else is imported, by where it really is (run
# through a link, the script is found in the folder the link leads to).
HERE = {os.path.normcase(os.path.realpath(d)) for d in (os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.realpath(__file__)))}
sys.path[:] = [p for p in sys.path if os.path.normcase(os.path.realpath(p or os.curdir)) not in HERE]
from pathlib import Path  # noqa: E402

# The skill and its configuration on this machine: a copy of this script elsewhere names its own.
SKILL = Path('/tmp/claude-0/-home-user-shio-last-melody/5fa1d654-51ad-5844-a948-80f0bdde49f6/scratchpad/sound/music-skill/skills/music-production/scripts')
sys.path.insert(0, str(SKILL))
from musiclib.builder import Song  # noqa: E402

song = Song('一个人的半首歌', bars=32, tempo=84.0, meter=(4, 4), tail_seconds=4, performance={'version': 2}, characters='auto', config=Path('/tmp/claude-0/-home-user-shio-last-melody/5fa1d654-51ad-5844-a948-80f0bdde49f6/scratchpad/ms-work/studio-config.json'))

song.section('count', 2, intent='数拍：左手低音 C—G 四分音符，像在试琴')
song.section('a', 10, intent='右手唱动机 C D E G E D C A，左手低音 + 第 2 拍和弦')
song.section('a2', 10, intent='同一旋律，左手八分音符分解，右手下方加一声部')
song.section('b', 10, intent='旋律爬到最高点 E6，然后只弹了前半句就停住，停在 Fmaj7 不解决')

# 音符来自《汐声》仓库的手写原稿 tools/audio/compose/hand/interlude-3.py，原样搬过来：关掉原稿的随机偏差，演奏交给 musiclib.expression
REPO = Path('/home/user/shio-last-melody/tools/audio/compose/hand')
sys.path.insert(0, str(REPO)); sys.path.insert(0, str(REPO.parent))
import importlib, lib as shio_lib  # noqa: E402
_note = shio_lib.Song.note
shio_lib.Song.note = lambda self, tr, beat, pitch, dur, vel=80, human=True: _note(self, tr, beat, pitch, dur, vel, human=False)
orig = importlib.import_module('interlude-3')
src, nbars = orig.build()

bar = 1
for sec in (orig.COUNT, orig.A, orig.A2, orig.B):
    for cs in sec:
        for j, sym in enumerate(cs): song.harmony(bar, 1 + j * 4 / len(cs), sym)
        bar += 1

rh = song.part('rh', 'melody', 'vcsl_keys 0:3', mix={'level_dbfs': -24, 'pan': 0.08, 'width': 0.45})
lh = song.part('lh', 'harmony', 'vcsl_keys 0:3', mix={'level_dbfs': -29, 'pan': -0.08, 'width': 0.45, 'automation': [[0, 0], [86, 0], [88, -4], [128, -4]]})
for name, part in (('pno', rh), ('pnoL', lh)):
    for beat, pitch, dur, vel in src.tracks[name]['notes']:
        part.note(int(beat // 4) + 1, beat % 4 + 1, pitch, min(dur, nbars * 4 - beat), velocity=max(20, min(118, vel)))

song.project['plan'] = {'identity': '一架有点走音的旧立式钢琴，旋律写到一半就停住：第 28 小节动机只弹前半句，第 30 小节试着按一个 C 又放弃，停在 Fmaj7',
                        'high_point': {'section': 'b', 'means': 'E6，第 25 小节'}}
from musiclib import expression  # noqa: E402
song.project['association'] = {'none': '移植《汐声》已手写完成的插曲 I-3，音符、和声、结构全部沿用原稿'}
expression.apply(song.project, {'lh': {'spread': 9}}, 3)

# The project's other fields (schema.md) are written into song.project before the save: plan, style, association
# (studio.py words), decisions, loop.  song.project['mix'] starts as {'chain': 'bus', 'rules': 2, 'target_lufs': -14}.
# decisions.md beside this script: a paragraph that begins with a review question's identifier and ': ' answers it,
# and any other paragraph is a decision of its own (a treatment, a choice the brief left open).
if (Path(__file__).resolve().parent / 'decisions.md').is_file():
    song.decisions_from('decisions.md')
song.save(Path(__file__).resolve().parent / 'song.json')
