"""BGM「morning」手写版（第 2 版，2026-11-30 先生：清晨要清脆欢快一点）：清晨的海边小城，刚醒、清爽、轻快。
D 大调，100 BPM，40 小节无缝循环。没有鼓组，只有很轻的沙锤。
核心动机：马林巴的跳音——F♯ A F♯ D 往下跳一圈再弹到 A（A 段第 1 小节），之后每小节都是八分音符跳音 + 一个长一点的落点；
A' 长笛 + 钟琴把它拉成切分的上行，第 5 小节到全曲最高点 A6；B 段拨奏弦乐 + 钢片琴，琶音一路往上。
引子 4（尼龙吉他跳音分解、钟琴点缀）→ A 8 马林巴旋律、吉他八分音符跳音、拨奏低音 → A' 8 长笛 + 钟琴、沙锤进来 → B 8 转到下属方向，拨奏弦乐 + 钢片琴、低音改成四分音符走动 → A'' 8 马林巴 + 长笛下方三度、全部乐器 → 尾句 4（吉他、钟琴，经过句接回开头）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, scale_third_below

DMAJ = [2, 4, 6, 7, 9, 11, 1]
INTRO = [['D'], ['A/C#'], ['G'], ['A7sus4', 'A7']]
A = [['D'], ['A/C#'], ['Bm'], ['G'], ['D/F#'], ['Em7'], ['G', 'A'], ['D', 'A7']]
B = [['G'], ['A'], ['F#m'], ['Bm'], ['Em'], ['A'], ['D'], ['A7sus4', 'A7']]
TURN = [['G'], ['A'], ['Bm'], ['A7sus4']]

S = .45   # 跳音（八分音符的一半多一点）
MEL_A = [   # 马林巴
    [(0, 78, S), (.5, 81, S), (1, 78, S), (1.5, 74, S), (2, 81, .9), (3, 86, S), (3.5, 85, S)],
    [(0, 85, .9), (1, 81, S), (1.5, 76, S), (2, 81, .9), (3, 83, S), (3.5, 85, S)],
    [(0, 86, .9), (1, 83, S), (1.5, 78, S), (2, 83, 1.5), (3.5, 81, S)],
    [(0, 79, S), (.5, 83, S), (1, 86, S), (1.5, 83, S), (2, 79, 1), (3, 81, .5), (3.5, 83, .5)],
    [(0, 86, S), (.5, 85, S), (1, 83, S), (1.5, 81, S), (2, 78, 1), (3, 81, S), (3.5, 78, S)],
    [(0, 79, .9), (1, 76, S), (1.5, 79, S), (2, 83, 1), (3, 86, .5), (3.5, 88, .5)],
    [(0, 86, .9), (1, 83, S), (1.5, 79, S), (2, 85, 1), (3, 88, .5), (3.5, 85, .5)],
    [(0, 86, 1.5), (1.5, 81, .5), (2, 79, .9), (3, 76, S), (3.5, 73, S)],
]
MEL_A2 = [  # 长笛（钟琴高八度重叠）：切分的上行
    [(0, 74, .5), (.5, 78, 1), (1.5, 81, .5), (2, 86, 1.5), (3.5, 85, .5)],
    [(0, 81, 1), (1, 76, .5), (1.5, 81, .5), (2, 85, 2)],
    [(0, 83, .5), (.5, 86, 1), (1.5, 90, .5), (2, 86, 1.5), (3.5, 83, .5)],
    [(0, 86, 1), (1, 83, 1), (2, 79, 2)],
    [(0, 81, .5), (.5, 86, 1), (1.5, 90, .5), (2, 93, 1.5), (3.5, 90, .5)],   # 全曲最高点 A6
    [(0, 88, 1), (1, 86, 1), (2, 83, 2)],
    [(0, 83, 1), (1, 86, 1), (2, 88, 1), (3, 85, 1)],
    [(0, 86, 2), (2, 85, 1), (3, 81, 1)],
]
MEL_B = [   # 钢片琴；拨奏弦乐低八度跟着
    [(0, 79, S), (.5, 83, S), (1, 86, S), (1.5, 83, S), (2, 91, .9), (3, 86, S), (3.5, 83, S)],
    [(0, 81, S), (.5, 85, S), (1, 88, S), (1.5, 85, S), (2, 93, .9), (3, 88, S), (3.5, 85, S)],
    [(0, 90, .9), (1, 85, S), (1.5, 81, S), (2, 85, 1), (3, 90, .5), (3.5, 88, .5)],
    [(0, 86, .9), (1, 83, S), (1.5, 78, S), (2, 83, 1.5), (3.5, 85, .5)],
    [(0, 88, S), (.5, 91, S), (1, 95, S), (1.5, 91, S), (2, 88, 1), (3, 91, .5), (3.5, 93, .5)],
    [(0, 93, 1.5), (1.5, 88, .5), (2, 85, 1), (3, 88, .5), (3.5, 93, .5)],
    [(0, 90, 1), (1, 86, .5), (1.5, 90, .5), (2, 93, 1.5), (3.5, 90, .5)],
    [(0, 86, 1.5), (1.5, 88, .5), (2, 85, 1), (3, 81, 1)],
]
INTRO_BELLS = {0: [(2, 93, .5), (2.5, 90, .5)], 2: [(2, 91, .5), (2.5, 86, .5)]}   # 钟琴在引子里点两下
PICKUP = [(2, 74, S), (2.5, 76, S), (3, 78, S), (3.5, 76, S)]   # 尾句最后一小节：D E F♯ E → 回到开头的 F♯


def build(seed=7):
    s = Song(100, seed=seed)
    mar = s.track('marimba', 12, 0, volume=96, pan=60, reverb=58)
    fl = s.track('flute', 73, 1, volume=74, pan=78, reverb=80)
    gl = s.track('glock', 9, 2, volume=52, pan=84, reverb=90)
    cel = s.track('celesta', 8, 3, volume=70, pan=70, reverb=84)
    pz = s.track('pizz', 45, 4, volume=80, pan=44, reverb=60)
    gt = s.track('gt', 24, 5, volume=74, pan=36, reverb=50)
    pad = s.track('pad', 89, 6, volume=38, pan=64, reverb=100)
    bs = s.track('bass', 32, 7, volume=80, pan=64, reverb=26)
    s.tracks['dr'] = dict(program=0, ch=9, vol=44, pan=70, rev=30, cho=0, notes=[])
    form = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A), ('turn', TURN)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'intro': 64, 'A': 60, 'A2': 62, 'B': 64, 'A3': 66, 'turn': 64}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 55, 72); prev = v; bn = bass_note(sym, 38)
                # 尼龙吉他：八分音符跳音分解（低音—和弦音往返），B 段改成反拍扫弦，更有弹性
                if sec == 'B':
                    for k in range(int(L)):
                        for m, x in enumerate(v): s.note(gt, t0 + k + .5 + m * .02, x, .3, dyn - 10)
                else:
                    shape = [bn + 12, v[2], v[1], v[-1], v[0] + 12, v[2], v[1], v[-1]]
                    for k in range(int(L / .5)): s.note(gt, t0 + k * .5, shape[k % 8], .32, dyn - 8 - (6 if k % 2 else 0))
                # 低音：A 系列拨奏根音 + 五度（短），B 段四分音符走动，引子 / 尾句只在第 1、3 拍
                if sec == 'B':
                    walk = [bn, bn + 7 if bn + 7 < 50 else bn - 5, bn + 12 if bn + 12 < 55 else bn, bn + 7 if bn + 7 < 50 else bn - 5]
                    for k in range(int(L)): s.note(bs, t0 + k, walk[k % 4], .5, dyn + 8 - (4 if k % 2 else 0))
                else:
                    for k in range(0, int(L), 2): s.note(bs, t0 + k, bn if k == 0 else (bn + 7 if bn + 7 < 50 else bn - 5), .6, dyn + 10)
                for x in v[:3]: s.note(pad, t0, x, L, dyn - 24, human=False)
                # 引子 / 尾句：马林巴在反拍轻敲和弦（接缝两边的音量和中段接近，听起来也更「醒着」）
                if sec in ('intro', 'turn'):
                    for k in range(int(L)):
                        for x in v[1:]: s.note(mar, t0 + k + .5, x + 12, .3, dyn - 4)
            # 沙锤：A'、B、A'' 十六分音符，重音在反拍（很轻）
            if sec in ('A2', 'B', 'A3'):
                for k in range(16): s.note('dr', b0 + k * .25, 70, .1, dyn - 26 + (8 if k % 4 == 2 else 0))
            if sec == 'turn' and i == len(prog) - 1: put(s, mar, bar, [PICKUP], vel=dyn + 14)
            bar += 1
        b = bar - len(prog)
        if sec == 'intro':
            for k, notes in INTRO_BELLS.items(): put(s, gl, b + k, [notes], vel=dyn + 4)
        if sec == 'A': put(s, mar, b, MEL_A, vel=dyn + 28)
        if sec == 'A2': put(s, fl, b, MEL_A2, vel=dyn + 22); put(s, gl, b, MEL_A2, vel=dyn - 2, shift=12)
        if sec == 'B': put(s, cel, b, MEL_B, vel=dyn + 18); put(s, pz, b, MEL_B, vel=dyn + 10, shift=-12)
        if sec == 'A3':
            put(s, mar, b, MEL_A, vel=dyn + 26)
            put(s, fl, b, [[(bt, scale_third_below(p, DMAJ), d) for bt, p, d in bar_] for bar_ in MEL_A], vel=dyn + 12)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'morning_hand.ogg', bars, loop=True, lufs=-20)))
