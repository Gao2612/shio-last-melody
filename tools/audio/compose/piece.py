"""通用编曲器：用一份「配置」描述一首曲子（调、和声、段落、各段的配器与织体、旋律动机），生成 MIDI 并渲染。
旋律按规则生成：强拍落和弦音、弱拍用音阶经过音、两小节一个乐句、前句 / 后句同节奏不同落音、句尾落根音或三音；
同一首曲子共用一组节奏动机，所以听起来是「一首歌」而不是随机音符。daily v2 是手写的，其余曲子用这个生成器。
"""
import random
from lib import Song, chord, render, NOTE

SCALES = {'major':[0, 2, 4, 5, 7, 9, 11], 'minor':[0, 2, 3, 5, 7, 8, 10], 'dorian':[0, 2, 3, 5, 7, 9, 10]}
GM = {'piano':0, 'bright':1, 'ep':4, 'harp':46, 'celesta':8, 'glock':9, 'vibes':11, 'marimba':12, 'nylon':24, 'steel':25, 'clean':27,
      'abass':32, 'fbass':33, 'strings':48, 'slowstr':49, 'cello':42, 'viola':41, 'violin':40, 'flute':73, 'oboe':68, 'clarinet':71, 'whistle':78,
      'warmpad':89, 'polysynth':90, 'choirpad':91, 'bowed':92, 'halo':94, 'sweep':95, 'musicbox':10, 'kalimba':108, 'horn':60, 'recorder':74, 'ocarina':79}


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


