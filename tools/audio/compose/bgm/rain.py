"""剧情 BGM「rain」：雨天的医院、窗边，安静、有点冷（第二章；标题·第二章进度）。G 小调，72 BPM，没有鼓。
引子（钢琴单音 + 弦乐长音）→ A 钢琴旋律、钢琴左手分解 → A' 大提琴接旋律、钢片琴像雨滴 → B 转到 E♭、有一点暖（「没说完的话」）→ A'' 钢琴 + 中提琴和声 → 尾句停在属和弦，接回开头。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from piece import make

A = [['Gm9'], ['Ebmaj7'], ['Cm7'], ['D7'], ['Gm7'], ['Bbmaj7'], ['Ebmaj7'], ['Am7b5', 'D7']]
CFG = dict(key='G', mode='minor', bpm=72, seed=21, mel_range=(62, 79), mel_start=67, comp_range=(50, 67),
  ins={'lead':('piano', 100, 60, 80), 'lh':('piano', 80, 56, 80), 'cello':('cello', 84, 46, 90), 'viola':('viola', 66, 70, 90), 'cel':('celesta', 52, 86, 100),
       'str':('slowstr', 72, 64, 100), 'pad':('warmpad', 50, 64, 100), 'bass':('abass', 70, 64, 40)},
  sections={'intro':[['Gm9'], ['Ebmaj7'], ['Cm7'], ['D7sus4', 'D7']], 'A':A,
            'B':[['Ebmaj7'], ['Bb/D'], ['Cm7'], ['F7'], ['Bbmaj7'], ['Gm7'], ['Cm7'], ['D7sus4', 'D7']], 'turn':[['Ebmaj7'], ['Cm7'], ['Am7b5'], ['D7sus4', 'D7']]},
  rhythms=[[[(0, 1.5), (1.5, .5), (2, 1), (3, 1)], [(0, 2), (2, 1), (3, 1)]],
           [[(.5, .5), (1, 1.5), (2.5, .5), (3, 1)], [(0, 3), (3, 1)]],
           [[(0, 2), (2, 2)], [(0, 3), (3, 1)]]],
  form=[dict(name='intro', dyn=50, tex={'comp':('arp8', 'lh'), 'comp2':('pad', 'str'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=54, rhythm=0, tex={'lead':'lead', 'comp':('arp8', 'lh'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=56, rhythm=1, mel_shift=-12, tex={'lead':'cello', 'comp':('arp8', 'lh'), 'comp2':('sparkle', 'cel'), 'bass':('long', 'bass')}),
        dict(name='B', dyn=60, rhythm=2, tex={'lead':'lead', 'comp':('arp8', 'lh'), 'comp2':('pad', 'str'), 'bass':('rf', 'bass')}),
        dict(name='A', dyn=62, rhythm=0, mel_shift=2, tex={'lead':'lead', 'harm':'viola', 'comp':('arp8', 'lh'), 'comp2':('pad', 'str'), 'bass':('rf', 'bass')}),
        dict(name='turn', dyn=50, tex={'comp':('arp8', 'lh'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')})])

if __name__ == '__main__':
    print('%d bars, %.1f s' % make(CFG, sys.argv[1] if len(sys.argv) > 1 else 'rain.ogg'))
