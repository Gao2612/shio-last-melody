"""插曲 I-5「夜海」手写版：第三章，夜晚的海边步道。安静的夜：很稀疏的钢琴、合成器铺底长音、一条很轻的稳定脉动，底下一层海浪（本脚本用随机数生成，不是采样素材）。
G 小调，88 BPM（src/data.js 不变），32 小节 + 余音（约 1:32）。
核心动机：src/data.js 的 G C D F D C B♭ F（四度往上、再一步步落回来）。
段落起始小节（与 data.js bars:[1, 3, 15, 27] 对齐）：1 数拍（只有海浪和低音脉动）→ 3 A（钢琴唱动机，左手每小节一个低音 + 五度，铺底进来；第 9 小节起合成贝斯八分音符脉动）→
15 B（钢琴高八度唱长音旋律，下面合唱铺底一条对位，第 21 小节到全曲最高点 A6）→ 27 尾声（动机放慢成一个音一拍，脉动停下，最后 G 小和弦长音、海浪淡出）。"""
import os, sys, subprocess, tempfile, wave, json
import numpy as np
from _common import Song, chord, render, voicing, bass_note, put

COUNT = [['Gm7'], ['Gm7']]
A = [['Gm7'], ['Ebmaj7'], ['Bbmaj7'], ['F'], ['Gm7'], ['Ebmaj7'], ['Cm7'], ['D7sus4'], ['Gm7'], ['Ebmaj7'], ['Cm7'], ['Dsus4']]
B = [['Ebmaj7'], ['F'], ['Dm7'], ['Gm7'], ['Ebmaj7'], ['F'], ['Bbmaj7'], ['D7sus4'], ['Cm7'], ['Dm7'], ['Ebmaj7'], ['D7sus4']]
END = [['Gm7'], ['Ebmaj7'], ['Cm7'], ['Gm7'], ['Gm7'], ['Gm']]

MEL_A = [
    [(0, 67, 1), (1, 72, .5), (1.5, 74, .5), (2, 77, 2)],                      # G C D F（动机上行）
    [(0, 74, 1), (1, 75, .5), (1.5, 74, .5), (2, 70, 2)],
    [(0, 70, 1.5), (1.5, 69, .5), (2, 65, 2)],
    [(0, 69, 2), (2, 72, 2)],                                                  # 问句停在属方向
    [(0, 67, .5), (.5, 72, .5), (1, 74, .5), (1.5, 77, 1.5), (3, 79, 1)],
    [(0, 79, 1.5), (1.5, 77, .5), (2, 75, 2)],
    [(0, 75, 1), (1, 72, 1), (2, 70, 1), (3, 67, 1)],                          # E♭ C B♭ G（动机回落）
    [(0, 69, 2), (2, 67, 2)],
    [(0, 74, 1), (1, 77, 1), (2, 82, 2)],
    [(0, 79, 2), (2, 75, 2)],
    [(0, 72, 1), (1, 75, 1), (2, 79, 1), (3, 77, .5), (3.5, 75, .5)],
    [(0, 74, 2), (2, 69, 2)],
]
MEL_B = [
    [(0, 82, 2), (2, 79, 2)],
    [(0, 81, 3), (3, 77, 1)],
    [(0, 77, 1), (1, 81, 1), (2, 84, 2)],
    [(0, 86, 3), (3, 82, 1)],
    [(0, 87, 2), (2, 86, 2)],
    [(0, 84, 2), (2, 81, 2)],
    [(0, 86, 1), (1, 89, 1), (2, 93, 2)],                                      # 全曲最高点 A6
    [(0, 91, 2), (2, 86, 2)],
    [(0, 84, 2), (2, 82, 1), (3, 79, 1)],
    [(0, 81, 2), (2, 77, 2)],
    [(0, 79, 1), (1, 82, 1), (2, 86, 2)],
    [(0, 84, 2), (2, 81, 2)],
]
CHOIR_B = [   # 合唱铺底对位（长音，和弦音）
    [(0, 70, 4)], [(0, 69, 4)], [(0, 69, 4)], [(0, 70, 4)], [(0, 67, 4)], [(0, 65, 4)],
    [(0, 65, 4)], [(0, 67, 2), (2, 69, 2)], [(0, 67, 4)], [(0, 65, 4)], [(0, 67, 4)], [(0, 67, 2), (2, 69, 2)],
]
MEL_END = [
    [(0, 67, 1), (1, 70, 1), (2, 74, 1), (3, 77, 1)],                          # 动机放慢
    [(0, 75, 2), (2, 74, 2)],
    [(0, 72, 2), (2, 70, 2)],
    [(0, 67, 4)],
    [(2, 74, 1), (3, 79, 1)],
    [(0, 79, 3.5)],
]


