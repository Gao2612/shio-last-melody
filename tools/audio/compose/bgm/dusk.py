"""剧情 BGM「dusk」：黄昏的海，怀念、温柔（序章、第三章、终章的黄昏；标题·第三章进度）。F 大调，76 BPM。
引子（尼龙吉他 + 铺底）→ A 钢琴旋律 → A' 双簧管接旋律、刷子鼓轻轻进 → B 转到关系小调 Dm、弦乐唱 → A'' 钢琴 + 弦乐和声 → 尾句。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from piece import make

A = [['Fmaj7'], ['Am7'], ['Bbmaj7'], ['C7sus4', 'C7'], ['Dm7'], ['Am7'], ['Gm7'], ['Bb/C', 'C7']]
CFG = dict(key='F', mode='major', bpm=76, seed=33, mel_range=(65, 81), mel_start=72,
  ins={'lead':('piano', 98, 60, 78), 'oboe':('oboe', 76, 78, 85), 'gt':('nylon', 74, 38, 60), 'str':('slowstr', 76, 70, 100), 'pad':('warmpad', 50, 64, 100),
       'bass':('abass', 84, 64, 30), 'harp':('harp', 62, 30, 90), 'drums':(40, 56, 64, 45)},
  sections={'intro':[['Bbmaj7'], ['Am7'], ['Gm7'], ['C7sus4', 'C7']], 'A':A,
            'B':[['Dm7'], ['Bbmaj7'], ['Gm7'], ['A7'], ['Dm7'], ['Bbmaj7'], ['Gm7'], ['C7sus4', 'C7']], 'turn':[['Bbmaj7'], ['Am7'], ['Gm7'], ['C7sus4']]},
  rhythms=[[[(0, 1), (1, 1), (2, 1.5), (3.5, .5)], [(0, 2), (2, 1), (3, 1)]],
           [[(.5, .5), (1, .5), (1.5, 1.5), (3, 1)], [(0, 1.5), (1.5, .5), (2, 2)]],
           [[(0, 2), (2, 1), (3, 1)], [(0, 4)]]],
  form=[dict(name='intro', dyn=52, tex={'comp':('arp8', 'gt'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=56, rhythm=0, tex={'lead':'lead', 'comp':('arp8', 'gt'), 'comp2':('pad', 'pad'), 'bass':('rf', 'bass')}),
        dict(name='A', dyn=60, rhythm=1, tex={'lead':'oboe', 'comp':('arp8', 'gt'), 'comp2':('arp8', 'harp'), 'bass':('rf', 'bass'), 'drums':'half', 'fill':True}),
        dict(name='B', dyn=60, rhythm=2, mel_shift=-12, tex={'lead':'str', 'comp':('arp8', 'gt'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass'), 'drums':'swirl'}),
        dict(name='A', dyn=64, rhythm=0, mel_shift=5, tex={'lead':'lead', 'harm':'str', 'comp':('arp8', 'gt'), 'comp2':('arp8', 'harp'), 'bass':('walk', 'bass'), 'drums':'half', 'crash':True}),
        dict(name='turn', dyn=52, tex={'comp':('arp8', 'gt'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')})])

if __name__ == '__main__':
    print('%d bars, %.1f s' % make(CFG, sys.argv[1] if len(sys.argv) > 1 else 'dusk.ogg'))
