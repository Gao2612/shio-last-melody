"""插曲 I-2「潮间带的老唱片」手写版：第一章，汐的房间里放的旧唱片。爵士三重奏慢摇，底下一层唱片底噪。
A 小调（爵士和声），96 BPM 摇摆八分音符（前长后短 2:1），36 小节 + 余音（约 1:34），不循环。
核心动机：src/data.js 的 A C E G E D C A——小三和弦往上爬到七音再走回来（钢琴先唱）。
段落起始小节（与 data.js bars:[1, 3, 17, 31] 对齐）：1 数拍（刷子扫镲、踩镲，第 2 小节后半贝斯接进来）→
3 A（钢琴唱动机、左手查尔斯顿节奏和弦、贝斯四分音符走动、刷子）→ 11 A'（同一动机高八度，转折落到 E7）→
17 B（转到关系大调 C，旋律放长，左手改成反拍；23 起 B'，第 25 小节到全曲最高点 F6）→ 31 尾声（动机放慢一个音一拍，最后 Am9 长音，只剩唱片底噪）。
底噪：唱片「沙沙」声与零星爆音由本脚本用随机数生成（不是采样素材），只占很低的音量。"""
import os, sys, subprocess, tempfile, wave, json
import numpy as np
from _common import Song, chord, render, voicing, bass_note, put

S = 2 / 3   # 摇摆八分音符：后半拍落在三连音的第三个
COUNT = [['Am9'], ['E7']]
A = [['Am9'], ['Dm9'], ['Bm7b5', 'E7'], ['Am7'], ['Fmaj7'], ['Dm7'], ['Bm7b5'], ['E7']]
A2 = [['Am9'], ['Dm9'], ['Fmaj7'], ['Bm7b5'], ['E7'], ['E7']]
B = [['Cmaj7'], ['Am7'], ['Dm7'], ['G7'], ['Cmaj7'], ['Fmaj7'], ['Bm7b5'], ['E7']]
B2 = [['Fmaj7'], ['Em7'], ['Dm7'], ['G7'], ['Bm7b5'], ['E7']]
END = [['Am9'], ['Dm9'], ['Bm7b5', 'E7'], ['Am9'], ['Fmaj7'], ['Am9']]

