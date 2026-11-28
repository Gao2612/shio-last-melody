"""BGM「dusk」手写版：黄昏的海，怀念、温柔（序章、第三章、终章的黄昏）。F 大调，76 BPM，40 小节无缝循环。
核心动机：序章的「两个音」——上行纯四度 C→F（A 段第 1 小节），第 5 小节变成 A→D，A' 双簧管把它拉长。
引子 4（尼龙吉他分解、铺底）→ A 8 钢琴 → A' 8 双簧管接旋律、竖琴分解、轻刷子鼓 → B 8 转到 D 小调，弦乐唱、钢琴用「两个音」应答 → A'' 8 钢琴 + 弦乐下方三度 → 尾句 4。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, scale_third_below

FMAJ = [5, 7, 9, 10, 0, 2, 4]
INTRO = [['Bbmaj7'], ['Am7'], ['Gm7'], ['C7sus4', 'C7']]
A = [['Fmaj7'], ['Am7'], ['Bbmaj7'], ['C7sus4', 'C7'], ['Dm7'], ['Am7'], ['Gm7'], ['Gm7', 'C7']]
B = [['Dm7'], ['Bbmaj7'], ['Gm7'], ['A7'], ['Dm7'], ['Bbmaj7'], ['Gm7'], ['C7sus4', 'C7']]
TURN = [['Bbmaj7'], ['Am7'], ['Gm7'], ['C7sus4']]

MEL_A = [
    [(0, 72, .5), (.5, 77, 1.5), (2, 76, 1), (3, 72, 1)],           # C↗F（两个音）E C
    [(0, 69, 2), (2, 72, 1), (3, 76, 1)],                            # A C E
    [(0, 77, 1.5), (1.5, 74, .5), (2, 70, 1), (3, 69, 1)],          # F D B♭ A
    [(0, 67, 2), (2, 70, 1), (3, 67, 1)],                            # G B♭ G（问句）
    [(0, 69, .5), (.5, 74, 1.5), (2, 72, 1), (3, 69, 1)],           # A↗D（动机移位）C A
    [(0, 76, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 76, 1)],          # E D C E
    [(0, 79, 1.5), (1.5, 77, .5), (2, 74, 1), (3, 70, 1)],          # 高点 G，落下
    [(0, 70, 1), (1, 69, .5), (1.5, 67, .5), (2, 64, 1), (3, 67, 1)],  # B♭ A G E G → 回 F
]
MEL_A2 = [  # 双簧管：把动机拉长、句尾收得更慢
    [(0, 72, 1), (1, 77, 2), (3, 76, 1)],
    [(0, 72, 1), (1, 69, 1), (2, 76, 2)],
    [(0, 77, 1), (1, 74, 1), (2, 70, 1), (3, 69, 1)],
    [(0, 65, 1), (1, 67, 1), (2, 70, 2)],
    [(0, 69, .5), (.5, 74, 2.5), (3, 72, 1)],
    [(0, 76, 2), (2, 72, 1), (3, 69, 1)],
    [(0, 79, 1), (1, 77, 1), (2, 74, 1), (3, 70, 1)],
    [(0, 70, 2), (2, 67, 2)],
]
MEL_B = [
    [(0, 77, 2), (2, 74, 1), (3, 72, 1)],
    [(0, 74, 3), (3, 77, 1)],
    [(0, 79, 2), (2, 77, 1), (3, 74, 1)],
    [(0, 76, 2), (2, 73, 2)],
    [(0, 74, 2), (2, 77, 2)],
    [(0, 81, 2), (2, 77, 1), (3, 74, 1)],
    [(0, 79, 2), (2, 74, 1), (3, 70, 1)],
    [(0, 72, 1.5), (1.5, 77, .5), (2, 76, 2)],
]
ANSWER_B = {1: [(1, 74, .5), (1.5, 79, 1.5)], 3: [(1, 76, .5), (1.5, 81, 1.5)], 5: [(1, 77, .5), (1.5, 82, 1.5)]}   # 钢琴用「两个音」（上行四度）应答


def build(seed=41):
    s = Song(76, seed=seed)
    pno = s.track('pno', 0, 0, volume=98, pan=60, reverb=78)
    ob = s.track('oboe', 68, 1, volume=78, pan=78, reverb=86)
    gt = s.track('gt', 24, 2, volume=74, pan=38, reverb=60)
    hp = s.track('harp', 46, 3, volume=62, pan=28, reverb=90)
    st = s.track('str', 49, 4, volume=76, pan=70, reverb=100)
    pad = s.track('pad', 89, 5, volume=46, pan=64, reverb=100)
    bs = s.track('bass', 32, 6, volume=84, pan=64, reverb=30)
    s.tracks['dr'] = dict(program=40, ch=9, vol=56, pan=64, rev=45, cho=0, notes=[])
    form = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A), ('turn', TURN)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'intro': 52, 'A': 56, 'A2': 60, 'B': 60, 'A3': 64, 'turn': 52}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 52, 69); prev = v; bn = bass_note(sym, 33)
                # 尼龙吉他：引子 / 尾句四分音符，其余八分音符分解（低音—三度—五度—七度往返）
                shape = [bn + 12, v[1], v[2], v[-1], v[2], v[1], v[0] + 12, v[2]]
                step = 1 if sec in ('intro', 'turn') else .5
                for k in range(int(L / step)): s.note(gt, t0 + k * step, shape[k % 8] if step == .5 else shape[[0, 2, 3, 2][k % 4]], step * 1.7, dyn - 8 - (4 if k % 2 else 0))
                # 竖琴：A' 与 A'' 十六分音符上行琶音，只在每小节第一拍
                if sec in ('A2', 'A3'):
                    for k, x in enumerate(sorted(v + [v[0] + 12])): s.note(hp, t0 + k * .25, x + 12, 1.2, dyn - 6)
                # 低音：根音 + 五度 + 接近音（A 段起），B 段半音符
                nxt = bass_note(prog[(i + 1) % len(prog)][0], 33) if j == len(cs) - 1 else bass_note(cs[j + 1], 33)
                if sec in ('intro', 'turn'): s.note(bs, t0, bn, L - .1, dyn + 12)
                elif L == 4:
                    s.note(bs, t0, bn, 1.5, dyn + 14); s.note(bs, t0 + 2, bn + 7 if bn + 7 < 50 else bn - 5, 1.4, dyn + 6)
                    if sec != 'B': s.note(bs, t0 + 3.5, nxt + (1 if (nxt - bn) % 12 > 6 else -1), .5, dyn + 4)
                else: s.note(bs, t0, bn, L - .1, dyn + 12)
                for x in v[:3]: s.note(pad, t0, x, L, dyn - 20, human=False)
            # 鼓：A'、A'' 半拍感（第 1 拍底鼓、第 3 拍刷子），B 段刷子扫，段尾轻过门
            if sec in ('A2', 'A3'):
                s.note('dr', b0, 36, .3, dyn); s.note('dr', b0 + 2, 38, .3, dyn - 4)
                for k in range(4): s.note('dr', b0 + k + .5, 42, .2, dyn - 20)
                if i == 7: [s.note('dr', b0 + 3 + k * .25, 38, .2, dyn - 10 + k * 3) for k in range(4)]
            if sec == 'B': s.note('dr', b0, 40, 4, dyn - 12)
            bar += 1
        b = bar - len(prog)
        if sec == 'A': put(s, pno, b, MEL_A, vel=dyn + 24)
        if sec == 'A2': put(s, ob, b, MEL_A2, vel=dyn + 20)
        if sec == 'B':
            put(s, st, b, MEL_B, vel=dyn + 16, shift=-12); put(s, st, b, MEL_B, vel=dyn + 2, shift=-24)
            for k, notes in ANSWER_B.items(): put(s, pno, b + k, [notes], vel=dyn + 8)
        if sec == 'A3':
            put(s, pno, b, MEL_A, vel=dyn + 24, shift=12 if False else 0)
            harm = [[(bt, scale_third_below(p, FMAJ), d) for bt, p, d in bar_] for bar_ in MEL_A]
            put(s, st, b, harm, vel=dyn + 2)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'dusk_hand.ogg', bars, loop=True, lufs=-20)))
