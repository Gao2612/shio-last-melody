"""插曲 I-3「一个人的半首歌」手写版：第二章，约好的那天汐没来，你一个人在车站的旧钢琴上弹她那半首歌。
C 大调，84 BPM（src/data.js 不变），32 小节 + 余音（约 1:36），只有一架有点走音的旧立式钢琴（钢琴叠一层很轻的 honky-tonk，音准微微错开）。
核心动机：src/data.js 的 C D E G E D C A（往上走到 G 再回来，停在 A）。
段落起始小节（与 data.js bars:[1, 3, 13, 23] 对齐）：1 数拍（左手低音 C—G 四分音符，像在试琴）→ 3 A（右手唱动机，左手低音 + 第 2 拍和弦）→
13 A'（同一旋律，左手改成八分音符分解，右手下方加一声部）→ 23 B（旋律往上爬到全曲最高点 E6，第 28 小节动机只弹了前半句「C D E G」就停住，
第 30 小节试着再按一个 C，放弃；最后两小节左手 Fmaj7 越弹越慢，停在下属和弦上不解决——这首歌只有一半）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, harm_below

CMAJ = [0, 2, 4, 5, 7, 9, 11]
COUNT = [['C'], ['C']]
A = [['C'], ['Am7'], ['Fmaj7'], ['G'], ['Em7'], ['Am7'], ['Dm7'], ['G7sus4', 'G7'], ['Fmaj7'], ['G']]
A2 = A[:8] + [['Fmaj7'], ['Gsus4', 'G']]
B = [['Am'], ['Em7'], ['Fmaj7'], ['C/E'], ['Dm7'], ['Am7'], ['Fmaj7'], ['G7sus4'], ['Fmaj7'], ['Fmaj7']]

MEL_A = [
    [(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 79, 1.5), (3.5, 76, .5)],   # C D E G E（动机）
    [(0, 72, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 69, 1)],                 # … C A（落下）
    [(0, 69, 1), (1, 72, 1), (2, 76, 1.5), (3.5, 74, .5)],
    [(0, 74, 2), (2, 71, 1), (3, 67, 1)],                                  # 问句停在属
    [(0, 71, .5), (.5, 74, .5), (1, 76, 1), (2, 79, 1), (3, 76, 1)],       # 动机移到 B 起
    [(0, 79, 1.5), (1.5, 76, .5), (2, 72, 1), (3, 69, 1)],
    [(0, 77, 1), (1, 76, .5), (1.5, 74, .5), (2, 72, 1), (3, 69, 1)],
    [(0, 72, 2), (2, 71, 2)],
    [(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 81, 2)],                   # 这一段的高点 A5
    [(0, 79, 2), (2, 74, 2)],
]
MEL_A2 = MEL_A[:8] + [[(0, 77, 1), (1, 76, 1), (2, 72, 2)], [(0, 72, 2), (2, 74, 2)]]
MEL_B = [
    [(0, 76, 1), (1, 81, 1), (2, 84, 1.5), (3.5, 83, .5)],
    [(0, 83, 2), (2, 79, 1), (3, 76, 1)],
    [(0, 81, 1), (1, 84, 1), (2, 88, 2)],                                  # 全曲最高点 E6
    [(0, 84, 1.5), (1.5, 83, .5), (2, 79, 2)],
    [(0, 77, 1), (1, 81, 1), (2, 84, 1), (3, 81, 1)],
    [(0, 72, .5), (.5, 74, .5), (1, 76, .5), (1.5, 79, 1.5)],              # 动机只弹了前半句，就停住
    [],
    [(2, 72, 1.5)],                                                        # 试着再按一个 C，放弃
    [], [],
]


def build(seed=31):
    s = Song(84, seed=seed)
    rh = s.track('pno', 0, 0, volume=96, pan=60, reverb=70)
    rh2 = s.track('honky', 3, 1, volume=34, pan=68, reverb=70)    # 叠一层 honky-tonk：音准微微错开，像旧琴
    lh = s.track('pnoL', 0, 2, volume=80, pan=54, reverb=70)
    form = [('count', COUNT, None), ('A', A, MEL_A), ('A2', A2, MEL_A2), ('B', B, MEL_B)]
    bar = 0; prev = None
    for sec, prog, mel in form:
        dyn = {'count': 44, 'A': 50, 'A2': 54, 'B': 56}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 52, 66, n=3); prev = v; bn = bass_note(sym, 36)
                if sec == 'count':
                    for k in range(4): s.note(lh, t0 + k, bn if k % 2 == 0 else bn + 7, .9, dyn - (6 if k else 0))
                elif sec == 'A':   # 低音 + 第 2 拍和弦
                    s.note(lh, t0, bn, L - .1, dyn + 2)
                    if L == 4: [s.note(lh, t0 + 1, x, 2.6, dyn - 8) for x in v]
                    else: [s.note(lh, t0 + .5, x, L - .6, dyn - 8) for x in v]
                elif sec == 'A2' or (sec == 'B' and i < 8):   # 八分音符分解
                    shape = [bn, bn + 7, v[1], v[2], bn + 12, v[2], v[1], bn + 7]
                    for k in range(int(L / .5)): s.note(lh, t0 + k * .5, shape[k % 8], .9, dyn - 4 - (5 if k % 2 else 0))
                else:   # 最后两小节：Fmaj7 越弹越慢，最后整和弦长音
                    if i == 8:
                        for k, (off, p) in enumerate(((0, bn), (1, bn + 7), (2.2, v[1]), (3.5, v[2]))): s.note(lh, t0 + off, p, 2, dyn - 6 - k * 2)
                    else:
                        s.note(lh, t0, bn, 4.5, dyn - 6); [s.note(lh, t0 + .25 + k * .2, x, 4.2, dyn - 12) for k, x in enumerate(v)]
            bar += 1
        if mel:
            b = bar - len(prog)
            put(s, rh, b, mel, vel=dyn + 24); put(s, rh2, b, mel, vel=dyn + 14)
            if sec == 'A2': put(s, rh, b, harm_below(mel, prog, CMAJ), vel=dyn + 6)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'interlude-3_hand.ogg', bars, loop=False, lufs=-14, tail_sec=5)))
