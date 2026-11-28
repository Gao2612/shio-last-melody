"""编曲小工具：用代码写乐谱（和弦、旋律、分解和弦），输出 MIDI，再用 FluidSynth + FluidR3_GM（MIT 授权）渲染。
循环 BGM：渲染三遍，取中间一遍，余音自然接回开头，首尾无缝。
"""
import os, random, subprocess, tempfile, wave
import numpy as np, mido

SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
TPB = 480
NOTE = {'C':0, 'C#':1, 'Db':1, 'D':2, 'D#':3, 'Eb':3, 'E':4, 'F':5, 'F#':6, 'Gb':6, 'G':7, 'G#':8, 'Ab':8, 'A':9, 'A#':10, 'Bb':10, 'B':11}
QUAL = {'maj7':[0, 4, 7, 11], 'm7':[0, 3, 7, 10], '7':[0, 4, 7, 10], 'sus4':[0, 5, 7], '7sus4':[0, 5, 7, 10], 'add9':[0, 4, 7, 14], 'm9':[0, 3, 7, 10, 14], 'maj9':[0, 4, 7, 11, 14],
        '':[0, 4, 7], 'm':[0, 3, 7], '6':[0, 4, 7, 9], 'm6':[0, 3, 7, 9], 'dim7':[0, 3, 6, 9], 'm7b5':[0, 3, 6, 10], '9':[0, 4, 7, 10, 14], 'sus2':[0, 2, 7]}


def chord(sym):
    """'Bbmaj7' / 'F7' / 'Gm7' / 'F/A' → (根音 pc, [音程], 低音 pc)"""
    bass = None
    if '/' in sym: sym, b = sym.split('/'); bass = NOTE[b]
    r = sym[:2] if len(sym) > 1 and sym[1] in '#b' else sym[:1]
    q = sym[len(r):]
    root = NOTE[r]
    return root, QUAL[q], root if bass is None else bass


class Song:
    def __init__(self, bpm, beats_per_bar=4, seed=1):
        self.bpm, self.bpb, self.tracks, self.rng = bpm, beats_per_bar, {}, random.Random(seed)

    def track(self, name, program, channel, volume=100, pan=64, reverb=60, chorus=0):
        self.tracks[name] = dict(program=program, ch=channel, vol=volume, pan=pan, rev=reverb, cho=chorus, notes=[])
        return name

    def note(self, tr, beat, pitch, dur, vel=80, human=True):
        if human:
            beat += self.rng.uniform(-.012, .012); vel = max(1, min(127, int(vel + self.rng.uniform(-6, 6))))
        self.tracks[tr]['notes'].append((beat, pitch, dur, vel))

    def to_midi(self, path, repeat=1, length_beats=None):
        mid = mido.MidiFile(ticks_per_beat=TPB); meta = mido.MidiTrack(); mid.tracks.append(meta)
        meta.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm)))
        for t in self.tracks.values():
            tr = mido.MidiTrack(); mid.tracks.append(tr); ch = t['ch']
            ev = [(0, mido.Message('program_change', program=t['program'], channel=ch))]
            for cc, v in ((7, t['vol']), (10, t['pan']), (91, t['rev']), (93, t['cho'])): ev.append((0, mido.Message('control_change', control=cc, value=v, channel=ch)))
            for k in range(repeat):
                off = k * (length_beats or 0)
                for b, p, d, v in t['notes']:
                    s = max(0, int((b + off) * TPB)); e = max(s + 1, int((b + off + d) * TPB))
                    ev.append((s, mido.Message('note_on', note=p, velocity=v, channel=ch)))
                    ev.append((e, mido.Message('note_off', note=p, velocity=0, channel=ch)))
            ev.sort(key=lambda x: (x[0], x[1].type == 'note_on'))
            last = 0
            for at, m in ev: m.time = at - last; last = at; tr.append(m)
        mid.save(path)


def render(song, out_ogg, bars, loop=False, lufs=-20.0, tail_sec=4.0, sr=48000):
    """loop=True：渲染三遍取中间一遍（无缝循环）；否则渲染一遍并留 tail_sec 秒余音"""
    beats = bars * song.bpb; sec_per_beat = 60 / song.bpm; L = int(round(beats * sec_per_beat * sr))
    tmp = tempfile.mkdtemp(); mid = os.path.join(tmp, 's.mid'); wav = os.path.join(tmp, 's.wav')
    song.to_midi(mid, repeat=3 if loop else 1, length_beats=beats)
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', str(sr), '-F', wav, SF2, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open(wav) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float32) / 32768
    if loop: x = x[L:2 * L]
    else:
        x = x[:L + int(tail_sec * sr)]; f = int(tail_sec * sr); x[-f:] *= np.linspace(1, 0, f)[:, None] ** 2
    pk = np.abs(x).max(); x = x / pk * .7 if pk > 0 else x
    raw = os.path.join(tmp, 'n.wav')
    with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    # 响度：两遍 loudnorm 做线性增益（不压缩动态），再限幅到 -1 dBTP
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    import json; j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
    gain = lufs - float(j['input_i'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.89:level=false:latency=1', '-c:a', 'libvorbis', '-q:a', '6', out_ogg], check=True)
    return len(x) / sr
