#!/usr/bin/env python3
"""合成《汐声》的 11 个音效（assets/sfx/*.ogg）。

全部用程序从正弦波、噪声和包络算出来，不用任何外部采样或音色库。
设计方向（docs/UI_DESIGN.md「潮线 + 晕染」）：清、软、短；界面音像玻璃或水面的轻响，打击音干脆但不刺耳。
海浪、雨声是程序合成的环境声，比录制的差，正式版建议换成录音（docs/ASSET_TODO.md）。

用法：python3 tools/audio/make_sfx.py            # 写入 assets/sfx/
      python3 tools/audio/make_sfx.py <输出目录>  # 只试听，不覆盖
需要 numpy 与 ffmpeg（libvorbis）。生成结果固定（随机数种子固定），重复运行得到相同的声音。
"""
import os, subprocess, sys, tempfile, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(20261127)


def t_axis(sec):
    return np.arange(int(SR * sec)) / SR


def env(sec, attack=.002, decay=.1, curve=1.0):
    """快起、指数衰减的包络。"""
    t = t_axis(sec)
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-np.maximum(t - attack, 0) / decay) ** curve


def bell(freq, sec, decay, partials=((1, 1), (2.76, .28), (5.4, .09)), detune=0.0):
    """玻璃 / 风铃类音色：主音 + 不谐和泛音，泛音衰减更快。"""
    t = t_axis(sec)
    out = np.zeros_like(t)
    for ratio, amp in partials:
        f = freq * ratio * (1 + detune)
        out += amp * np.sin(2 * np.pi * f * t) * np.exp(-t / (decay / ratio ** .6))
    return out * np.clip(t / .0015, 0, 1)


def noise(sec, color='white'):
    n = rng.standard_normal(int(SR * sec))
    if color == 'pink':   # 近似粉红噪声：频域按 1/sqrt(f) 缩放
        spec = np.fft.rfft(n); f = np.fft.rfftfreq(len(n), 1 / SR); f[0] = 1
        n = np.fft.irfft(spec / np.sqrt(f), len(n))
    elif color == 'brown':
        n = np.cumsum(n); n -= np.convolve(n, np.ones(4801) / 4801, 'same')
    return n / (np.max(np.abs(n)) + 1e-9)


def bandpass(x, lo, hi):
    spec = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    w = np.clip((f - lo * .7) / (lo * .3 + 1e-9), 0, 1) * np.clip((hi * 1.3 - f) / (hi * .3), 0, 1)
    return np.fft.irfft(spec * w, len(x))


def lowpass_sweep(x, f_from, f_to):
    """一阶低通，截止频率随时间线性变化（用于海浪的「涌上来」）。"""
    fc = np.linspace(f_from, f_to, len(x)) if np.isscalar(f_from) else f_from
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y


def at(buf, x, sec):
    i = int(sec * SR); buf[i:i + len(x)] += x[:max(0, len(buf) - i)]
    return buf


def pan(mono, p=0.0, width=0.0):
    """p：-1 左 … 1 右；width：左右稍微错开一点时间，让声音不那么「贴脸」。"""
    l = mono * np.sqrt((1 - p) / 2) * 1.414; r = mono * np.sqrt((1 + p) / 2) * 1.414
    if width:
        d = int(width * SR); r = np.concatenate([np.zeros(d), r[:-d]])
    return np.stack([l, r], 1)


def normalize(x, peak_db):
    return x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak_db / 20)


def fade(x, fin=.001, fout=.01):
    n = len(x); a = np.ones(n)
    i = int(fin * SR); o = int(fout * SR)
    if i: a[:i] = np.linspace(0, 1, i)
    if o: a[-o:] = np.minimum(a[-o:], np.linspace(1, 0, o))
    return x * (a[:, None] if x.ndim == 2 else a)