MEL_A = [
    [(0, 69, S), (S, 72, 1 - S), (1, 76, S), (1 + S, 79, 2 - S), (3, 76, S), (3 + S, 74, 1 - S)],   # A C E G（动机上行）
    [(0, 72, 1), (1, 74, S), (1 + S, 77, 1 - S), (2, 81, 1.5), (3.5, 77, .5)],
    [(0, 77, 1), (1, 74, S), (1 + S, 71, 1 - S), (2, 68, 1), (3, 71, S), (3 + S, 74, 1 - S)],
    [(0, 72, 2.5), (2 + S, 69, 1 - S), (3, 71, S), (3 + S, 72, 1 - S)],
    [(0, 76, S), (S, 77, 1 - S), (1, 81, 1), (2, 84, 1.5), (3 + S, 81, 1 - S)],
    [(0, 81, 1), (1, 79, S), (1 + S, 77, 1 - S), (2, 74, 1), (3, 72, 1)],                          # E D C（动机回落）
    [(0, 74, S), (S, 77, 1 - S), (1, 81, S), (1 + S, 83, 2 - S), (3, 81, 1)],
    [(0, 80, 2), (2, 76, 1), (3, 74, 1)],
]
MEL_A2 = [
    [(0, 81, S), (S, 84, 1 - S), (1, 88, 1), (2, 84, S), (2 + S, 83, 1 - S), (3, 79, 1)],           # 动机高八度
    [(0, 77, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 72, 1)],
    [(0, 72, S), (S, 76, 1 - S), (1, 79, S), (1 + S, 81, 2 - S), (3, 84, 1)],
    [(0, 86, 2), (2, 83, 1), (3, 81, 1)],
    [(0, 80, 1), (1, 83, S), (1 + S, 80, 1 - S), (2, 76, 2)],
    [(0, 74, 1), (1, 71, 1), (2, 68, 2)],                                                           # 落到 E7 的 G♯
]
MEL_B = [
    [(0, 79, 1.5), (1.5, 76, .5), (2, 72, 1), (3, 71, 1)],
    [(0, 72, 1), (1, 76, S), (1 + S, 79, 2 - S), (3, 81, 1)],
    [(0, 77, 2), (2, 74, S), (2 + S, 72, 1 - S), (3, 69, 1)],
    [(0, 71, 1), (1, 74, S), (1 + S, 77, 2 - S), (3, 79, 1)],
    [(0, 83, 1.5), (1.5, 79, .5), (2, 76, 1), (3, 79, 1)],
    [(0, 81, 1), (1, 84, S), (1 + S, 88, 2 - S), (3, 84, 1)],
    [(0, 86, 1), (1, 83, S), (1 + S, 81, 1 - S), (2, 77, 1), (3, 74, 1)],
    [(0, 76, 3)],
]
MEL_B2 = [
    [(0, 77, S), (S, 81, 1 - S), (1, 84, 1), (2, 88, 1.5), (3 + S, 84, 1 - S)],
    [(0, 86, 1.5), (1.5, 83, .5), (2, 79, 1), (3, 83, 1)],
    [(0, 89, 2), (2, 86, 1), (3, 81, 1)],                                                           # 全曲最高点 F6
    [(0, 83, 1), (1, 79, S), (1 + S, 77, 1 - S), (2, 74, 1), (3, 71, 1)],
    [(0, 77, 1), (1, 74, S), (1 + S, 71, 2 - S), (3, 69, 1)],
    [(0, 68, 2), (2, 71, 1), (3, 74, 1)],
]
MEL_END = [
    [(0, 69, 1), (1, 72, 1), (2, 76, 1), (3, 79, 1)],   # 动机放慢：一个音一拍
    [(0, 76, 1), (1, 74, 1), (2, 72, 2)],
    [(0, 77, 2), (2, 71, 2)],
    [(0, 69, 4)],
    [(2, 72, 1), (3, 76, 1)],
    [(0, 81, 4)],
]


def crackle(n, sr, seed=3):
    """唱片底噪：很淡的「沙沙」（低通后的噪声）+ 零星爆音（随机短脉冲），立体声略有差别。"""
    rng = np.random.default_rng(seed); out = np.zeros((n, 2), np.float32)
    for c in range(2):
        hiss = rng.standard_normal(n).astype(np.float32)
        k = np.ones(24, np.float32) / 24; hiss = np.convolve(hiss, k, 'same') - np.convolve(hiss, np.ones(400, np.float32) / 400, 'same')
        out[:, c] = hiss * .010
        t = 0
        while True:
            t += int(rng.exponential(sr / 7))
            if t >= n - 200: break
            L = int(rng.integers(20, 120)); a = rng.uniform(.03, .16) * (1 if rng.random() < .5 else -1)
            out[t:t + L, c] += a * np.exp(-np.arange(L) / (L / 5)).astype(np.float32) * rng.standard_normal(L).astype(np.float32)
    return out


def add_crackle(ogg, lufs=-14, sr=48000):
    """渲染后叠底噪，再用和 lib.render 相同的方式（线性增益 + -1 dBTP 限幅）回到目标响度。"""
    tmp = tempfile.mkdtemp(); w1 = os.path.join(tmp, 'a.wav'); w2 = os.path.join(tmp, 'b.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ogg, '-ar', str(sr), '-ac', '2', w1], check=True)
    with wave.open(w1) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float32) / 32768
    c = crackle(len(x), sr); f = int(.4 * sr); c[:f] *= np.linspace(0, 1, f)[:, None]; c[-int(1.5 * sr):] *= np.linspace(1, 0, int(1.5 * sr))[:, None]
    x = x + c * np.abs(x).max() / .7
    with wave.open(w2, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', w2, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex('{'):m.rindex('}') + 1]); gain = lufs - float(j['input_i'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w2, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:latency=1', '-c:a', 'libvorbis', '-q:a', '6', ogg], check=True)


