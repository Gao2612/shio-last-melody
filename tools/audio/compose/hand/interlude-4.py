"""插曲 I-4「蝉与冰棍」手写版：第三章，夏天的电车里。轻快的夏日小曲：明亮的钢琴 + 尼龙吉他当尤克里里扫弦，鼓是电车「咔嗒咔嗒」的节奏，
冰棍包装袋的窸窣用沙锤 / 卡巴萨，蝉鸣由本脚本用随机数生成（不是采样素材）叠在底下。
G 大调，140 BPM（src/data.js 不变），44 小节 + 余音（约 1:19）。
核心动机：src/data.js 的 G D E G E D B A（八分音符蹦上去再滑下来）。
段落起始小节（与 data.js bars:[1, 3, 21, 39] 对齐）：1 数拍（电车节奏的踩镲 + 包装袋）→ 3 A（明亮钢琴唱动机，尤克里里反拍扫弦，拨弦贝斯）→
11 A'（钟琴高八度叠上来，蝉鸣进来，第 19–20 小节转折）→ 21 B（口哨唱长音旋律，转到下属方向，沙锤十六分音符）→
29 B'（钢琴回来、口哨同度跟着唱前 6 小节，第 32 小节到全曲最高点 G6，第 35 小节动机回来）→ 39 尾声（动机两遍，最后一下和弦干净收住，蝉鸣淡出）。"""
import os, sys, subprocess, tempfile, wave, json
import numpy as np
from _common import Song, chord, render, voicing, bass_note, put, harm_below

GMAJ = [7, 9, 11, 0, 2, 4, 6]
COUNT = [['G'], ['G']]
A = [['G'], ['Em7'], ['Cmaj7'], ['D'], ['G'], ['Bm7'], ['C'], ['D7']]
TURN = [['Am7'], ['D7']]
B = [['C'], ['D'], ['Bm7'], ['Em7'], ['Am7'], ['D'], ['Gmaj7'], ['E7']]
B2 = [['C'], ['D'], ['Bm7'], ['Em'], ['Am7'], ['D7'], ['G'], ['G']]
END = [['G'], ['C'], ['G'], ['D7'], ['G'], ['G']]

MOTIF = [(0, 67, .5), (.5, 74, .5), (1, 76, .5), (1.5, 79, 1), (2.5, 76, .5), (3, 74, .5), (3.5, 71, .5)]   # G D E G E D B
MEL_A = [   # 明亮钢琴
    MOTIF,
    [(0, 71, 1), (1, 74, .5), (1.5, 71, .5), (2, 67, 1.5), (3.5, 69, .5)],
    [(0, 72, .5), (.5, 76, .5), (1, 79, .5), (1.5, 84, 1), (2.5, 83, .5), (3, 79, 1)],
    [(0, 78, 1.5), (1.5, 76, .5), (2, 74, 2)],                                  # 问句停在属
    [(0, 74, .5), (.5, 79, .5), (1, 81, .5), (1.5, 83, 1), (2.5, 81, .5), (3, 79, .5), (3.5, 76, .5)],   # 动机移高
    [(0, 78, 1), (1, 74, .5), (1.5, 78, .5), (2, 81, 1.5), (3.5, 79, .5)],
    [(0, 79, .5), (.5, 76, .5), (1, 72, 1), (2, 76, 1), (3, 79, 1)],
    [(0, 78, 2), (2, 74, 1), (3, 72, 1)],
]
MEL_TURN = [[(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 81, 1)], [(0, 78, 1), (1, 81, 1), (2, 84, 2)]]
MEL_B = [   # 口哨，长音
    [(0, 79, 2), (2, 76, 1), (3, 72, 1)],
    [(0, 78, 1.5), (1.5, 81, .5), (2, 86, 2)],
    [(0, 86, 1), (1, 83, 1), (2, 81, 1), (3, 78, 1)],
    [(0, 79, 3), (3, 76, 1)],
    [(0, 76, 1), (1, 79, 1), (2, 81, 1), (3, 84, 1)],
    [(0, 86, 2), (2, 81, 1), (3, 78, 1)],
    [(0, 83, 2), (2, 86, 1), (3, 78, 1)],
    [(0, 80, 2), (2, 83, 1), (3, 86, 1)],                                       # E7 的 G♯，接回 C
]
MEL_B2 = [   # 钢琴回来
    [(0, 84, 1), (1, 83, .5), (1.5, 79, .5), (2, 76, 1), (3, 79, 1)],
    [(0, 81, 1.5), (1.5, 78, .5), (2, 74, 1), (3, 78, 1)],
    [(0, 83, 1), (1, 86, 1), (2, 90, 1.5), (3.5, 86, .5)],
    [(0, 91, 2), (2, 88, 1), (3, 83, 1)],                                       # 全曲最高点 G6
    [(0, 84, 1), (1, 88, 1), (2, 84, 1), (3, 81, 1)],
    [(0, 84, 1), (1, 81, 1), (2, 78, 1), (3, 74, 1)],
    MOTIF,                                                                      # 动机回来
    [(0, 67, 2)],
]
MEL_END = [
    MOTIF,
    [(0, 79, 1), (1, 76, 1), (2, 72, 2)],
    [(bt, p + 12, d) for bt, p, d in MOTIF],
    [(0, 78, 1), (1, 81, 1), (2, 84, 1), (3, 86, 1)],
    [(0, 83, 1), (1, 79, 1), (2, 74, 2)],
    [(0, 79, .6)],                                                              # 最后一下
]