class Piece:
    def __init__(self, cfg):
        self.c = cfg; self.rng = random.Random(cfg.get('seed', 1))
        self.key = NOTE[cfg['key']]; self.scale = [(self.key + x) % 12 for x in SCALES[cfg.get('mode', 'major')]]
        self.bpb = cfg.get('bpb', 4)

    # ---------- 旋律 ----------
    def scale_notes(self, lo, hi): return [p for p in range(lo, hi + 1) if p % 12 in self.scale]

    def nearest(self, target, pool): return min(pool, key=lambda p: (abs(p - target), p))

    def phrase(self, bars, rhythm, lo, hi, start, cadence):
        """bars：[(和弦音 pcs, 根音 pc)]；rhythm：每小节一份 [(拍, 时值)]。
        先定轮廓（从起音上行到乐句 60% 处的高点，再落下来），再把每个音落到音阶上：强拍和长音落和弦音，其余用音阶经过音；不连续重复同一个音。"""
        sc = self.scale_notes(lo, hi); idx = lambda p: min(range(len(sc)), key=lambda k: abs(sc[k] - p))
        slots = [(bi, bt, d) for bi in range(len(bars)) for bt, d in rhythm[bi % len(rhythm)]]
        n = len(slots); s0 = idx(start); peak = min(len(sc) - 1, s0 + self.rng.randint(3, 6)); end = max(0, s0 + self.rng.randint(-2, 1))
        out = []; cur = start
        for k, (bi, bt, d) in enumerate(slots):
            x = k / max(1, n - 1); pos = .6
            g = s0 + (peak - s0) * (x / pos) if x <= pos else peak + (end - peak) * ((x - pos) / (1 - pos))
            g += self.rng.choice([0, 0, 1, -1])
            target = sc[max(0, min(len(sc) - 1, int(round(g))))]
            pcs = bars[bi][0]; strong = abs(bt - round(bt)) < 1e-6 and int(round(bt)) % 2 == 0
            chord_pool = [p for p in sc if p % 12 in pcs] + [p for p in range(lo, hi + 1) if p % 12 in pcs and p not in sc]
            if k == n - 1: pool = [p for p in chord_pool if p % 12 in cadence] or chord_pool
            elif strong or d >= 1: pool = chord_pool
            else: pool = sc
            cand = [p for p in pool if p != cur] or pool
            p = min(cand, key=lambda q: (abs(q - target) + (3 if abs(q - cur) > 7 else 0), q))
            out.append((bi * self.bpb + bt, p, d)); cur = p
        return out, cur

    # ---------- 生成 ----------
    def build(self):
        c = self.c; s = Song(c['bpm'], beats_per_bar=self.bpb, seed=c.get('seed', 1))
        ins = {}; ch = 0
        for role, (name, vol, pan, rev) in c['ins'].items():
            if role == 'drums': s.tracks['drums'] = dict(program=name, ch=9, vol=vol, pan=pan, rev=rev, cho=0, notes=[]); continue
            ins[role] = s.track(role, GM[name], ch, volume=vol, pan=pan, reverb=rev, chorus=30 if name in ('ep', 'strings', 'warmpad') else 0); ch += 1
            if ch == 9: ch = 10
        bar = 0; prev = None; motifs = c['rhythms']; mel_lo, mel_hi = c.get('mel_range', (65, 81)); last_note = c.get('mel_start', mel_lo + 7)
        swing = c.get('swing', 0)
        sw = lambda b: b + (swing if abs((b * 2) % 2 - 1) < 1e-6 else 0)
        for sec in c['form']:
            name, prog = sec['name'], c['sections'][sec['name']] if 'prog' not in sec else sec['prog']
            dyn = sec.get('dyn', 60); tex = sec['tex']
            # 旋律：按两小节一句生成，前后句节奏相同
            parsed = []
            for cs in prog:
                for sym in cs: pass
                r, iv, b = chord(cs[0]); parsed.append(([(r + x) % 12 for x in iv], r))
            mel = []
            if 'lead' in tex:
                rh = motifs[sec.get('rhythm', 0) % len(motifs)]
                for p0 in range(0, len(prog), 2):
                    seg = parsed[p0:p0 + 2]
                    last = p0 + 2 >= len(prog)
                    cad = [self.key] if last else [parsed[min(p0 + 1, len(parsed) - 1)][1], (parsed[min(p0 + 1, len(parsed) - 1)][1] + 4) % 12]
                    ph, last_note = self.phrase(seg, rh, mel_lo + sec.get('mel_shift', 0), mel_hi + sec.get('mel_shift', 0), last_note, cad)
                    mel += [((bar + p0) * self.bpb + b, p, d) for b, p, d in ph]
            for bt, p, d in mel:
                s.note(ins[tex['lead']], sw(bt), p, d * .95, dyn + 20)
                if 'harm' in tex:
                    q = p - 3 if p % 12 not in self.scale else p - ((p % 12 - self.scale[(self.scale.index(p % 12) - 2) % 7]) % 12)
                    s.note(ins[tex['harm']], sw(bt), q, d * .95, dyn + 4)
            for i, cs in enumerate(prog):
                b0 = (bar + i) * self.bpb; n = len(cs); seg_len = self.bpb / n
                for j, sym in enumerate(cs):
                    root, iv, bass = chord(sym); pcs = [(root + x) % 12 for x in iv]; t0 = b0 + j * seg_len
                    v = voicing(pcs, prev, *c.get('comp_range', (52, 70))); prev = v
                    self.comp(s, ins, tex, v, t0, seg_len, dyn, sw)
                    self.bass(s, ins, tex, root, bass, iv, t0, seg_len, dyn, sw, prog, i, j)
                self.drums(s, tex, b0, dyn, sw, last=i == len(prog) - 1, first=i == 0)
            bar += len(prog)
        return s, bar

    def comp(self, s, ins, tex, v, t0, L, dyn, sw):
        for role in ('comp', 'comp2'):
            if role not in tex: continue
            kind, inst = tex[role] if isinstance(tex[role], tuple) else ('block', tex[role])
            I = ins[inst]
            if kind == 'block':
                for x in v: s.note(I, t0, x, L - .05, dyn - 6)
            elif kind == 'pulse':      # 每拍轻按
                for k in range(int(L)):
                    for x in v[1:]: s.note(I, t0 + k, x, .8, dyn - (6 if k == 0 else 14))
            elif kind == 'sync':       # 切分：1、2&、4
                pat = [(0, 1.3), (1.5, .9), (3, .8)] if L >= 4 else [(0, L - .2)]
                for at, d in pat:
                    for x in v: s.note(I, sw(t0 + at), x, d, dyn - (4 if at == 0 else 12))
            elif kind in ('arp8', 'arp16', 'arp3'):
                step = {'arp8':.5, 'arp16':.25, 'arp3':1 / 3}[kind]; up = [v[0] - 12, v[1], v[2], v[-1], v[2], v[1]] if kind != 'arp3' else [v[0] - 12, v[1], v[2]]
                for k in range(int(round(L / step))): s.note(I, sw(t0 + k * step), up[k % len(up)], step * 1.6, dyn - 10 - (5 if k % 2 else 0))
            elif kind == 'strum':      # 2、4 拍扫弦
                for at in [a for a in (1, 3) if a < L]:
                    for k, x in enumerate(v): s.note(I, t0 + at + k * .02, x, .4, dyn - 12)
            elif kind == 'pad':
                for x in v[:3]: s.note(I, t0, x, L, dyn - 18, human=False)
            elif kind == 'sparkle':    # 高音区点缀：每小节第一拍和第三拍后半拍
                for at in [a for a in (0, 2.5) if a < L]: s.note(I, t0 + at, v[(int(at) + 1) % len(v)] + 24, 1, dyn - 8)

    def bass(self, s, ins, tex, root, bass, iv, t0, L, dyn, sw, prog, i, j):
        if 'bass' not in tex: return
        kind, inst = tex['bass']; I = ins[inst]; lo = self.c.get('bass_lo', 33)
        br = lo + (bass - lo) % 12; fifth = br + 7 if br + 7 < lo + 19 else br - 5
        if kind == 'long': s.note(I, t0, br, L - .1, dyn + 14)
        elif kind == 'rf':
            s.note(I, t0, br, L / 2 - .1, dyn + 16)
            if L >= 4: s.note(I, t0 + 2, fifth, 1.8, dyn + 8)
        elif kind == 'walk':
            s.note(I, t0, br, .9, dyn + 18)
            if L >= 4:
                s.note(I, sw(t0 + 1.5), fifth, .5, dyn + 6); s.note(I, t0 + 2, fifth, .9, dyn + 10)
                nxt = prog[(i + 1) % len(prog)][0] if j == len(prog[i]) - 1 else prog[i][j + 1]
                nr = lo + (chord(nxt)[2] - lo) % 12
                s.note(I, sw(t0 + 3.5), nr - 1 if (nr - br) % 12 < 6 else nr + 1, .5, dyn + 6)
            else: s.note(I, sw(t0 + 1.5), fifth, .5, dyn + 6)
        elif kind == 'pedal': s.note(I, t0, lo + (self.key - lo) % 12, L - .1, dyn + 12)

    def drums(self, s, tex, b0, dyn, sw, last, first):
        k = tex.get('drums')
        if not k: return
        n = lambda t, p, v: s.note('drums', t, p, .25, max(1, v))
        if k in ('brush', 'pop'):
            hat = 42 if k == 'brush' else 42
            for e in range(8): n(sw(b0 + e * .5), hat, dyn - 20 + (8 if e % 2 == 0 else 0))
            n(b0, 36, dyn + 4); n(b0 + 2.5, 36, dyn - 8)
            for t in (1, 3): n(b0 + t, 38, dyn - (2 if k == 'pop' else 4))
        elif k == 'half':
            n(b0, 36, dyn); n(b0 + 2, 38, dyn - 4)
            for e in range(4): n(b0 + e, 42, dyn - 18)
        elif k == 'shaker':
            for e in range(8): n(sw(b0 + e * .5), 70, dyn - 24 + (6 if e % 2 else 0))
        elif k == 'four':   # 四拍底鼓 + 反拍镲（插曲、舞曲感）
            for t in range(4): n(b0 + t, 36, dyn + 2); n(b0 + t + .5, 46 if t % 2 else 42, dyn - 12)
            for t in (1, 3): n(b0 + t, 39, dyn - 6)
        elif k == 'click':  # 引入：四拍数拍（边击），最后一拍重一点
            for t in range(4): n(b0 + t, 37, dyn + (6 if t == 0 else 0))
        elif k == 'swirl':
            n(b0, 40, dyn - 12); n(b0, 36, dyn - 8)
        if first and tex.get('crash'): n(b0, 49, dyn - 8)
        if last and tex.get('fill'):
            for e, p in enumerate((38, 38, 47, 45)): n(b0 + 2 + e * .5, p, dyn - 8 + e * 3)


def make(cfg, out, loop=True, lufs=-20):
    song, bars = Piece(cfg).build()
    return bars, render(song, out, bars, loop=loop, lufs=lufs)
