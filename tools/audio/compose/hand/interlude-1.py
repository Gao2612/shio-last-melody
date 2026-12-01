"""插曲 I-1「便利店的门铃」手写版：第一章，商店街的午后。俏皮的 lo-fi 小品，把门铃的「叮—咚」做成旋律和节奏。
E 大调，128 BPM（src/data.js 不变），40 小节 + 余音（约 1:17）。
核心动机：门铃的下行大三度 B→G♯（叮—咚），旋律从 data.js 的动机 E G♯ B E B G♯ C♯ B 展开（八音盒先唱）。
段落起始小节：1 数拍（边击 + 门铃）→ 3 A（八音盒旋律、电钢琴切分和弦、拨奏感的贝斯、lo-fi 鼓）→ 11 A'（钟琴高八度、电钢琴下方长音对位、
门铃每两小节响一次、拍手进来，最后两小节转折）→ 21 B（转到下属方向，电钢琴唱旋律、闷音吉他八分音符、到全曲最高点 G♯6）→
29 A''（八音盒 + 钢片琴下方和声、全部乐器）→ 39 尾声（门铃两下、E 大三和弦收住，干净结束）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put, scale_third_below


def harm_below(mel, prog, scale):
    """钢片琴下方和声：强拍与长音取旋律下方 3–9 个半音内最近的和弦音，其余用音阶三度。"""
    out = []
    for i, bar in enumerate(mel):
        cs = prog[i % len(prog)]; row = []
        for bt, p, d in bar:
            j = min(int(bt // (4 / len(cs))), len(cs) - 1); r, iv, _ = chord(cs[j]); pcs = {(r + x) % 12 for x in iv}
            strong = abs(bt - round(bt)) < 1e-6 and int(round(bt)) % 2 == 0
            q = next((p - k for k in range(3, 10) if (p - k) % 12 in pcs), None) if (strong or d >= 1) else None
            row.append((bt, q if q is not None else scale_third_below(p, scale), d))
        out.append(row)
    return out

EMAJ = [4, 6, 8, 9, 11, 1, 3]
COUNT = [['E'], ['E']]
A = [['E'], ['C#m7'], ['A'], ['B7'], ['E'], ['G#m7'], ['F#m7'], ['B7']]
A2 = A + [['C#m7'], ['B7sus4', 'B7']]
B = [['A'], ['B'], ['G#m7'], ['C#m7'], ['F#m7'], ['B7'], ['Emaj7'], ['B7sus4', 'B7']]
A3 = A + [['A'], ['B7']]
END = [['E'], ['E']]

MEL_A = [   # 八音盒
    [(0, 76, .5), (.5, 80, .5), (1, 83, .5), (1.5, 88, .5), (2, 83, 1), (3, 80, .5), (3.5, 81, .5)],
    [(0, 80, 1.5), (1.5, 76, .5), (2, 73, 1), (3, 71, 1)],
    [(0, 73, .5), (.5, 76, .5), (1, 81, .5), (1.5, 85, .5), (2, 81, 1.5), (3.5, 80, .5)],
    [(0, 78, 2), (2, 75, 1), (3, 71, 1)],
    [(0, 80, .5), (.5, 83, .5), (1, 88, .5), (1.5, 92, .5), (2, 88, 1), (3, 83, 1)],
    [(0, 87, 1.5), (1.5, 83, .5), (2, 80, 1), (3, 78, 1)],
    [(0, 81, 1), (1, 85, 1), (2, 88, 1), (3, 85, .5), (3.5, 83, .5)],
    [(0, 83, 1.5), (1.5, 81, .5), (2, 78, 2)],
]
TURN_A2 = [[(0, 80, 2), (2, 76, 2)], [(0, 76, 2), (2, 75, 2)]]
EP_COUNTER = [   # A' 电钢琴下方长音对位（和弦音）
    [(0, 68, 4)], [(0, 68, 2), (2, 64, 2)], [(0, 69, 4)], [(0, 66, 2), (2, 63, 2)],
    [(0, 68, 4)], [(0, 66, 2), (2, 63, 2)], [(0, 69, 2), (2, 66, 2)], [(0, 66, 4)],
    [(0, 64, 4)], [(0, 64, 2), (2, 63, 2)],
]
MEL_B = [   # 电钢琴旋律
    [(0, 81, 1.5), (1.5, 80, .5), (2, 76, 1), (3, 73, 1)],
    [(0, 75, 1.5), (1.5, 78, .5), (2, 83, 2)],
    [(0, 80, 1), (1, 83, 1), (2, 87, 1.5), (3.5, 85, .5)],
    [(0, 85, 2), (2, 80, 1), (3, 76, 1)],
    [(0, 81, 1), (1, 85, 1), (2, 88, 1.5), (3.5, 90, .5)],
    [(0, 87, 2), (2, 90, 1), (3, 93, 1)],
    [(0, 92, 2), (2, 87, 2)],                       # 全曲最高点 G♯6
    [(0, 88, 2), (2, 87, 1), (3, 83, 1)],
]
TURN_A3 = [[(0, 81, 2), (2, 76, 2)], [(0, 78, 2), (2, 83, 2)]]
DING = [(0, 83, 1.2), (1, 80, 2)]   # 门铃：B → G♯


def build(seed=11):
    s = Song(128, seed=seed)
    box = s.track('musicbox', 10, 0, volume=92, pan=58, reverb=70)
    cel = s.track('celesta', 8, 1, volume=70, pan=74, reverb=80)
    gl = s.track('glock', 9, 2, volume=58, pan=82, reverb=86)
    ep = s.track('ep', 4, 3, volume=76, pan=50, reverb=60)
    gt = s.track('mutegt', 28, 4, volume=62, pan=36, reverb=40)
    bell = s.track('bell', 14, 5, volume=70, pan=70, reverb=96)
    bs = s.track('bass', 33, 6, volume=86, pan=64, reverb=24)
    s.tracks['dr'] = dict(program=0, ch=9, vol=70, pan=64, rev=24, cho=0, notes=[])
    form = [('count', COUNT), ('A', A), ('A2', A2), ('B', B), ('A3', A3), ('end', END)]
    bar = 0; prev = None
    for sec, prog in form:
        dyn = {'count': 60, 'A': 62, 'A2': 64, 'B': 66, 'A3': 68, 'end': 62}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 56, 72); prev = v; bn = bass_note(sym, 40)
                if sec == 'count': continue
                if sec == 'end':
                    if i == 1 and j == 0:
                        for x in v: s.note(ep, t0, x, 3.5, dyn)
                        s.note(bs, t0, bn, 3.5, dyn + 8)
                    continue
                # 电钢琴：切分和弦（1 拍、2 拍后半、4 拍后半）
                for k, off in enumerate((0, 1.5, 3.5)):
                    if off < L:
                        for x in v: s.note(ep, t0 + off, x, .45 if k else .9, dyn - (6 if k else 2))
                # 贝斯：根音 + 八度弹跳，B 段走动
                if sec == 'B':
                    walk = [bn, bn + 7, bn + 12, bn + 7]
                    for k in range(int(L)): s.note(bs, t0 + k, walk[k % 4], .6, dyn + 10 - (4 if k % 2 else 0))
                else:
                    for k, (off, p) in enumerate(((0, bn), (1.5, bn + 12), (2, bn + 7), (3.5, bn))):
                        if off < L: s.note(bs, t0 + off, p, .4, dyn + 10 - (5 if k % 2 else 0))
                if sec == 'B':   # 闷音吉他八分音符
                    for k in range(int(L / .5)): s.note(gt, t0 + k * .5, v[k % len(v)], .3, dyn - 10 - (5 if k % 2 else 0))
            # 鼓：lo-fi，踩镲八分音符；A' 起加拍手
            if sec == 'count':
                for k in range(4): s.note('dr', b0 + k, 37, .2, 74 if k == 0 else 60)
            elif sec != 'end':
                for k in range(8): s.note('dr', b0 + k * .5, 42, .1, dyn - 16 + (8 if k % 2 == 0 else 0))
                s.note('dr', b0, 36, .2, dyn + 10); s.note('dr', b0 + 2.5, 36, .2, dyn); s.note('dr', b0 + 1, 38, .2, dyn - 4); s.note('dr', b0 + 3, 38, .2, dyn - 2)
                if sec in ('A2', 'A3'): s.note('dr', b0 + 3, 39, .2, dyn - 8)
            # 门铃：数拍第 2 小节、A' 每两小节第 3 拍、B 开头、A'' 开头
            if (sec == 'count' and i == 1) or (sec == 'A2' and i % 2 == 1) or (sec in ('B', 'A3') and i == 0):
                put(s, bell, bar, [[(2 + bt, p, d) for bt, p, d in DING]], vel=dyn + 6)
            bar += 1
        b = bar - len(prog)
        if sec == 'A': put(s, box, b, MEL_A, vel=dyn + 26)
        if sec == 'A2':
            put(s, gl, b, MEL_A + TURN_A2, vel=dyn + 10, shift=12); put(s, box, b, MEL_A + TURN_A2, vel=dyn + 18)
            put(s, ep, b, EP_COUNTER, vel=dyn + 2)
        if sec == 'B': put(s, ep, b, MEL_B, vel=dyn + 22)
        if sec == 'A3':
            put(s, box, b, MEL_A + TURN_A3, vel=dyn + 24)
            put(s, cel, b, harm_below(MEL_A + TURN_A3, A3, EMAJ), vel=dyn + 10)
        if sec == 'end':
            put(s, bell, b, [[(bt, p, d) for bt, p, d in DING] + [(2 + bt, p, d) for bt, p, d in DING]], vel=dyn + 10)
            put(s, box, b + 1, [[(0, 88, 3.5)]], vel=dyn + 16)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'interlude-1_hand.ogg', bars, loop=False, lufs=-14)))
