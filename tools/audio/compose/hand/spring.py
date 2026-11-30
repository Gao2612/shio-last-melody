"""BGM「spring」手写版：Happy End 的春天海边、Happy End 之后的标题。明亮但轻，像重新开始。G 大调，96 BPM，没有鼓，40 小节无缝循环。
核心动机：序章的「两个音」——上行纯四度 D→G（A 段第 1 小节），第 5 小节移到 E→A；A' 长笛把它倒过来（G→D），B 段钢琴用它应答弦乐；
全曲最高点 G6 放在 A'' 第 7 小节（小提琴）。
引子 4（竖琴八分音符分解、弦乐铺底、钟琴点两下）→ A 8 钢琴旋律、钢琴左手分解 → A' 8 长笛 + 钟琴，钢琴改成四分音符和弦 →
B 8 转到下属方向，小提琴长音旋律（大提琴低八度）、竖琴分解、钢琴「两个音」应答、低音全音符 → A'' 8 钢琴旋律 + 小提琴高声部、低音四分音符走动 →
尾句 4（竖琴、钢琴经过句接回开头）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put

INTRO = [['Cmaj7'], ['D'], ['Em7'], ['D7sus4', 'D']]
A = [['G'], ['D/F#'], ['Em7'], ['Cmaj7'], ['Am7'], ['D'], ['G/B'], ['C', 'D']]
B = [['Cmaj7'], ['D'], ['Bm7'], ['Em7'], ['Am7'], ['D'], ['Gmaj7'], ['Am7', 'D7sus4']]
TURN = [['Cmaj7'], ['D'], ['Em7'], ['D7sus4']]

MEL_A = [   # 钢琴
    [(0, 74, .5), (.5, 79, 1.5), (2, 71, 1), (3, 74, 1)],                 # D↗G（两个音）B D
    [(0, 78, 2), (2, 74, 1), (3, 76, .5), (3.5, 78, .5)],
    [(0, 79, 1.5), (1.5, 78, .5), (2, 76, 1), (3, 74, 1)],
    [(0, 76, 2), (2, 72, 1), (3, 71, 1)],                                 # 问句停在 B
    [(0, 76, .5), (.5, 81, 1.5), (2, 79, 1), (3, 76, 1)],                 # E↗A（动机移位）
    [(0, 78, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 81, 1)],
    [(0, 83, 1.5), (1.5, 81, .5), (2, 79, 1), (3, 74, 1)],                # 这一段的高点 B5
    [(0, 76, 1), (1, 72, 1), (2, 74, 1), (3, 78, 1)],                     # 半终止，接回 G
]
MEL_A2 = [  # 长笛（钟琴高八度点缀）：动机倒影，节奏放宽
    [(0, 79, 1), (1, 74, 1), (2, 83, 1.5), (3.5, 81, .5)],                # G↘D
    [(0, 81, 1.5), (1.5, 78, .5), (2, 74, 2)],
    [(0, 76, 1), (1, 79, 1), (2, 83, 1), (3, 86, 1)],
    [(0, 84, 2), (2, 83, 1), (3, 79, 1)],
    [(0, 81, 1), (1, 76, 1), (2, 84, 1.5), (3.5, 83, .5)],
    [(0, 81, 2), (2, 78, 1), (3, 74, 1)],
    [(0, 79, .5), (.5, 83, .5), (1, 86, 1), (2, 83, 1.5), (3.5, 81, .5)],
    [(0, 79, 1), (1, 76, 1), (2, 78, 2)],
]
MEL_B = [   # 小提琴长音（大提琴低八度跟着）
    [(0, 88, 2), (2, 84, 2)],
    [(0, 86, 3), (3, 81, 1)],
    [(0, 83, 2), (2, 86, 2)],
    [(0, 88, 3), (3, 86, 1)],
    [(0, 84, 2), (2, 88, 2)],
    [(0, 90, 2), (2, 86, 2)],
    [(0, 91, 2), (2, 90, 2)],
    [(0, 88, 2), (2, 86, 2)],
]
ANSWER_B = {1: [(1, 69, .5), (1.5, 74, 1.5)], 3: [(1, 71, .5), (1.5, 76, 1.5)], 5: [(1, 69, .5), (1.5, 74, 1.5)]}   # 钢琴「两个音」应答
VLN_A3 = [  # A'' 小提琴高声部（MEL_A2 高八度的轮廓，第 7 小节到全曲最高点 G6）
    [(0, 86, 2), (2, 83, 2)],
    [(0, 86, 2), (2, 81, 2)],
    [(0, 83, 2), (2, 88, 2)],
    [(0, 88, 2), (2, 84, 2)],
    [(0, 88, 2), (2, 84, 2)],
    [(0, 86, 2), (2, 90, 2)],
    [(0, 86, 1), (1, 88, .5), (1.5, 86, .5), (2, 91, 1.5), (3.5, 88, .5)],   # 全曲最高点 G6（E 是短经过音）
    [(0, 88, 2), (2, 86, 2)],
]
INTRO_BELLS = {0: [(2, 88, .5), (2.5, 91, .5)], 2: [(2, 88, .5), (2.5, 86, .5)]}
PICKUP = [(2, 69, .5), (2.5, 71, .5), (3, 72, .5), (3.5, 73, .5)]   # 尾句最后一小节：A B C C# → 回到开头的 D


def build(seed=21):
    s = Song(96, seed=seed)
    pno = s.track('pno', 0, 0, volume=92, pan=58, reverb=78)
    pl = s.track('pnoL', 0, 1, volume=74, pan=54, reverb=78)
    fl = s.track('flute', 73, 2, volume=74, pan=76, reverb=86)
    gl = s.track('glock', 9, 3, volume=50, pan=84, reverb=92)
    vn = s.track('violin', 40, 4, volume=72, pan=74, reverb=96)
    vc = s.track('cello', 42, 5, volume=66, pan=46, reverb=90)
    hp = s.track('harp', 46, 6, volume=70, pan=40, reverb=86)
    st = s.track('str', 48, 7, volume=50, pan=64, reverb=100)
    bs = s.track('bass', 32, 8, volume=74, pan=64, reverb=36)
    form = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A), ('turn', TURN)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'intro': 54, 'A': 56, 'A2': 58, 'B': 60, 'A3': 64, 'turn': 54}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 55, 72); prev = v; bn = bass_note(sym, 38)
                # 伴奏：A / A'' 钢琴左手八分音符分解（低音—五度—十度往返）；A' 改成四分音符和弦；B / 引子 / 尾句交给竖琴
                if sec in ('A', 'A3'):
                    shape = [bn + 12, v[1], v[2], v[-1], v[2], v[1], bn + 19, v[1]]
                    for k in range(int(L / .5)): s.note(pl, t0 + k * .5, shape[k % 8], .55, dyn - 6 - (5 if k % 2 else 0))
                elif sec == 'A2':
                    for k in range(int(L)):
                        for x in v[1:]: s.note(pl, t0 + k, x, .8, dyn - 10 - (4 if k % 2 else 0))
                else:
                    arp = [bn + 12, v[0], v[1], v[2], v[-1] + 12, v[2], v[1], v[0]]
                    for k in range(int(L / .5)): s.note(hp, t0 + k * .5, arp[k % 8], 1.2, dyn - 8 - (4 if k % 2 else 0))
                if sec == 'A3':
                    arp = [v[-1] + 12, v[2] + 12, v[1] + 12, v[2] + 12]
                    for k in range(int(L)): s.note(hp, t0 + k + .5, arp[k % 4], 1, dyn - 18)
                # 低音：A 系列半音符根音 + 五度；B 段全音符；A'' 四分音符走动；引子 / 尾句只在第 1 拍
                if sec in ('A', 'A2') and L == 4:
                    s.note(bs, t0, bn, 1.8, dyn + 8); s.note(bs, t0 + 2, bn + 7 if bn + 7 < 50 else bn - 5, 1.8, dyn + 2)
                elif sec == 'A3':
                    walk = [bn, bn + 7 if bn + 7 < 50 else bn - 5, bn + 12 if bn + 12 < 55 else bn, bn + 7 if bn + 7 < 50 else bn - 5]
                    for k in range(int(L)): s.note(bs, t0 + k, walk[k % 4], .8, dyn + 6 - (4 if k % 2 else 0))
                else: s.note(bs, t0, bn, L - .1, dyn + 6)
                for x in v[:3]: s.note(st, t0, x, L, dyn - 18 - (6 if sec == 'A' else 0), human=False)
            if sec == 'turn' and i == len(prog) - 1: put(s, pno, bar, [PICKUP], vel=dyn + 12)
            bar += 1
        b = bar - len(prog)
        if sec == 'intro':
            for k, notes in INTRO_BELLS.items(): put(s, gl, b + k, [notes], vel=dyn + 4)
        if sec == 'A': put(s, pno, b, MEL_A, vel=dyn + 26)
        if sec == 'A2': put(s, fl, b, MEL_A2, vel=dyn + 20); put(s, gl, b, MEL_A2, vel=dyn - 6, shift=12)
        if sec == 'B':
            put(s, vn, b, MEL_B, vel=dyn + 14, shift=-12); put(s, vc, b, MEL_B, vel=dyn + 4, shift=-24)
            for k, notes in ANSWER_B.items(): put(s, pno, b + k, [notes], vel=dyn + 14)
        if sec == 'A3':
            put(s, pno, b, MEL_A, vel=dyn + 24); put(s, vn, b, VLN_A3, vel=dyn + 8)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'spring_hand.ogg', bars, loop=True, lufs=-20)))
