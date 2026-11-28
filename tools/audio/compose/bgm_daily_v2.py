"""剧情 BGM「daily」第 2 版：比第 1 版更有变化（先生：第 1 版太单调）。
B♭ 大调，88 BPM，40 小节无缝循环（约 109 秒）：
  引子 4 → A 8（钢琴旋律）→ A' 8（长笛接旋律，钢琴分解和弦回应）→ B 8（半拍感，弦乐唱、借用和弦 E♭m6 带一点怀旧）→ A'' 8（钢琴 + 长笛和声 + 钟琴）→ 尾句 4（收回，接回引子）
和声比第 1 版丰富：副属和弦（D7、G7）、经过减七（Edim7）、借用和弦（Fm7 B♭7、E♭m6）；鼓用刷子组，轻摇摆；段落之间有过门。
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__)); from lib import Song, chord, render

A = [['Bbmaj7'], ['Am7b5', 'D7'], ['Gm7'], ['Fm7', 'Bb7'], ['Ebmaj7'], ['Edim7'], ['Bb/F', 'G7'], ['Cm7', 'F7']]
A_END = A[:7] + [['Cm7', 'F7sus4']]
B = [['Ebmaj7'], ['D7'], ['Gm7'], ['Gm7/F'], ['Ebmaj7'], ['Ebm6'], ['Bb/F'], ['Cm7', 'F7']]
INTRO = [['Ebmaj7'], ['Dm7'], ['Cm7'], ['F7sus4', 'F7']]
TURN = [['Ebmaj7'], ['Dm7'], ['Gm7', 'C7'], ['Cm7', 'F7sus4']]
FORM = [('intro', INTRO), ('A', A), ('A2', A), ('B', B), ('A3', A_END), ('turn', TURN)]

MEL = [  # A 段旋律（小节内拍, 音高, 时值）
  [(0, 65, .5), (.5, 70, 1), (1.5, 72, .5), (2, 74, 1.5), (3.5, 77, .5)],
  [(0, 75, 1), (1, 74, .5), (1.5, 72, .5), (2, 72, .5), (2.5, 69, .5), (3, 66, 1)],
  [(0, 67, 1.5), (1.5, 70, .5), (2, 74, 1), (3, 72, .5), (3.5, 70, .5)],
  [(0, 72, 1), (1, 68, 1), (2, 74, 1), (3, 68, .5), (3.5, 65, .5)],
  [(0, 67, .5), (.5, 70, .5), (1, 75, 1), (2, 74, .5), (2.5, 70, .5), (3, 79, 1)],
  [(0, 73, 1), (1, 70, 1), (2, 67, 1), (3, 64, 1)],
  [(0, 65, .5), (.5, 70, .5), (1, 74, 1), (2, 71, .5), (2.5, 74, .5), (3, 77, 1)],
  [(0, 75, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 69, 1)],
]
MEL_B = [[(0, 79, 2), (2, 77, 1), (3, 75, 1)], [(0, 78, 2), (2, 81, 1), (3, 78, 1)], [(0, 79, 3), (3, 74, 1)], [(0, 77, 2), (2, 74, 1), (3, 70, 1)],
         [(0, 75, 2), (2, 79, 2)], [(0, 78, 2), (2, 77, 1), (3, 75, 1)], [(0, 74, 2), (2, 77, 2)], [(0, 75, 2), (2, 72, 1), (3, 69, 1)]]


SCALE = [10, 0, 2, 3, 5, 7, 9]   # B♭ 大调


def third_below(p):
    """音阶内下方三度；不在音阶里的音（如 F♯、B、E、D♭）用小三度"""
    pc = p % 12
    if pc not in SCALE: return p - 3
    i = SCALE.index(pc); q = SCALE[(i - 2) % 7]
    return p - ((pc - q) % 12)


def vary(bar, k):
    """A' 的旋律变化：长笛版本，部分音提前半拍（切分）、句尾加一个上方邻音"""
    out = []
    for i, (b, p, d) in enumerate(bar):
        if k % 2 and i == 1 and b >= .5: b -= .5; d += .5
        out.append((b, p, d))
    if k in (3, 7): out.append((3.5, out[-1][1] + 2, .5)); out[-2] = (out[-2][0], out[-2][1], .5)
    return out


