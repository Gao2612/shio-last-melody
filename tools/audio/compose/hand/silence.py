"""BGM「silence」手写版：终章与 Bad End 最安静的时刻。几乎没有音乐——极稀疏的钢琴单音，底下一层很淡的弦乐 / 铺底像房间里的空气，留出大量空白。
A 小调，56 BPM，没有鼓，24 小节无缝循环（约 1:43）。
核心动机：「两个音」的残影——上行纯四度 E→A（第 1 小节），第 5 小节再出现一次就停住；B 段只剩半句，最后停在 B（不解决）。
A 8 钢琴单音（每小节 1–2 个音）+ 弦乐长音铺底 → A' 8 同一组音，钢片琴在高八度晚半拍回声，钢琴更轻 → B 8 钢琴只在单数小节出声，大提琴一个很长的根音，铺底更薄；
最后一小节停在 Em 的 B 上，循环回第 1 小节的 E。"""
import sys
from _common import Song, chord, render, voicing, bass_note, put

P = [['Am'], ['Fmaj7'], ['C'], ['Em7'], ['Am'], ['Dm7'], ['Fmaj7'], ['Em']]

MEL = [   # 钢琴：每小节 1–2 个音，强拍与长音都是和弦音
    [(1, 64, 1), (2, 69, 2)],     # E↗A（两个音的残影）
    [(2, 72, 2)],                 # C
    [(1, 67, 1), (3, 64, 1)],     # G … E
    [(2, 71, 2)],                 # B
    [(1, 64, 1), (2, 69, 2)],     # 动机再一次
    [(2, 72, 2)],
    [(1, 69, 1), (2, 65, 2)],     # A … F（往下）
    [(2, 71, 2)],                 # 停在 B，不解决
]
MEL_B = [bar if i % 2 == 0 else [] for i, bar in enumerate(MEL)]   # B 段：只在单数小节出声
MEL_B[6] = [(2, 69, 2)]           # 第 7 小节只剩一个 A
MEL_B[7] = [(2, 71, 2)]           # 最后的 B 留着，循环回第 1 小节的 E


def build(seed=5):
    s = Song(56, seed=seed)
    pno = s.track('pno', 0, 0, volume=84, pan=60, reverb=110)
    cel = s.track('celesta', 8, 1, volume=46, pan=78, reverb=120)
    st = s.track('str', 49, 2, volume=46, pan=64, reverb=120)
    pad = s.track('pad', 89, 3, volume=34, pan=64, reverb=127)
    vc = s.track('cello', 42, 4, volume=50, pan=48, reverb=110)
    form = [('A', MEL), ('A2', MEL), ('B', MEL_B)]
    bar = 0; prev = None
    for sec, mel in form:
        dyn = {'A': 44, 'A2': 40, 'B': 36}[sec]
        for i, cs in enumerate(P):
            b0 = bar * 4; sym = cs[0]
            r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]
            v = voicing(pcs, prev, 52, 67, n=3); prev = v; bn = bass_note(sym, 40)
            # 房间的空气：弦乐长音（每小节重新起一次，交叠一点，不留空白）+ 更淡的铺底
            for x in v: s.note(st, b0 - .15, x, 4.8, dyn - 12 - (4 if sec == 'B' else 0), human=False)
            for x in v[:2]: s.note(pad, b0, x - 12, 4.8, dyn - 20, human=False)
            if sec == 'B' and i in (0, 4): s.note(vc, b0, bn, 15.8, dyn - 4)   # B 段：大提琴很长的根音
            bar += 1
        b = bar - len(P)
        put(s, pno, b, mel, vel=dyn + 22)
        if sec == 'A2': put(s, cel, b, [[(bt + .5, p + 12, d) for bt, p, d in m] for m in mel], vel=dyn + 8)
    return s, bar


if __name__ == '__main__':
    song, bars = build(); print('%d bars, %.1f s' % (bars, render(song, sys.argv[1] if len(sys.argv) > 1 else 'silence_hand.ogg', bars, loop=True, lufs=-26)))