def loop_seamless(x, xfade):
    """把尾部 xfade 秒交叉淡入到开头，得到首尾无缝的循环。"""
    n = int(xfade * SR); body = x[:-n].copy(); tail = x[-n:]
    w = np.linspace(0, 1, n)[:, None] if x.ndim == 2 else np.linspace(0, 1, n)
    body[:n] = body[:n] * w + tail * (1 - w)
    return body


# ---------- 界面 ----------
def ui_move():   # 焦点移动：很轻的一下「嗒」，40 ms
    x = bell(2350, .05, .012, ((1, 1), (2.1, .2))) + .25 * bandpass(noise(.05), 3000, 9000) * env(.05, .0005, .004)
    return fade(pan(x, 0, .0004), .0005, .008)


def ui_ok():     # 确认：两个上行的玻璃音，第二个稍亮
    b = np.zeros(int(SR * .5))
    at(b, bell(1318.5, .45, .16) * .8, 0)      # E6
    at(b, bell(1975.5, .4, .14) * .55, .055)   # B6
    return fade(pan(b, 0, .0006), .001, .05)


def ui_back():   # 返回：下行、更暗更短
    b = np.zeros(int(SR * .32))
    at(b, bell(1174.7, .3, .1, ((1, 1), (2.76, .15))) * .7, 0)   # D6
    at(b, bell(880.0, .28, .1, ((1, 1), (2.76, .12))) * .55, .05)  # A5
    return fade(pan(b, 0, .0006), .001, .04)


def ui_page():   # 翻页 / 切换标签：一阵很短的气流，像翻过一页纸
    sec = .24; t = t_axis(sec)
    n = bandpass(noise(sec, 'pink'), 1200, 7000)
    shape = np.sin(np.pi * np.clip(t / sec, 0, 1)) ** 1.6
    x = n * shape * .9 + bell(1760, sec, .05, ((1, 1),)) * .12
    return fade(pan(x, -.15, .0012), .002, .04)


def ui_warn():   # 警告（加速确认等）：低一点的两个音，小二度，不刺耳
    sec = .6; t = t_axis(sec)
    x = np.zeros_like(t)
    for f, amp, d in ((293.66, 1, 0), (311.13, .7, .015)):   # D4 + Eb4
        tt = np.maximum(t - d, 0)
        x += amp * (np.sin(2 * np.pi * f * tt) + .3 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / .22) * (tt > 0)
    x *= np.clip(t / .006, 0, 1)
    return fade(pan(x, 0, .0008), .002, .06)


def ui_rank():   # 评级出现：上行琶音 + 长一点的余韵（大九和弦，明亮但不庆典化）
    b = np.zeros(int(SR * 1.6))
    for i, f in enumerate((523.25, 659.25, 783.99, 987.77, 1174.66)):   # C5 E5 G5 B5 D6
        at(b, bell(f, 1.4, .55 - i * .05) * (.7 - i * .06), i * .065)
    shimmer = bandpass(noise(1.6), 6000, 12000) * env(1.6, .25, .35) * .05
    st = pan(b, 0, .0008) + pan(shimmer, .3, .002)
    return fade(st, .001, .3)


# ---------- 打击音（< 80 ms） ----------
def hit_tap():   # 地面音符：干脆的木质「咔」+ 一点高频，60 ms
    sec = .065; t = t_axis(sec)
    body = np.sin(2 * np.pi * (1250 * np.exp(-t / .02) + 650) * t) * env(sec, .0004, .012)
    click = bandpass(noise(sec), 2500, 10000) * env(sec, .0002, .003)
    return fade(pan(body * .8 + click * .5, 0, 0), .0003, .012)


def hit_sky():   # 天空音符：更高、更「空」的一下，像敲到玻璃，70 ms
    sec = .075
    x = bell(2637, sec, .03, ((1, 1), (2.4, .35), (3.9, .12))) + .3 * bandpass(noise(sec), 6000, 14000) * env(sec, .0002, .004)
    return fade(pan(x, 0, .0005), .0003, .015)