def build(seed=7):
    s = Song(96, seed=seed)
    pno = s.track('pno', 0, 0, volume=96, pan=60, reverb=58)
    pl = s.track('pnoL', 0, 1, volume=70, pan=54, reverb=58)
    bs = s.track('bass', 32, 2, volume=96, pan=66, reverb=30)
    s.tracks['dr'] = dict(program=40, ch=9, vol=74, pan=70, rev=40, cho=0, notes=[])   # GM 刷子鼓组
    form = [('count', COUNT, None), ('A', A, MEL_A), ('A2', A2, MEL_A2), ('B', B, MEL_B), ('B2', B2, MEL_B2), ('end', END, MEL_END)]
    flat = [(sec, sym) for sec, prog, _ in form for cs in prog for sym in cs]
    bar = 0; prev = None; idx = 0
    for sec, prog, mel in form:
        dyn = {'count': 54, 'A': 58, 'A2': 60, 'B': 62, 'B2': 64, 'end': 54}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs[1:] if len(pcs) > 3 else pcs, prev, 52, 66); prev = v; bn = bass_note(sym, 33)
                nxt = bass_note(flat[idx + 1][1], 33) if idx + 1 < len(flat) else bn; idx += 1
                last = sec == 'end' and i == len(prog) - 1
                # 左手：A 查尔斯顿（1 拍、2 拍后半）；B 反拍（2 拍后半、4 拍）；尾声只在第 1 拍
                if sec == 'count': pass
                elif last:
                    for x in v: s.note(pl, t0, x, 5.5, dyn + 2)
                elif sec == 'end': [s.note(pl, t0, x, L - .1, dyn - 4) for x in v]
                else:
                    offs = (0, 1 + S) if sec in ('A', 'A2') else (1 + S, 3)
                    for k, off in enumerate(offs):
                        if off < L: [s.note(pl, t0 + off, x, .55 if k == 0 else .3, dyn - 6 - 3 * k) for x in v]
                # 贝斯：四分音符走动（根音—和弦音—五度—半音接到下一个根音）；数拍第 2 小节后半先进来
                if sec == 'count':
                    if i == 1 and j == 0: [s.note(bs, t0 + k, p, .9, dyn + 8) for k, p in ((2, bn), (3, bn - 1))]
                elif last: s.note(bs, t0, bn, 5.5, dyn + 8)
                else:
                    third = bn + (iv[1] if len(iv) > 1 else 4); fifth = bn + 7
                    walk = [bn, third, fifth, nxt + (1 if nxt <= bn else -1)][:int(L)] if L == 4 else [bn, fifth if L == 2 else bn]
                    if L == 2: walk = [bn, nxt + (1 if nxt <= bn else -1)]
                    for k, p in enumerate(walk): s.note(bs, t0 + k, p, .85, dyn + 12 - (4 if k % 2 else 0))
            # 刷子：叮叮镲摇摆型、踩镲踩在 2、4 拍、刷子轻点小军鼓；尾声后三小节只剩刷子扫
            if not (sec == 'end' and i >= 3):
                for bt in (0, 1, 1 + S, 2, 3, 3 + S): s.note('dr', b0 + bt, 51 if sec != 'count' else 59, .2, dyn - 6 + (6 if bt in (1, 3) else 0) - (10 if bt % 1 else 0))
                for bt in (1, 3): s.note('dr', b0 + bt, 44, .2, dyn - 10)
                if sec not in ('count', 'end'):
                    s.note('dr', b0 + 3, 38, .2, dyn - 16); s.note('dr', b0, 36, .2, dyn - 22)
                    if i % 4 == 3: s.note('dr', b0 + 3 + S, 38, .2, dyn - 10)
            elif i == 3: s.note('dr', b0, 49, 3, dyn - 22)
            bar += 1
        if mel: put(s, pno, bar - len(prog), mel, vel=dyn + 24 - (6 if sec == 'end' else 0))
    return s, bar


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'interlude-2_hand.ogg'
    song, bars = build(); sec = render(song, out, bars, loop=False, lufs=-14, tail_sec=5); add_crackle(out); print('%d bars, %.1f s' % (bars, sec))
