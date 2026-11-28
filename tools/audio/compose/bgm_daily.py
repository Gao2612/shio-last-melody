"""剧情 BGM「daily」：平常的午后，有点暖、有点懒（docs/music/MUSIC_BRIEF.md）。B♭ 大调，84 BPM，32 小节无缝循环。
结构 A–A'–B–A''：电钢琴 + 贝斯起头，A' 加钢片琴旋律（两音动机 F→B♭）与沙锤，B 段弦乐唱长音、木吉他分解和弦，A'' 全部一起。
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__)); from lib import Song, chord, render

PROG_A = [['Bbmaj7'], ['Gm7'], ['Ebmaj7'], ['F7sus4'], ['Bbmaj7'], ['Dm7'], ['Ebmaj7'], ['Cm7', 'F7']]
PROG_B = [['Ebmaj7'], ['Dm7'], ['Cm7'], ['F7'], ['Gm7'], ['Dm7'], ['Ebmaj7'], ['F7sus4', 'F7']]
FORM = [('A', PROG_A), ('A2', PROG_A), ('B', PROG_B), ('A3', PROG_A)]

MEL = [  # (小节内拍, 音高, 时值) —— 8 小节一句
  [(0, 65, .5), (.5, 70, 1.5), (2.5, 72, .5), (3, 74, 1)],
  [(0, 74, 1.5), (1.5, 72, .5), (2, 70, 2)],
  [(.5, 67, .5), (1, 70, .5), (1.5, 72, 1), (2.5, 74, .5), (3, 75, 1)],
  [(0, 74, 3), (3, 72, 1)],
  [(0, 65, .5), (.5, 70, 1.5), (2.5, 74, .5), (3, 77, 1)],
  [(0, 77, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 69, 1)],
  [(0, 70, 1), (1, 72, .5), (1.5, 74, 1.5), (3, 72, 1)],
  [(0, 70, 2), (2, 69, 1), (3, 72, 1)],
]
STR_B = [(79, 2), (77, 2), (77, 2), (74, 2), (75, 4), (72, 2), (77, 2), (74, 4), (74, 2), (72, 2), (70, 4), (72, 2), (77, 2)]   # B 段弦乐长音（拍）


def voicing(pcs, prev, lo=55, hi=72):
    """在音域里找和上一个和弦最近的排列（简单的声部进行）"""
    cands = []
    for base in range(lo, hi + 1):
        if base % 12 != pcs[0] % 12: continue
        notes = sorted(base + (p - pcs[0]) % 12 + (12 if i and (p - pcs[0]) % 12 == 0 else 0) for i, p in enumerate(pcs))
        for inv in range(len(notes)):
            v = sorted(notes[inv:] + [n + 12 for n in notes[:inv]])
            if v[0] >= lo and v[-1] <= hi + 7: cands.append(v)
    if not prev: return min(cands, key=lambda v: abs(sum(v) / len(v) - 64))
    return min(cands, key=lambda v: sum(min(abs(a - b) for b in prev) for a in v))


def build(seed=7):
    s = Song(84, seed=seed)
    ep = s.track('ep', 4, 0, volume=92, pan=58, reverb=70, chorus=40)       # Electric Piano 1
    bs = s.track('bass', 33, 1, volume=88, pan=64, reverb=30)               # Fingered bass
    cel = s.track('cel', 8, 2, volume=82, pan=74, reverb=90)                # Celesta
    gt = s.track('gt', 24, 3, volume=70, pan=40, reverb=60)                 # Nylon guitar
    st = s.track('str', 48, 4, volume=70, pan=80, reverb=95)                # Strings
    pad = s.track('pad', 89, 5, volume=46, pan=64, reverb=100)              # Warm pad
    s.tracks['perc'] = dict(program=0, ch=9, vol=50, pan=70, rev=40, cho=0, notes=[])
    bar = 0; prev = None
    for sec, prog in FORM:
        for i, cs in enumerate(prog):
            b0 = bar * 4; half = len(cs) == 2
            for j, sym in enumerate(cs):
                root, iv, bass = chord(sym); pcs = [root + x for x in iv]
                t0, ln = b0 + j * 2, (2 if half else 4)
                v = voicing([p % 12 for p in pcs], prev); prev = v
                # 电钢琴：第 1 拍长和弦 + 第 2 拍后半拍的轻推（切分），留出旋律空间
                for n in v: s.note(ep, t0, n, ln - .1 if half else 1.4, 58 if sec == 'A' else 52)
                if not half:
                    for n in v[1:]: s.note(ep, t0 + 1.5, n, 1.2, 44)
                    for n in v[:3]: s.note(ep, t0 + 3, n, .9, 40)
                # 贝斯：根音 + 五度，小节末尾用经过音接到下一个和弦
                br = 34 + (bass - 34) % 12
                s.note(bs, t0, br, 1.5 if not half else 1.4, 76)
                if not half:
                    s.note(bs, t0 + 2, br + 7 if br + 7 <= 52 else br - 5, 1, 64)
                    s.note(bs, t0 + 3.5, br + (2 if i % 2 else -1), .5, 58)
                else: s.note(bs, t0 + 1.5, br + 7 if br + 7 <= 52 else br - 5, .5, 60)
                # 铺底：整段很轻的长音
                if sec in ('A', 'B', 'A3'):
                    for n in v[:3]: s.note(pad, t0, n - 12 if n > 64 else n, ln, 40, human=False)
                # 木吉他：B 与 A'' 八分音符分解和弦
                if sec in ('B', 'A3'):
                    arp = [v[0] - 12, v[1], v[2], v[-1], v[2], v[1], v[2], v[-1]]
                    for k in range(int(ln * 2)): s.note(gt, t0 + k * .5, arp[k % 8], .5, 50 if k % 2 else 58)
            # 旋律
            if sec in ('A2', 'A3'):
                for bt, p, d in MEL[i]: s.note(cel, b0 + bt, p + (12 if sec == 'A3' and i >= 4 else 0), d, 70)
            # 沙锤（八分）与边击（2、4 拍），都很轻
            if sec in ('A2', 'B', 'A3'):
                for k in range(8): s.note('perc', b0 + k * .5, 70, .2, 34 if k % 2 else 44)
                if sec != 'B':
                    for k in (1, 3): s.note('perc', b0 + k, 37, .2, 36)
            bar += 1
    # B 段弦乐
    t = 2 * 32
    for p, d in STR_B: s.note(st, t, p - 12, d, 60); t += d
    return s


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'daily.ogg'
    print('%.1f s' % render(build(), out, 32, loop=True, lufs=-20))
