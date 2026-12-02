"""手写版共用：和弦排列、按小节写入音符、交付检查。旋律、对位、伴奏型都在各曲的脚本里逐音写。"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from lib import Song, chord, render  # noqa: F401


def voicing(pcs, prev, lo=52, hi=70, n=4):
    cands = []
    for base in range(lo, hi + 1):
        if base % 12 != pcs[0] % 12: continue
        notes = sorted({base + (p - pcs[0]) % 12 for p in pcs})
        for inv in range(len(notes)):
            v = sorted(notes[inv:] + [x + 12 for x in notes[:inv]])
            if v[0] >= lo and v[-1] <= hi + 10: cands.append(v[:n])
    if not prev: return min(cands, key=lambda v: abs(sum(v) / len(v) - (lo + hi) / 2))
    return min(cands, key=lambda v: sum(min(abs(a - b) for b in prev) for a in v))


def bass_note(sym, lo=31):
    b = chord(sym)[2]; return lo + (b - lo) % 12


def put(s, tr, bar0, bars, bpb=4, vel=80, shift=0):
    """bars：每小节一个 [(拍, 音高, 时值)]；音高 None 表示休止"""
    for i, bar in enumerate(bars):
        for bt, p, d in bar:
            if p is not None: s.note(tr, (bar0 + i) * bpb + bt, p + shift, d, vel)


def scale_third_below(p, scale):
    pc = p % 12
    if pc not in scale: return p - 3
    i = scale.index(pc); q = scale[(i - 2) % 7]; return p - ((pc - q) % 12)


def harm_below(mel, prog, scale):
    """下方和声：强拍与长音取旋律下方 3–9 个半音内最近的和弦音，其余用音阶三度。"""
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