def voicing(pcs, prev, lo=53, hi=70):
    cands = []
    for base in range(lo, hi + 1):
        if base % 12 != pcs[0] % 12: continue
        notes = sorted({base + (p - pcs[0]) % 12 for p in pcs})
        for inv in range(len(notes)):
            v = sorted(notes[inv:] + [n + 12 for n in notes[:inv]])
            if v[0] >= lo and v[-1] <= hi + 9: cands.append(v[:4])
    if not prev: return min(cands, key=lambda v: abs(sum(v) / len(v) - 62))
    return min(cands, key=lambda v: sum(min(abs(a - b) for b in prev) for a in v))


def build(seed=11):
    s = Song(88, seed=seed)
    pno = s.track('piano', 0, 0, volume=96, pan=56, reverb=72)
    ep = s.track('ep', 4, 1, volume=74, pan=70, reverb=70, chorus=50)
    bs = s.track('bass', 32, 2, volume=92, pan=64, reverb=25)      # 原声贝斯，更温暖
    fl = s.track('flute', 73, 3, volume=78, pan=82, reverb=85)
    st = s.track('str', 49, 4, volume=78, pan=44, reverb=100)
    gt = s.track('gt', 25, 5, volume=60, pan=34, reverb=55)
    gl = s.track('glock', 9, 6, volume=56, pan=90, reverb=100)
    cel = s.track('cel', 8, 7, volume=62, pan=76, reverb=95)
    s.tracks['dr'] = dict(program=40, ch=9, vol=72, pan=64, rev=45, cho=0, notes=[])   # 刷子鼓组
    swing = lambda b: b + (.06 if abs(b * 2 % 2 - 1) < 1e-6 else 0)                      # 后半拍略微晚一点（轻摇摆）
    bar = 0; prev = None
    for sec, prog in FORM:
        dyn = {'intro': 54, 'A': 56, 'A2': 62, 'B': 58, 'A3': 68, 'turn': 56}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4; n2 = len(cs) == 2; last = i == len(prog) - 1
            for j, sym in enumerate(cs):
                root, iv, bass = chord(sym); pcs = [(root + x) % 12 for x in iv]
                t0, ln = b0 + j * 2, (2 if n2 else 4)
                v = voicing(pcs, prev); prev = v
                # 电钢琴伴奏型：各段不同
                if sec in ('intro', 'turn', 'B'):
                    for n in v: s.note(ep, t0, n, ln - .05, dyn - 6)
                elif sec == 'A':
                    pat = [(0, 1.3), (1.5, .9), (3, .8)] if not n2 else [(0, 1.3)]
                    for at, d in pat:
                        for n in v: s.note(ep, swing(t0 + at), n, d, dyn - (0 if at == 0 else 10))
                else:
                    pat = [(0, .9), (2.5, 1.2)] if not n2 else [(0, .9), (1.5, .4)]
                    for at, d in pat:
                        for n in v[1:]: s.note(ep, swing(t0 + at), n, d, dyn - 12)
                # 钢琴：A' 与 A'' 左右手分解和弦回应旋律；A 段只在句尾补一个和弦
                if sec in ('A2', 'A3'):
                    arp = [v[0] - 12, v[1], v[2], v[-1] + 12 if sec == 'A3' else v[-1], v[2], v[1]]
                    for k in range(int(ln * 2)): s.note(pno, swing(t0 + k * .5), arp[k % len(arp)], .45, dyn - 16 - (4 if k % 2 else 0))
                # 贝斯：根音 + 五度 + 接近音（到下一个和弦的半音或全音）
                br = 33 + (bass - 33) % 12; nxt = prog[(i + 1) % len(prog)][0]; nr = 33 + (chord(nxt)[2] - 33) % 12
                if sec == 'B':
                    s.note(bs, t0, br, ln - .2, dyn + 14)
                    if not n2: s.note(bs, t0 + 2.5, br + 7 if br + 7 < 52 else br - 5, 1.3, dyn + 4)
                elif sec in ('intro', 'turn'):
                    s.note(bs, t0, br, ln - .1, dyn + 14)
                else:
                    s.note(bs, t0, br, .9, dyn + 18)
                    if not n2:
                        s.note(bs, swing(t0 + 1.5), br + 7 if br + 7 < 52 else br - 5, .5, dyn + 8)
                        s.note(bs, t0 + 2, br + 7 if br + 7 < 52 else br - 5, .9, dyn + 10)
                        s.note(bs, t0 + 3, br + 4 if 4 in [(x) % 12 for x in iv] else br + 3, .5, dyn + 6)
                        s.note(bs, swing(t0 + 3.5), nr + (1 if (nr - br) % 12 > 6 else -1) if j == len(cs) - 1 else br, .5, dyn + 6)
                    else: s.note(bs, swing(t0 + 1.5), br + 7 if br + 7 < 52 else br - 5, .5, dyn + 6)
                # 木吉他：A' 起在 2、4 拍轻扫；B 段分解
                if sec in ('A2', 'A3'):
                    for at in ((1, 3) if not n2 else (1,)):
                        for k, n in enumerate(v): s.note(gt, t0 + at + k * .02, n, .35, dyn - 14)
                if sec == 'B':
                    arp = [v[0] - 12, v[2], v[1] + 12, v[2]]
                    for k in range(int(ln * 2)): s.note(gt, t0 + k * .5, arp[k % 4], .5, dyn - 12)
                # 钢片琴：引子与尾句的分解和弦（点缀）
                if sec in ('intro', 'turn'):
                    up = [v[0] + 12, v[1] + 12, v[2] + 12, v[-1] + 12]
                    for k in range(int(ln * 2)): s.note(cel, t0 + k * .5, up[[0, 1, 2, 3, 2, 1, 2, 3][k % 8]], .5, dyn - 6)
                # 弦乐铺底：A'' 与 B
                if sec in ('A3',):
                    for n in v[1:3]: s.note(st, t0, n, ln, dyn - 22, human=False)
            # 旋律
            if sec == 'A':
                for bt, p, d in MEL[i]: s.note(pno, b0 + bt, p, d, dyn + 22)
            if sec == 'A2':
                for bt, p, d in vary(MEL[i], i): s.note(fl, b0 + bt, p + 12 if p < 67 else p, d, dyn + 18)
            if sec == 'A3':
                for bt, p, d in MEL[i]:
                    s.note(pno, b0 + bt, p + 12, d, dyn + 18); s.note(fl, b0 + bt, third_below(p + 12), d, dyn)   # 长笛在下方三度（B♭ 大调音阶内）
                if i in (0, 4): s.note(gl, b0, MEL[i][1][1] + 12, 2, dyn - 2)
            if sec == 'B':
                for bt, p, d in MEL_B[i]: s.note(st, b0 + bt, p - 12, d, dyn + 14); s.note(st, b0 + bt, p - 24, d, dyn)
                if i % 2 == 1:   # 长笛回应
                    for k, p in enumerate((MEL_B[i][-1][1] - 5, MEL_B[i][-1][1] - 3, MEL_B[i][-1][1])): s.note(fl, b0 + 2.5 + k * .5, p, .5, dyn)
            # 鼓（刷子组）
            if sec in ('A', 'A2', 'A3'):
                for k in range(8): s.note('dr', swing(b0 + k * .5), 42, .2, dyn - 18 + (8 if k % 2 == 0 else 0))
                s.note('dr', b0, 36, .3, dyn + 4); s.note('dr', b0 + 2.5, 36, .3, dyn - 8)
                for k in (1, 3): s.note('dr', b0 + k, 38, .3, dyn - 2)
                if sec == 'A3' and i == 0: s.note('dr', b0, 49, 2, dyn - 10)
            if sec == 'B':
                s.note('dr', b0, 40, 4, dyn - 10)   # 刷子扫
                for k in (1, 3): s.note('dr', b0 + k, 37, .2, dyn - 16)
                s.note('dr', b0, 36, .3, dyn - 6)
            if last and sec in ('A', 'A2', 'B', 'A3'):   # 段尾过门
                for k, n in enumerate((38, 38, 47, 45)): s.note('dr', b0 + 2 + k * .5, n, .2, dyn - 8 + k * 3)
            bar += 1
    return s, bar


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'daily_v2.ogg'
    song, bars = build()
    print('%d bars, %.1f s' % (bars, render(song, out, bars, loop=True, lufs=-20)))