def hit_hold():  # 长按 / 音弧开始：软一点、低一点的「咚」，70 ms
    sec = .075; t = t_axis(sec)
    body = np.sin(2 * np.pi * (520 * np.exp(-t / .03) + 330) * t) * env(sec, .001, .025)
    air = bandpass(noise(sec), 1500, 5000) * env(sec, .0005, .006) * .25
    return fade(pan(body + air, 0, 0), .0005, .015)


# ---------- 环境（合成版，正式版建议换录音） ----------
def amb_sea():   # 海浪：约 8 秒一涌，30 秒无缝循环
    sec = 32.0; t = t_axis(sec)
    base = noise(sec, 'pink')
    # 浪：每一涌的起伏时间不完全相同
    swell = np.zeros_like(t); s = 0.0
    while s < sec:
        period = rng.uniform(6.5, 9.5); u = (t - s) / period
        w = np.where((u >= 0) & (u < 1), np.sin(np.pi * np.clip(u, 0, 1)) ** 2.2 * np.exp(-u * 1.2), 0)
        swell += w * rng.uniform(.7, 1.0); s += period
    swell = .18 + .82 * swell / swell.max()
    fc = 350 + 2400 * swell ** 1.5           # 浪涌上来时更亮
    wash = lowpass_sweep(base, fc, None) * swell
    hiss = bandpass(noise(sec), 3000, 9000) * swell ** 2.5 * .15   # 浪退下时细碎的嘶声
    low = lowpass_sweep(noise(sec, 'brown'), np.full(len(t), 120.0), None) * .35
    l = wash + hiss + low
    r = np.roll(wash, int(.37 * SR)) * .95 + np.roll(hiss, int(.11 * SR)) + low
    st = np.stack([l, r], 1)
    return loop_seamless(st, 2.0)


def amb_rain():  # 雨：均匀的细雨 + 偶尔近处的雨滴，20 秒无缝循环
    sec = 22.0; t = t_axis(sec)
    bed = bandpass(noise(sec, 'pink'), 700, 9000) * (.85 + .15 * np.sin(2 * np.pi * t / 7.3))
    drops = np.zeros((len(t), 2))
    for _ in range(int(sec * 9)):
        s = rng.uniform(0, sec - .05); f = rng.uniform(2500, 6000); d = rng.uniform(.006, .02)
        x = np.sin(2 * np.pi * f * t_axis(.05)) * env(.05, .0005, d) * rng.uniform(.15, .5)
        drops[int(s * SR):int(s * SR) + len(x)] += pan(x, rng.uniform(-.8, .8))
    roof = lowpass_sweep(noise(sec, 'brown'), np.full(len(t), 200.0), None) * .3
    st = np.stack([bed + roof, np.roll(bed, int(.21 * SR)) + roof], 1) + drops
    return loop_seamless(st, 2.0)


SOUNDS = {
    'ui_move': (ui_move, -16), 'ui_ok': (ui_ok, -12), 'ui_back': (ui_back, -13), 'ui_page': (ui_page, -15),
    'ui_warn': (ui_warn, -12), 'ui_rank': (ui_rank, -11),
    'hit_tap': (hit_tap, -6), 'hit_sky': (hit_sky, -7), 'hit_hold': (hit_hold, -7),
    'amb_sea': (amb_sea, -9.5), 'amb_rain': (amb_rain, -15),
}


def write_ogg(path, x):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype('<i2')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        tmp = f.name
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(pcm.shape[1] if pcm.ndim == 2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    q = '4' if os.path.basename(path).startswith('amb_') else '6'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-c:a', 'libvorbis', '-q:a', q, path], check=True)
    os.unlink(tmp)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx')
    os.makedirs(out, exist_ok=True)
    for name, (fn, peak) in SOUNDS.items():
        x = normalize(fn(), peak)
        write_ogg(os.path.join(out, f'{name}.ogg'), x)
        print(f'{name}.ogg  {len(x) / SR * 1000:.0f} ms')


if __name__ == '__main__':
    main()
