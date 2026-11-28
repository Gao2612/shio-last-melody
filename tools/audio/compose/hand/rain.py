"""BGM「rain」手写版：雨天的医院、窗边，安静、有点冷（第二章）。G 小调，72 BPM，40 小节无缝循环，没有鼓。
核心动机：D–C–B♭–A 下行四音（像雨滴顺着窗往下），落到 G。
引子 4（钢琴分解 + 弦乐长音，钢片琴零星雨滴）→ A 8 钢琴唱动机 → A' 8 大提琴接旋律、钢琴右手在高音区回应 → B 8 转到 E♭ 大调（有一点暖：吵完架又分享一边耳机），弦乐唱、钢琴应答 → A'' 8 钢琴旋律后半升八度到全曲最高点、中提琴下方三度 → 尾句 4 停在 D7，接回开头。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, scale_third_below

GMIN = [7, 9, 10, 0, 2, 3, 5]
INTRO = [['Gm9'], ['Ebmaj7'], ['Cm7'], ['D7sus4', 'D7']]
A = [['Gm9'], ['Ebmaj7'], ['Cm7'], ['D7'], ['Gm7'], ['Gm7/F'], ['Ebmaj7'], ['Am7b5', 'D7']]
B = [['Ebmaj9'], ['Bb/D'], ['Cm7'], ['F7'], ['Bbmaj7'], ['Gm7'], ['Cm7'], ['D7sus4', 'D7']]
TURN = [['Ebmaj7'], ['Cm7'], ['Am7b5'], ['D7sus4', 'D7']]

MEL_A = [
    [(0, 74, 1.5), (1.5, 72, .5), (2, 70, 1), (3, 69, 1)],          # D C B♭ A ——动机
    [(0, 67, 2.5), (2.5, 70, .5), (3, 74, 1)],                       # G…… B♭ D
    [(0, 75, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 70, 1)],          # 动机移到 E♭
    [(0, 69, 2), (2, 66, 1), (3, 69, 1)],                            # A F♯ A（问句）
    [(0, 74, 1.5), (1.5, 72, .5), (2, 70, 1), (3, 74, 1)],          # 动机再来，句尾往上
    [(0, 77, 2), (2, 70, 1), (3, 74, 1)],                            # F B♭ D
    [(0, 79, 1.5), (1.5, 77, .5), (2, 75, 1), (3, 74, 1)],          # 高点 G，动机从上方落下
    [(0, 72, 1.5), (1.5, 70, .5), (2, 69, 1), (3, 66, 1)],           # C (B♭) A F♯ → 回到 G
]
MEL_A2 = [  # 大提琴版：节奏放宽、句尾加装饰
    [(0, 74, 2), (2, 70, .5), (2.5, 72, .5), (3, 69, 1)],
    [(0, 67, 3), (3, 70, 1)],
    [(0, 75, 2), (2, 72, 1), (3, 70, 1)],
    [(0, 69, 1.5), (1.5, 72, .5), (2, 69, 1), (3, 66, 1)],
    [(0, 74, 2), (2, 70, .5), (2.5, 72, .5), (3, 74, 1)],
    [(0, 77, 3), (3, 74, 1)],
    [(0, 79, 2), (2, 75, 1), (3, 74, 1)],
    [(0, 72, 1.5), (1.5, 70, .5), (2, 69, 2)],
]
ANSWER_A2 = {1: [(3, 82, .5), (3.5, 79, .5)], 3: [(2.5, 81, .5), (3, 78, 1)], 5: [(3.5, 84, .5)], 7: [(2.5, 79, .5), (3, 78, 1)]}   # 钢琴高音回应（大提琴的空当里）
MEL_B = [
    [(0, 79, 2), (2, 77, 1), (3, 75, 1)],
    [(0, 74, 3), (3, 70, 1)],
    [(0, 75, 1.5), (1.5, 74, .5), (2, 72, 2)],
    [(0, 72, 2), (2, 69, 1), (3, 72, 1)],
    [(0, 74, 2), (2, 77, 2)],
    [(0, 79, 2), (2, 77, 1), (3, 74, 1)],
    [(0, 75, 2), (2, 72, 1), (3, 70, 1)],
    [(0, 67, 2), (2, 66, 2)],
]
ANSWER_B = {1: [(1.5, 70, .5), (2, 72, .5), (2.5, 74, 1.5)], 3: [(2.5, 77, .5), (3, 76, .5), (3.5, 77, .5)], 5: [(2.5, 70, .5), (3, 74, 1)], 7: [(1, 62, .5), (1.5, 66, .5)]}
DROPS = [[(.5, 2), (2.25, 1), (3.5, 3)], [(1, 3), (2.75, 2)]]   # 钢片琴雨滴：(拍, 第几个和弦音)，两小节一组


def build(seed=31):
    s = Song(72, seed=seed)
    pno = s.track('pno', 0, 0, volume=100, pan=60, reverb=82)
    lh = s.track('lh', 0, 1, volume=78, pan=54, reverb=82)
    vc = s.track('cello', 42, 2, volume=88, pan=46, reverb=92)
    va = s.track('viola', 41, 3, volume=70, pan=72, reverb=92)
    cel = s.track('cel', 8, 4, volume=48, pan=88, reverb=100)
    st = s.track('str', 49, 5, volume=72, pan=64, reverb=100)
    pad = s.track('pad', 89, 6, volume=42, pan=64, reverb=100)
    bs = s.track('bass', 32, 7, volume=70, pan=64, reverb=40)
    form = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A), ('turn', TURN)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'intro': 48, 'A': 52, 'A2': 54, 'B': 58, 'A3': 62, 'turn': 48}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 50, 66); prev = v; bn = bass_note(sym)
                # 左手：八分音符分解（低音—五度—九度 / 八度—三度），引子与尾句改成四分音符
                shape = [bn + 12, v[1], v[2], v[-1], v[2], v[1], v[2], v[-1]]
                step = 1 if sec in ('intro', 'turn') else .5
                for k in range(int(L / step)): s.note(lh, t0 + k * step, shape[k % 8] if step == .5 else shape[[0, 2, 3, 2][k % 4]], step * 1.8, dyn - 8 - (4 if k % 2 else 0))
                # 低音：长音；B 段改成根音 + 五度，往前推一点
                if sec == 'B' and L == 4: s.note(bs, t0, bn, 2, dyn + 10); s.note(bs, t0 + 2, bn + 7 if bn + 7 < 47 else bn - 5, 2, dyn + 4)
                else: s.note(bs, t0, bn, L - .1, dyn + 10)
                # 铺底与弦乐长音
                if sec in ('intro', 'turn', 'B', 'A3'):
                    for x in v[:3]: s.note(st if sec != 'A3' else pad, t0, x, L, dyn - 16, human=False)
                else:
                    for x in v[:3]: s.note(pad, t0, x, L, dyn - 20, human=False)
                # 钢片琴雨滴：引子、A'、A''、尾句
                if sec in ('intro', 'A2', 'A3', 'turn'):
                    top = sorted(x + 24 for x in v)
                    for bt, k in DROPS[i % 2]:
                        if bt < L: s.note(cel, t0 + bt, top[k % len(top)], .8, dyn - 4)
            bar += 1
        b = bar - len(prog)
        if sec == 'A': put(s, pno, b, MEL_A, vel=dyn + 24)
        if sec == 'A2':
            put(s, vc, b, MEL_A2, vel=dyn + 22, shift=-12)
            for k, notes in ANSWER_A2.items(): put(s, pno, b + k, [notes], vel=dyn + 6)
        if sec == 'B':
            put(s, st, b, MEL_B, vel=dyn + 16, shift=-12); put(s, st, b, MEL_B, vel=dyn + 4, shift=-24)
            for k, notes in ANSWER_B.items(): put(s, pno, b + k, [notes], vel=dyn + 10)
        if sec == 'A3':
            mel = [bar_[:] for bar_ in MEL_A]
            put(s, pno, b, mel[:4], vel=dyn + 22); put(s, pno, b + 4, mel[4:], vel=dyn + 26, shift=12)   # 后半升八度：全曲最高点
            harm = [[(bt, scale_third_below(p, GMIN) if not (i == 3 or i == 7) else p - 3, d) for bt, p, d in bar_] for i, bar_ in enumerate(mel)]
            put(s, va, b, harm[:4], vel=dyn + 2, shift=-12); put(s, va, b + 4, harm[4:], vel=dyn + 4)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'rain_hand.ogg', bars, loop=True, lufs=-20)))