def cicada(n, sr, seed=4):
    """蝉鸣：4–7 kHz 的窄带噪声，按约 42 Hz 抖动、每隔几秒涨落一次；左右声道各一只，节奏错开。"""
    rng = np.random.default_rng(seed); out = np.zeros((n, 2), np.float32); t = np.arange(n) / sr
    for c in range(2):
        x = rng.standard_normal(n).astype(np.float32)
        lo = np.convolve(x, np.ones(6, np.float32) / 6, 'same'); hi = np.convolve(x, np.ones(3, np.float32) / 3, 'same'); band = hi - lo
        am = (.55 + .45 * np.sin(2 * np.pi * (41 + 3 * c) * t)) ** 2
        swell = .35 + .65 * np.clip(np.sin(2 * np.pi * t / (4.7 + 1.3 * c) + c * 1.7), 0, 1) ** .6
        out[:, c] = band * am * swell * .26
    return out


def add_cicada(ogg, sec_per_bar, lufs=-14, sr=48000):
    """渲染后叠蝉鸣（A' 起渐入、B 段压低、B' 回来、尾声淡出），再按 lib.render 的方式回到目标响度。"""
    tmp = tempfile.mkdtemp(); w1 = os.path.join(tmp, 'a.wav'); w2 = os.path.join(tmp, 'b.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ogg, '-ar', str(sr), '-ac', '2', w1], check=True)
    with wave.open(w1) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float32) / 32768
    n = len(x); bar = lambda b: int(b * sec_per_bar * sr)
    env = np.zeros(n, np.float32)
    def seg(b0, b1, g0, g1):
        i0, i1 = min(bar(b0), n), min(bar(b1), n)
        if i1 > i0: env[i0:i1] = np.linspace(g0, g1, i1 - i0)
    seg(0, 2, .25, .25); seg(2, 10, .25, 0); seg(10, 12, 0, 1); seg(12, 20, 1, 1); seg(20, 28, .35, .35); seg(28, 38, 1, 1); seg(38, 44, 1, 0)
    c = cicada(n, sr) * env[:, None]
    x = x + c * np.abs(x).max() / .7
    with wave.open(w2, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', w2, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex('{'):m.rindex('}') + 1]); gain = lufs - float(j['input_i'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w2, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:latency=1', '-c:a', 'libvorbis', '-q:a', '6', ogg], check=True)