def waves(n, sr, seed=8):
    """海浪：低通的褐噪声，每 6–9 秒一次涌起再退下；左右声道错开。"""
    rng = np.random.default_rng(seed); out = np.zeros((n, 2), np.float32); t = np.arange(n) / sr
    for c in range(2):
        x = np.cumsum(rng.standard_normal(n).astype(np.float32)); x -= np.convolve(x, np.ones(2000, np.float32) / 2000, 'same')
        x = np.convolve(x, np.ones(12, np.float32) / 12, 'same'); x /= np.abs(x).max() + 1e-9
        period = 7.3 + 1.6 * c; ph = (t / period + .37 * c) % 1
        swell = np.where(ph < .35, ph / .35, np.exp(-(ph - .35) * 4.5)) ** 1.6
        out[:, c] = x * (.25 + .75 * swell) * .5
    return out


def add_waves(ogg, sec_per_bar, lufs=-14, sr=48000):
    tmp = tempfile.mkdtemp(); w1 = os.path.join(tmp, 'a.wav'); w2 = os.path.join(tmp, 'b.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ogg, '-ar', str(sr), '-ac', '2', w1], check=True)
    with wave.open(w1) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float32) / 32768
    n = len(x); env = np.full(n, .55, np.float32); b = lambda k: min(int(k * sec_per_bar * sr), n)
    env[:b(2)] = 1; env[b(2):b(4)] = np.linspace(1, .55, b(4) - b(2)); env[b(26):b(28)] = np.linspace(.55, .9, b(28) - b(26)); env[b(28):] = np.linspace(.9, 0, n - b(28))
    x = x + waves(n, sr) * env[:, None] * np.abs(x).max() * .5
    with wave.open(w2, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', w2, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex('{'):m.rindex('}') + 1]); gain = lufs - float(j['input_i'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w2, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:latency=1', '-c:a', 'libvorbis', '-q:a', '6', ogg], check=True)


def build(seed=51):
    s = Song(88, seed=seed)
    pno = s.track('pno', 0, 0, volume=92, pan=60, reverb=110)
    pl = s.track('pnoL', 0, 1, volume=72, pan=54, reverb=110)
    pad = s.track('pad', 89, 2, volume=58, pan=64, reverb=120)
    ch = s.track('choir', 91, 3, volume=50, pan=70, reverb=120)
    sb = s.track('synbass', 38, 4, volume=62, pan=64, reverb=40)
    form = [('count', COUNT, None), ('A', A, MEL_A), ('B', B, MEL_B), ('end', END, MEL_END)]
    bar = 0; prev = None
    for sec, prog, mel in form:
        dyn = {'count': 40, 'A': 46, 'B': 52, 'end': 44}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4; sym = cs[0]; last = sec == 'end' and i == len(prog) - 1
            r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]
            v = voicing(pcs, prev, 53, 67, n=4); prev = v; bn = bass_note(sym, 31)
            if last:
                s.note(pl, b0, bn + 12, 6, dyn); [s.note(pl, b0 + .15 * k, x, 6, dyn - 6) for k, x in enumerate(v)]; s.note(pad, b0, v[0], 6, dyn - 8, human=False)
            elif sec != 'count':
                s.note(pl, b0, bn + 12, 3.8, dyn + 2); s.note(pl, b0 + 2, bn + 19, 1.8, dyn - 6)   # 左手：低音 + 五度
                for x in v[:3]: s.note(pad, b0 - .1, x, 4.3, dyn - 10, human=False)
            # 脉动：数拍与 A 前半只在每拍一个很轻的低音；A 后半与 B 改成八分音符；尾声停下
            if sec == 'count' or (sec == 'A' and i < 6):
                for k in range(4): s.note(sb, b0 + k, bn, .5, dyn - 8 - (4 if k % 2 else 0))
            elif sec in ('A', 'B'):
                for k in range(8): s.note(sb, b0 + k * .5, bn if k % 4 else bn + 12 if k == 4 else bn, .35, dyn - 6 - (6 if k % 2 else 0))
            bar += 1
        if mel:
            b = bar - len(prog)
            put(s, pno, b, mel, vel=dyn + 24 - (4 if sec == 'end' else 0))
            if sec == 'B': put(s, ch, b, CHOIR_B, vel=dyn - 2)
    return s, bar


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'interlude-5_hand.ogg'
    song, bars = build(); sec = render(song, out, bars, loop=False, lufs=-14, tail_sec=5); add_waves(out, 4 * 60 / 88); print('%d bars, %.1f s' % (bars, sec))
