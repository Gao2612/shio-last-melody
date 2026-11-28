"""六首插曲（剧情中途一起弹）：节拍清楚、速度固定、开头 2 小节引入（带数拍）、主题 → 强化 → 尾声，结尾干净收住。
每首的段落起始小节写进 src/data.js 的 bars（谱面的光效强度按段落变化）。用法：python3 interludes.py <输出目录> [I-1 ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__)); from piece import Piece, render


def rep(prog, n): return [prog[i % len(prog)] for i in range(n)]


def cfg(key, mode, bpm, seed, ins, intro, theme, build, outro, bars, tex_intro, tex_theme, tex_build, tex_outro, rhythms, mel=(65, 81), swing=0, dyn=(56, 62, 70, 56)):
    n_i, n_t, n_b, n_o = bars
    return dict(key=key, mode=mode, bpm=bpm, seed=seed, ins=ins, rhythms=rhythms, mel_range=mel, mel_start=mel[0] + 7, swing=swing, sections={},
                form=[dict(name='intro', prog=rep(intro, n_i), dyn=dyn[0], tex=tex_intro),
                      dict(name='theme', prog=rep(theme, n_t), dyn=dyn[1], rhythm=0, tex=tex_theme),
                      dict(name='build', prog=rep(build, n_b), dyn=dyn[2], rhythm=1, mel_shift=5, tex=tex_build),
                      dict(name='outro', prog=rep(outro, n_o), dyn=dyn[3], rhythm=2, tex=tex_outro)]), [1, 1 + n_i, 1 + n_i + n_t, 1 + n_i + n_t + n_b]


R_BRIGHT = [[[(0, .5), (.5, .5), (1, 1), (2, .5), (2.5, .5), (3, 1)], [(0, 1), (1, .5), (1.5, .5), (2, 2)]],
            [[(0, .5), (.5, .5), (1, .5), (1.5, .5), (2, 1), (3, .5), (3.5, .5)], [(0, 1), (1, 1), (2, 1.5), (3.5, .5)]],
            [[(0, 2), (2, 2)], [(0, 4)]]]
R_CALM = [[[(0, 1), (1, 1), (2, 1.5), (3.5, .5)], [(0, 2), (2, 2)]],
          [[(0, .5), (.5, .5), (1, 1), (2, 1), (3, 1)], [(0, 1.5), (1.5, .5), (2, 2)]],
          [[(0, 2), (2, 2)], [(0, 4)]]]
CLICK = {'drums':'click'}

PIECES = {
 'I-1': cfg('E', 'major', 128, 101, {'lead':('musicbox', 96, 64, 70), 'bell':('glock', 78, 84, 85), 'pno':('bright', 84, 52, 60), 'bass':('fbass', 90, 64, 20), 'drums':(0, 82, 64, 30)},
   [['Emaj7'], ['A/E']], [['E'], ['C#m7'], ['Amaj7'], ['B7']], [['Amaj7'], ['B/A'], ['G#m7'], ['C#m7'], ['F#m7'], ['B7sus4'], ['E/G#'], ['B7']], [['Amaj7'], ['B7sus4', 'B7'], ['E'], ['E']], (2, 16, 16, 6),
   {'comp':('block', 'pno'), **CLICK}, {'lead':'lead', 'comp':('sync', 'pno'), 'comp2':('sparkle', 'bell'), 'bass':('walk', 'bass'), 'drums':'pop'},
   {'lead':'lead', 'harm':'bell', 'comp':('arp8', 'pno'), 'bass':('walk', 'bass'), 'drums':'four', 'crash':True}, {'lead':'bell', 'comp':('block', 'pno'), 'bass':('long', 'bass'), 'drums':'pop'}, R_BRIGHT, mel=(68, 84)),
 'I-2': cfg('Eb', 'major', 96, 102, {'lead':('piano', 100, 60, 65), 'ep':('ep', 70, 70, 60), 'vib':('vibes', 74, 80, 80), 'bass':('abass', 92, 64, 25), 'drums':(40, 78, 64, 35)},
   [['Ebmaj7'], ['Cm7', 'F7']], [['Ebmaj7'], ['Cm7'], ['Fm7'], ['Bb7']], [['Abmaj7'], ['Db9'], ['Gm7'], ['C7'], ['Fm7'], ['Bb7'], ['Ebmaj7'], ['Bb7']], [['Abmaj7'], ['Bb7'], ['Ebmaj7']], (2, 12, 12, 6),
   {'comp':('block', 'ep'), **CLICK}, {'lead':'lead', 'comp':('sync', 'ep'), 'bass':('walk', 'bass'), 'drums':'brush'},
   {'lead':'lead', 'harm':'vib', 'comp':('sync', 'ep'), 'bass':('walk', 'bass'), 'drums':'brush', 'crash':True, 'fill':True}, {'lead':'vib', 'comp':('block', 'ep'), 'bass':('long', 'bass'), 'drums':'swirl'}, R_BRIGHT, swing=.08),
 'I-3': cfg('C', 'major', 84, 103, {'lead':('piano', 100, 62, 75), 'lh':('piano', 84, 56, 75), 'str':('slowstr', 60, 64, 100), 'bass':('abass', 70, 64, 40), 'drums':(0, 70, 64, 30)},
   [['Cmaj7'], ['G/B']], [['Am7'], ['Fmaj7'], ['C/E'], ['G7sus4', 'G7']], [['Fmaj7'], ['G/F'], ['Em7'], ['Am7'], ['Dm7'], ['G7']], [['Fmaj7'], ['Gsus4'], ['C'], ['C']], (2, 10, 10, 4),
   {'comp':('arp8', 'lh'), **CLICK}, {'lead':'lead', 'comp':('arp8', 'lh'), 'bass':('long', 'bass'), 'drums':'shaker'},
   {'lead':'lead', 'comp':('arp8', 'lh'), 'comp2':('pad', 'str'), 'bass':('rf', 'bass'), 'drums':'shaker'}, {'lead':'lead', 'comp':('arp8', 'lh'), 'bass':('long', 'bass')}, R_CALM, mel=(64, 79)),
 'I-4': cfg('A', 'major', 140, 104, {'lead':('piano', 96, 60, 55), 'uke':('nylon', 84, 36, 45), 'mar':('marimba', 80, 84, 60), 'bass':('fbass', 92, 64, 20), 'drums':(0, 86, 64, 25)},
   [['A'], ['E/G#']], [['A'], ['E'], ['F#m7'], ['D'], ['A'], ['E'], ['D'], ['E7']], [['D'], ['E'], ['C#m7'], ['F#m7'], ['Bm7'], ['E7'], ['A'], ['E7']], [['D'], ['E7'], ['A'], ['A']], (2, 16, 16, 8),
   {'comp':('strum', 'uke'), **CLICK}, {'lead':'lead', 'comp':('strum', 'uke'), 'comp2':('arp8', 'mar'), 'bass':('walk', 'bass'), 'drums':'pop'},
   {'lead':'lead', 'harm':'mar', 'comp':('strum', 'uke'), 'bass':('walk', 'bass'), 'drums':'four', 'crash':True, 'fill':True}, {'lead':'mar', 'comp':('strum', 'uke'), 'bass':('rf', 'bass'), 'drums':'pop'}, R_BRIGHT, mel=(69, 85)),
 'I-5': cfg('D', 'minor', 88, 105, {'lead':('piano', 98, 62, 85), 'pad':('halo', 56, 64, 100), 'str':('slowstr', 66, 64, 100), 'harp':('harp', 70, 40, 90), 'bass':('abass', 76, 64, 40), 'drums':(0, 70, 64, 40)},
   [['Dm9'], ['Bbmaj7']], [['Dm9'], ['Bbmaj7'], ['Gm7'], ['A7sus4', 'A7']], [['Bbmaj7'], ['C'], ['Am7'], ['Dm7'], ['Gm7'], ['A7']], [['Bbmaj7'], ['A7sus4'], ['Dm9']], (2, 12, 12, 4),
   {'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), **CLICK}, {'lead':'lead', 'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass'), 'drums':'shaker'},
   {'lead':'lead', 'harm':'str', 'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), 'bass':('rf', 'bass'), 'drums':'half'}, {'lead':'lead', 'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}, R_CALM, mel=(62, 78)),
 'I-6': cfg('C', 'major', 112, 106, {'lead':('piano', 100, 60, 60), 'lh':('piano', 86, 54, 60), 'str':('strings', 68, 70, 90), 'bass':('fbass', 86, 64, 25), 'drums':(0, 76, 64, 30)},
   [['C'], ['G/B']], [['C'], ['Am7'], ['Fmaj7'], ['G7']], [['Fmaj7'], ['G'], ['Em7'], ['Am7'], ['Dm7'], ['G7sus4', 'G7']], [['Fmaj7'], ['G7'], ['C']], (2, 12, 12, 6),
   {'comp':('block', 'lh'), **CLICK}, {'lead':'lead', 'comp':('arp8', 'lh'), 'bass':('rf', 'bass'), 'drums':'half'},
   {'lead':'lead', 'comp':('arp8', 'lh'), 'comp2':('pad', 'str'), 'bass':('walk', 'bass'), 'drums':'pop', 'crash':True, 'fill':True}, {'lead':'lead', 'comp':('block', 'lh'), 'bass':('long', 'bass'), 'drums':'half'}, R_BRIGHT),
}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'; which = sys.argv[2:] or list(PIECES)
    for no in which:
        c, bars = PIECES[no]; song, n = Piece(c).build()
        sec = render(song, os.path.join(out, f'interlude-{no[-1]}.ogg'), n, loop=False, lufs=-14, tail_sec=1.8)
        print(f'{no}: {c["bpm"]} BPM, {n} bars, {sec:.1f} s, section bars {bars}')