def build(seed=41):
    s = Song(140, seed=seed)
    pno = s.track('pno', 1, 0, volume=90, pan=58, reverb=50)
    uke = s.track('uke', 24, 1, volume=72, pan=40, reverb=40)
    wh = s.track('whistle', 78, 2, volume=70, pan=72, reverb=70)
    gl = s.track('glock', 9, 3, volume=52, pan=84, reverb=70)
    bs = s.track('bass', 32, 4, volume=88, pan=64, reverb=20)
    s.tracks['dr'] = dict(program=0, ch=9, vol=72, pan=64, rev=20, cho=0, notes=[])
    form = [('count', COUNT, None), ('A', A, MEL_A), ('A2', A + TURN, MEL_A + MEL_TURN), ('B', B, MEL_B), ('B2', B2 + TURN, MEL_B2 + MEL_TURN), ('end', END, MEL_END)]
    bar = 0; prev = None
    for sec, prog, mel in form:
        dyn = {'count': 58, 'A': 62, 'A2': 64, 'B': 64, 'B2': 68, 'end': 64}[sec]
        for i, cs in enumerate(prog):
            b0 = bar * 4; last = sec == 'end' and i == len(prog) - 1
            for j, sym in enumerate(cs):
                r, iv, _ = chord(sym); pcs = [(r + x) % 12 for x in iv]; t0 = b0 + j * 4 / len(cs); L = 4 / len(cs)
                v = voicing(pcs, prev, 60, 72, n=4); prev = v; bn = bass_note(sym, 40)
                if sec == 'count': continue
                if last:   # 最后一下：全体一个短和弦
                    [s.note(uke, t0, x, .6, dyn + 6) for x in v]; s.note(bs, t0, bn, .6, dyn + 12); continue
                # 尤克里里：反拍扫弦（第 2、4 拍前后），B 段改成八分音符的轻扫
                hits = (.5, 1, 1.5, 2.5, 3, 3.5) if sec in ('B', 'B2') else (.5, 1.5, 2.5, 3.5)
                for k, off in enumerate(hits):
                    if off < L: [s.note(uke, t0 + off + n * .015, x, .22, dyn - 6 - (6 if off % 1 == 0 else 0)) for n, x in enumerate(v)]
                # 贝斯：拨弦，根音—五度跳
                for k, (off, p) in enumerate(((0, bn), (1, bn + 7), (2, bn + 12 if bn + 12 < 56 else bn), (3, bn + 7))):
                    if off < L: s.note(bs, t0 + off, p, .4, dyn + 10 - (5 if k % 2 else 0))
            # 鼓：电车「咔嗒咔嗒」——踩镲 1 拍 2 下、第 4 拍后半两下；底鼓 1、3；小军鼓（轻）2、4；B 段沙锤十六分音符
            if not (sec == 'end' and i == len(prog) - 1):
                for bt in (0, .5, 1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75):
                    s.note('dr', b0 + bt, 42, .1, dyn - 14 + (10 if bt in (0, 2) else 0) - (6 if bt % .5 else 0))
                if sec != 'count':
                    s.note('dr', b0, 36, .2, dyn + 8); s.note('dr', b0 + 2, 36, .2, dyn + 2)
                    s.note('dr', b0 + 1, 38, .2, dyn - 6); s.note('dr', b0 + 3, 38, .2, dyn - 4)
                if sec in ('B', 'B2'):
                    for k in range(16): s.note('dr', b0 + k * .25, 70, .08, dyn - 18 + (6 if k % 4 == 2 else 0))
                # 冰棍包装袋：段落最后一小节第 4 拍一串卡巴萨
                if i == len(prog) - 1 or sec == 'count':
                    for k in range(6): s.note('dr', b0 + 3 + k / 6, 69, .06, dyn - 4 - k * 2)
            bar += 1
        if mel:
            b = bar - len(prog)
            if sec in ('A', 'A2', 'B2', 'end'): put(s, pno, b, mel, vel=dyn + 24)
            if sec == 'A2': put(s, gl, b, mel, vel=dyn - 2, shift=12)
            if sec == 'B': put(s, wh, b, mel, vel=dyn + 20, shift=-12); put(s, pno, b, harm_below(mel, prog, GMAJ), vel=dyn - 2, shift=-12)
            if sec == 'B2': put(s, wh, b, mel[:6], vel=dyn + 4)
    return s, bar


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'interlude-4_hand.ogg'
    song, bars = build(); sec = render(song, out, bars, loop=False, lufs=-14, tail_sec=4); add_cicada(out, 4 * 60 / 140); print('%d bars, %.1f s' % (bars, sec))
