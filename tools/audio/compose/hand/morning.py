"""BGM「morning」手写版：清晨的海边小城，清爽、刚醒（第一、三章的早上；标题·序章进度）。D 大调，80 BPM，没有鼓，40 小节无缝循环。
核心动机：「醒过来」的上行——A↗D 纯四度再级进到 E、F♯（A 段第 1 小节），第 3 小节移到 B↗D E F♯，第 5 小节再往上 D↗F♯ G A；A' 长笛把它放宽成分解和弦；B 段钟琴用上行四度应答弦乐。
引子 4（竖琴四分音符分解、铺底）→ A 8 钢琴旋律、尼龙吉他八分音符分解 → A' 8 长笛接旋律、竖琴十六分音符琶音、吉他改成每拍一个低音 → B 8 弦乐唱、转到下属方向、钟琴应答、低音全音符 → A'' 8 钢琴高八度 + 长笛下方三度、吉他回来 → 尾句 4（竖琴 + 钢琴经过句回到开头）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, scale_third_below

DMAJ = [2, 4, 6, 7, 9, 11, 1]
INTRO = [['Dmaj7'], ['Gmaj7'], ['Em7'], ['A7sus4', 'A7']]
A = [['Dmaj7'], ['F#m7'], ['Gmaj7'], ['A7'], ['Bm7'], ['F#m7'], ['Em7'], ['A7sus4', 'A7']]
B = [['Gmaj7'], ['A/G'], ['F#m7'], ['Bm7'], ['Em7'], ['A/C#'], ['D/F#'], ['Em7', 'A7']]
TURN = [['Gmaj7'], ['F#m7'], ['Em7'], ['A7sus4']]

MEL_A = [   # 钢琴
    [(0, 69, .5), (.5, 74, .5), (1, 76, .5), (1.5, 78, 1.5), (3, 73, 1)],   # A↗D E F♯（醒过来）C♯
    [(0, 73, 1), (1, 69, 1), (2, 66, 2)],                                     # C♯ A F♯
    [(0, 71, .5), (.5, 74, .5), (1, 76, .5), (1.5, 78, 1.5), (3, 74, 1)],   # B↗D E F♯（动机移位）D
    [(0, 76, 2), (2, 73, 1), (3, 67, 1)],                                     # E C♯ G（问句，停在属七）
    [(0, 74, .5), (.5, 78, .5), (1, 79, .5), (1.5, 81, 1.5), (3, 78, 1)],   # D↗F♯ G A（再往上）F♯
    [(0, 76, 1.5), (1.5, 73, .5), (2, 69, 1), (3, 73, 1)],
    [(0, 79, 1.5), (1.5, 78, .5), (2, 76, 1), (3, 71, 1)],                  # 高点 G，落下
    [(0, 74, 2), (2, 73, 1), (3, 69, 1)],                                     # D C♯ A → 回 D
]
MEL_A2 = [  # 长笛：把动机放宽成分解和弦
    [(0, 74, 1), (1, 78, 1), (2, 81, 2)],
    [(0, 81, 1.5), (1.5, 78, .5), (2, 76, 2)],
    [(0, 79, 1), (1, 83, 1), (2, 86, 2)],
    [(0, 85, 1), (1, 83, .5), (1.5, 81, .5), (2, 79, 2)],
    [(0, 78, 1), (1, 81, 1), (2, 83, 2)],
    [(0, 81, 2), (2, 78, 1), (3, 76, 1)],
    [(0, 79, 1), (1, 76, 1), (2, 74, 1), (3, 71, 1)],
    [(0, 74, 2), (2, 73, 2)],
]
MEL_B = [   # 弦乐（写在高八度，放的时候降八度、再加低八度）
    [(0, 83, 2), (2, 86, 2)],
    [(0, 85, 3), (3, 81, 1)],
    [(0, 81, 2), (2, 78, 2)],
    [(0, 78, 1), (1, 74, 1), (2, 71, 2)],
    [(0, 79, 2), (2, 83, 2)],
    [(0, 85, 2), (2, 88, 2)],          # 全曲最高点 E
    [(0, 86, 3), (3, 81, 1)],
    [(0, 83, 2), (2, 85, 2)],
]
ANSWER_B = {0: [(1, 86, .5), (1.5, 91, 1.5)], 2: [(1, 85, .5), (1.5, 90, 1.5)], 4: [(1, 83, .5), (1.5, 88, 1.5)]}   # 钟琴：上行四度应答
PICKUP = [(2, 66, .5), (2.5, 67, .5), (3, 69, .5), (3.5, 71, .5)]   # 尾句最后一小节：F♯ G A B → 回到开头


def build(seed=5):
    s = Song(80, seed=seed)
    pno = s.track('pno', 0, 0, volume=96, pan=58, reverb=72)
    fl = s.track('flute', 73, 1, volume=76, pan=80, reverb=86)
    gt = s.track('gt', 24, 2, volume=76, pan=40, reverb=58)
    hp = s.track('harp', 46, 3, volume=66, pan=30, reverb=88)
    st = s.track('str', 49, 4, volume=72, pan=70, reverb=100)
    pad = s.track('pad', 89, 5, volume=46, pan=64, reverb=100)
    gl = s.track('glock', 9, 6, volume=50, pan=88, reverb=100)
    bs = s.track('bass', 32, 7, volume=82, pan=64, reverb=30)
    form = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A), ('turn', TURN)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'intro': 58, 'A': 56, 'A2': 58, 'B': 60, 'A3': 64, 'turn': 58}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 54, 71); prev = v; bn = bass_note(sym, 38)
                # 竖琴：引子 / 尾句四分音符上行分解；A' 每拍十六分音符琶音
                if sec in ('intro', 'turn'):
                    for k in range(int(L)): s.note(hp, t0 + k, sorted(v)[k % len(v)] + 12, 1.8, dyn - 4)
                if sec == 'A2':
                    for k in range(int(L)):
                        for m, x in enumerate(sorted(v)): s.note(hp, t0 + k + m * .25, x + 12, .9, dyn - 10 - m * 2)
                # 尼龙吉他：A 与 A'' 八分音符分解（低音—三度—五度—七度往返），A' 每拍一个低音，B 段停
                if sec in ('A', 'A3'):
                    shape = [bn + 12, v[1], v[2], v[-1], v[2], v[1], v[0] + 12, v[2]]
                    for k in range(int(L / .5)): s.note(gt, t0 + k * .5, shape[k % 8], .85, dyn - 8 - (5 if k % 2 else 0))
                elif sec == 'A2':
                    for k in range(int(L)): s.note(gt, t0 + k, bn + 12 if k % 2 == 0 else v[0], .9, dyn - 12)
                elif sec in ('intro', 'turn'):   # 引子 / 尾句：吉他二分音符扫弦，接缝两边的音量和中段接近
                    for h in range(int(L // 2) or 1):
                        for m, x in enumerate([bn + 12] + v): s.note(gt, t0 + h * 2 + m * .04, x, 1.9, dyn - 10)
                # 低音：A 系列是根音 + 五度 + 接近音，B 段全音符，引子 / 尾句只在第 1 拍
                nxt = bass_note(prog[(i + 1) % len(prog)][0], 38) if j == len(cs) - 1 else bass_note(cs[j + 1], 38)
                if sec in ('A', 'A2', 'A3') and L == 4:
                    s.note(bs, t0, bn, 1.5, dyn + 12); s.note(bs, t0 + 2, bn + 7 if bn + 7 < 52 else bn - 5, 1.4, dyn + 4)
                    s.note(bs, t0 + 3.5, nxt + (1 if (nxt - bn) % 12 > 6 else -1), .5, dyn)
                else: s.note(bs, t0, bn, L - .1, dyn + 10)
                for x in v[:3]: s.note(pad, t0, x, L, dyn - 22, human=False)
            if sec == 'turn' and i == len(prog) - 1: put(s, pno, bar, [PICKUP], vel=dyn + 10)
            bar += 1
        b = bar - len(prog)
        if sec == 'A': put(s, pno, b, MEL_A, vel=dyn + 24)
        if sec == 'A2': put(s, fl, b, MEL_A2, vel=dyn + 22)
        if sec == 'B':
            put(s, st, b, MEL_B, vel=dyn + 14, shift=-12); put(s, st, b, MEL_B, vel=dyn, shift=-24)
            for k, notes in ANSWER_B.items(): put(s, gl, b + k, [notes], vel=dyn + 6)
        if sec == 'A3':
            put(s, pno, b, MEL_A, vel=dyn + 20, shift=12)
            put(s, fl, b, [[(bt, scale_third_below(p, DMAJ), d) for bt, p, d in bar_] for bar_ in MEL_A], vel=dyn + 10, shift=12)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'morning_hand.ogg', bars, loop=True, lufs=-20)))
