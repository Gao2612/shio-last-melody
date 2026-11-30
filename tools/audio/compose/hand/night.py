"""BGM「night」手写版：夜里两个人说话，安静、亲近（第一、三章、终章的夜晚，结局；标题·终章进度）。E♭ 大调，66 BPM，没有鼓，40 小节无缝循环。
核心动机：序章的「两个音」——上行纯四度 B♭→E♭（A 段第 1 小节）；第 5 小节移到 F→B♭；A' 钢琴把它倒过来（E♭→B♭，下行四度）；B 段钢琴用它应答弦乐。
引子 4（电钢琴切分和弦、铺底）→ A 8 颤音琴旋律 → A' 8 钢琴接旋律、电钢琴改成四分音符分解、颤音琴点缀 → B 8 弦乐长音、钢琴「两个音」应答、低音改成全音符 → A'' 8 颤音琴 + 钢琴下方三度 → 尾句 4（电钢琴、钢琴经过句回到开头）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, scale_third_below

EBMAJ = [3, 5, 7, 8, 10, 0, 2]
INTRO = [['Abmaj7'], ['Gm7'], ['Fm7'], ['Bb7sus4', 'Bb7']]
A = [['Ebmaj7'], ['Cm7'], ['Abmaj7'], ['Bb7sus4', 'Bb7'], ['Gm7'], ['Cm7'], ['Fm7'], ['Abmaj7', 'Bb7']]
B = [['Abmaj7'], ['Bb/Ab'], ['Gm7'], ['Cm7'], ['Fm7'], ['Bb7'], ['Ebmaj7'], ['Fm7', 'Bb7sus4']]
TURN = [['Abmaj7'], ['Gm7'], ['Fm7'], ['Bb7sus4']]

MEL_A = [   # 颤音琴
    [(0, 70, .5), (.5, 75, 1.5), (2, 74, 1), (3, 70, 1)],            # B♭↗E♭（两个音）D B♭
    [(0, 72, 2), (2, 70, 1), (3, 67, 1)],                             # C — B♭ G
    [(0, 75, 1.5), (1.5, 72, .5), (2, 68, 1), (3, 67, 1)],           # E♭ C A♭ G
    [(0, 65, 2), (2, 68, 1), (3, 70, 1)],                             # F — A♭ B♭（问句，停在属）
    [(0, 65, .5), (.5, 70, 1.5), (2, 74, 1), (3, 70, 1)],            # F↗B♭（动机移位）D B♭
    [(0, 72, 1.5), (1.5, 70, .5), (2, 67, 1), (3, 75, 1)],           # C B♭ G E♭
    [(0, 77, 1.5), (1.5, 75, .5), (2, 72, 1), (3, 68, 1)],           # 高点 F，落下
    [(0, 68, 1), (1, 67, 1), (2, 65, 1), (3, 70, 1)],                 # A♭ G F B♭ → 回 E♭
]
MEL_A2 = [  # 钢琴：动机倒影（下行四度），节奏放宽
    [(0, 75, 1), (1, 70, 1), (2, 74, 2)],                             # E♭↘B♭ D
    [(0, 72, 1), (1, 75, 1), (2, 79, 2)],                             # C E♭ G
    [(0, 79, 1.5), (1.5, 77, .5), (2, 75, 1), (3, 72, 1)],
    [(0, 70, 2), (2, 74, 2)],
    [(0, 74, 1), (1, 70, .5), (1.5, 67, .5), (2, 65, 2)],
    [(0, 67, 1), (1, 70, 1), (2, 72, 1.5), (3.5, 75, .5)],
    [(0, 77, 2), (2, 80, 1), (3, 77, 1)],                             # 全曲最高点 A♭
    [(0, 75, 2), (2, 74, 2)],
]
MEL_B = [   # 弦乐（写在高八度，放的时候降八度、再加低八度）
    [(0, 84, 2), (2, 79, 2)],
    [(0, 82, 3), (3, 77, 1)],
    [(0, 79, 2), (2, 74, 1), (3, 77, 1)],
    [(0, 75, 3), (3, 72, 1)],
    [(0, 80, 2), (2, 77, 1), (3, 75, 1)],
    [(0, 74, 2), (2, 77, 1), (3, 80, 1)],
    [(0, 82, 2), (2, 79, 2)],
    [(0, 77, 2), (2, 75, 2)],
]
ANSWER_B = {1: [(1, 65, .5), (1.5, 70, 1.5)], 3: [(1, 67, .5), (1.5, 72, 1.5)], 5: [(1, 65, .5), (1.5, 70, 1.5)]}   # 钢琴「两个音」应答
BELLS_A2 = {0: [(3, 87, 1)], 2: [(3, 84, 1)], 4: [(3, 86, 1)], 6: [(3, 84, 1)]}   # 颤音琴在 A' 句尾点一下（和弦音）
PICKUP = [(2.5, 65, .5), (3, 67, .5), (3.5, 68, .5)]   # 尾句最后一小节：F G A♭ → 回到开头的 B♭


def build(seed=44):
    s = Song(66, seed=seed)
    vib = s.track('vib', 11, 0, volume=86, pan=72, reverb=92)
    pno = s.track('pno', 0, 1, volume=90, pan=56, reverb=80)
    ep = s.track('ep', 4, 2, volume=72, pan=60, reverb=74)
    st = s.track('str', 49, 3, volume=70, pan=64, reverb=100)
    pad = s.track('pad', 94, 4, volume=44, pan=64, reverb=100)
    bs = s.track('bass', 32, 5, volume=78, pan=64, reverb=36)
    form = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A), ('turn', TURN)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'intro': 48, 'A': 52, 'A2': 56, 'B': 56, 'A3': 60, 'turn': 48}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 51, 68); prev = v; bn = bass_note(sym, 31)
                # 电钢琴：引子 / A / A'' 是切分和弦（第 1 拍 + 第 2 拍后半），A' 改成四分音符上行分解，B 段半音符长和弦，尾句只在第 1 拍
                if sec in ('intro', 'A', 'A3'):
                    for x in v: s.note(ep, t0, x, 1.4 if L == 4 else L * .7, dyn - 6)
                    if L == 4:
                        for x in v[1:]: s.note(ep, t0 + 1.5, x, 2.2, dyn - 14)
                elif sec == 'A2':
                    for k in range(int(L)): s.note(ep, t0 + k, sorted(v)[k % len(v)], 1.6, dyn - 10 - (3 if k % 2 else 0))
                elif sec == 'B':
                    for h in range(int(L // 2) or 1):
                        for x in v: s.note(ep, t0 + h * 2, x, 1.9, dyn - 12)
                else:
                    for x in v: s.note(ep, t0, x, L - .2, dyn - 10)
                # 低音：A 系列是根音半音符 + 五度，B 段全音符，引子 / 尾句只在第 1 拍
                if sec in ('A', 'A2', 'A3') and L == 4:
                    s.note(bs, t0, bn, 1.8, dyn + 12); s.note(bs, t0 + 2, bn + 7 if bn + 7 < 46 else bn - 5, 1.8, dyn + 4)
                else: s.note(bs, t0, bn, L - .1, dyn + 10)
                for x in v[:3]: s.note(pad, t0, x, L, dyn - 20, human=False)
            if sec == 'turn' and i == len(prog) - 1: put(s, pno, bar, [PICKUP], vel=dyn + 10)
            bar += 1
        b = bar - len(prog)
        if sec == 'A': put(s, vib, b, MEL_A, vel=dyn + 26)
        if sec == 'A2':
            put(s, pno, b, MEL_A2, vel=dyn + 22)
            for k, notes in BELLS_A2.items(): put(s, vib, b + k, [notes], vel=dyn + 4)
        if sec == 'B':
            put(s, st, b, MEL_B, vel=dyn + 14, shift=-12); put(s, st, b, MEL_B, vel=dyn, shift=-24)
            for k, notes in ANSWER_B.items(): put(s, pno, b + k, [notes], vel=dyn + 10)
        if sec == 'A3':
            put(s, vib, b, MEL_A, vel=dyn + 24)
            put(s, pno, b, [[(bt, scale_third_below(p, EBMAJ), d) for bt, p, d in bar_] for bar_ in MEL_A], vel=dyn + 6)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'night_hand.ogg', bars, loop=True, lufs=-20)))
