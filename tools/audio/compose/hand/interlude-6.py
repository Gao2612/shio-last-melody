"""插曲 I-6「后台的练习」手写版：终章，Live House 后台，上台前的热身。专注又有点紧张：鼓棒数拍、钢琴手指练习，然后乐队一起进来，带出序章的「两个音」。
C 大调，112 BPM（src/data.js 不变），33 小节 + 余音（约 1:15）。
核心动机：src/data.js 的 C D E G E D C A，和序章的「两个音」——上行纯四度 G→C（每次都落在 C 和弦的第 1 拍）。
段落起始小节（与 data.js bars:[1, 3, 17, 31] 对齐）：1 数拍（鼓棒互敲四下两遍）→ 3 A 手指练习（右手五指八分音符上行 / 下行，每两小节换一个和弦，像在热手；左手二分音符和弦；
第 15–16 小节第一次出现「两个音」的影子）→ 17 B 乐队进来（贝斯、轻鼓，钢琴唱动机，第 4→5、8→9、12→13 小节的交界处都是 G→C 的「两个音」，第 25 小节到最高点 C6）→
31 尾声（全体一个和弦后停下，钢琴独自把「两个音」轻轻再弹一次——第 32 小节的 G、第 33 小节的 C，下面垫一个很轻的 C 和弦——上台了）。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put

CMAJ = [0, 2, 4, 5, 7, 9, 11]
COUNT = [['C'], ['C']]
A = [['C'], ['C'], ['Dm'], ['Dm'], ['Em'], ['Em'], ['F'], ['F'], ['G'], ['G'], ['Am'], ['Am'], ['F'], ['G7']]
B = [['C'], ['Am7'], ['Fmaj7'], ['G'], ['C'], ['Am7'], ['Dm7'], ['G7'], ['Fmaj7'], ['Em7'], ['Dm7'], ['G7sus4', 'G7'], ['C'], ['G7']]
END = [['C'], ['G7sus4'], ['C']]


def finger(prog):
    """A 段手指练习：每两小节一组，先从和弦根音沿音阶上行到五度再回来，第二小节从五度下行到根音再回去。强拍都是和弦根音或五度。"""
    out = []
    for i, cs in enumerate(prog[:12]):
        r = chord(cs[0])[0]; base = 60 + r
        scale = [o * 12 + pc for o in range(4, 8) for pc in CMAJ]; k = scale.index(base)   # C 大调音阶表里往上数级
        deg = lambda n: scale[k + n]
        steps = [0, 1, 2, 3, 4, 3, 2, 1] if i % 2 == 0 else [4, 3, 2, 1, 0, 1, 2, 3]
        out.append([(j * .5, deg(n), .5) for j, n in enumerate(steps)])
    return out


TURN_A = [[(0, 72, 1), (1, 77, 1), (2, 81, 2)],            # F：C F A
          [(0, 71, 1), (1, 74, 1), (2, 77, 1), (3, 67, .5), (3.5, 72, .5)]]   # G7 … 最后半拍 G→C，「两个音」的影子
MEL_B = [
    [(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 79, 1.5), (3.5, 76, .5)],   # C D E G E（动机）
    [(0, 72, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 69, 1)],                 # … C A
    [(0, 69, 1), (1, 72, 1), (2, 76, 2)],
    [(0, 74, 2), (2, 71, 1), (3, 67, 1)],                                  # G →
    [(0, 72, 2), (2, 76, 1), (3, 79, 1)],                                  # → C（两个音）
    [(0, 81, 1.5), (1.5, 79, .5), (2, 76, 1), (3, 72, 1)],
    [(0, 77, 1), (1, 76, .5), (1.5, 74, .5), (2, 72, 1), (3, 74, 1)],
    [(0, 71, 2), (2, 74, 1), (3, 79, 1)],                                  # G →
    [(0, 84, 2), (2, 81, 2)],                                              # → 高八度的 C（两个音），全曲最高点 C6
    [(0, 83, 2), (2, 79, 2)],
    [(0, 81, 1), (1, 77, 1), (2, 74, 2)],
    [(0, 72, 2), (2, 71, 1), (3, 67, 1)],                                  # G →
    [(0, 72, 4)],                                                          # → C（两个音）
    [(0, 74, 1), (1, 77, 1), (2, 79, 2)],
]
MEL_END = [[(0, 72, .6)], [(2, 67, 2)], [(0, 72, 3.5)]]                  # 全体一下 → 钢琴独自 G … C


def build(seed=61):
    s = Song(112, seed=seed)
    pno = s.track('pno', 0, 0, volume=94, pan=60, reverb=60)
    pl = s.track('pnoL', 0, 1, volume=76, pan=54, reverb=60)
    bs = s.track('bass', 33, 2, volume=86, pan=64, reverb=24)
    ep = s.track('ep', 4, 3, volume=58, pan=40, reverb=60)
    s.tracks['dr'] = dict(program=0, ch=9, vol=68, pan=64, rev=30, cho=0, notes=[])
    form = [('count', COUNT, None), ('A', A, finger(A) + TURN_A), ('B', B, MEL_B), ('end', END, MEL_END)]
    bar = 0; prev = None
    for sec, prog, mel in form:
        dyn = {'count': 56, 'A': 54, 'B': 62, 'end': 56}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            if sec == 'count':
                for k in range(4): s.note('dr', b0 + k, 31, .1, 70 if k == 0 else 58)   # 鼓棒互敲
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 48, 62, n=3); prev = v; bn = bass_note(sym, 36)
                if sec == 'A':   # 左手二分音符和弦
                    for k in range(int(L // 2) or 1): [s.note(pl, t0 + k * 2, x, 1.9, dyn - 6 - (4 if k else 0)) for x in v]
                elif sec == 'B':
                    for k in range(int(L)): s.note(bs, t0 + k, bn if k % 2 == 0 else bn + 7, .8, dyn + 8 - (4 if k % 2 else 0))   # 贝斯：根音—五度
                    for off in (.5, 1.5, 2.5, 3.5):
                        if off < L: [s.note(ep, t0 + off, x + 12, .3, dyn - 10) for x in v]   # 电钢琴反拍和弦
                elif sec == 'end' and i == 0:
                    [s.note(pl, t0, x, .6, dyn + 6) for x in v]; s.note(bs, t0, bn, .6, dyn + 12)
                elif sec == 'end' and i == 2:   # 最后垫一个很轻的 C 和弦
                    [s.note(pl, t0 + .1, x, 3.6, dyn - 14) for x in v]
            if sec == 'B':   # 轻鼓：底鼓 1、3，边击 2、4，踩镲八分音符
                for k in range(8): s.note('dr', b0 + k * .5, 42, .1, dyn - 16 + (6 if k % 2 == 0 else 0))
                s.note('dr', b0, 36, .2, dyn + 2); s.note('dr', b0 + 2, 36, .2, dyn - 4); s.note('dr', b0 + 1, 37, .2, dyn - 6); s.note('dr', b0 + 3, 37, .2, dyn - 6)
                if i == len(prog) - 1: [s.note('dr', b0 + 3 + k * .25, 38, .1, dyn - 8 + k * 3) for k in range(4)]   # 进尾声前的小过门
            if sec == 'end' and i == 0: s.note('dr', b0, 49, 2, dyn); s.note('dr', b0, 36, .2, dyn + 6)
            bar += 1
        if mel: put(s, pno, bar - len(prog), mel, vel=dyn + (18 if sec == 'A' else 24))
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'interlude-6_hand.ogg', bars, loop=False, lufs=-14, tail_sec=4)))
