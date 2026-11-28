"""剧情 BGM「spring」：春天、重新开始，明亮但轻（Happy End 春天的海边；Happy End 之后的标题）。G 大调，96 BPM。
引子（钟琴 + 钢琴分解）→ A 钢琴旋律、刷子鼓 → A' 长笛接旋律、木吉他扫弦 → B 弦乐唱、转到下属 → A'' 钢琴 + 长笛和声 + 钟琴、鼓更完整 → 尾句。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from piece import make

A = [['Gmaj7'], ['D/F#'], ['Em7'], ['Cmaj7', 'D7'], ['Gmaj7'], ['Bm7'], ['Cmaj7'], ['Am7', 'D7']]
CFG = dict(key='G', mode='major', bpm=96, seed=55, mel_range=(67, 83), mel_start=71, swing=.04,
  ins={'lead':('piano', 98, 58, 72), 'fl':('flute', 82, 80, 85), 'arp':('piano', 72, 50, 72), 'gt':('steel', 70, 36, 55), 'str':('strings', 74, 70, 95),
       'glock':('glock', 60, 88, 100), 'bass':('fbass', 86, 64, 25), 'drums':(40, 66, 64, 40)},
  sections={'intro':[['Cmaj7'], ['D/C'], ['Bm7'], ['Am7', 'D7']], 'A':A,
            'B':[['Cmaj7'], ['D/C'], ['Bm7'], ['Em7'], ['Am7'], ['D7'], ['Gmaj7'], ['Am7', 'D7sus4']], 'turn':[['Cmaj7'], ['Bm7'], ['Am7'], ['D7sus4']]},
  rhythms=[[[(0, .5), (.5, .5), (1, 1), (2, .5), (2.5, .5), (3, 1)], [(0, 1.5), (1.5, .5), (2, 2)]],
           [[(0, 1), (1, .5), (1.5, 1), (2.5, .5), (3, 1)], [(0, 1), (1, 1), (2, 2)]],
           [[(0, 2), (2, 2)], [(0, 1), (1, 1), (2, 2)]]],
  form=[dict(name='intro', dyn=54, tex={'comp':('arp8', 'arp'), 'comp2':('sparkle', 'glock'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=58, rhythm=0, tex={'lead':'lead', 'comp':('arp8', 'arp'), 'bass':('rf', 'bass'), 'drums':'shaker'}),
        dict(name='A', dyn=62, rhythm=1, tex={'lead':'fl', 'comp':('strum', 'gt'), 'comp2':('arp8', 'arp'), 'bass':('walk', 'bass'), 'drums':'brush', 'fill':True}),
        dict(name='B', dyn=62, rhythm=2, mel_shift=-12, tex={'lead':'str', 'comp':('arp8', 'arp'), 'comp2':('strum', 'gt'), 'bass':('rf', 'bass'), 'drums':'half'}),
        dict(name='A', dyn=68, rhythm=0, mel_shift=5, tex={'lead':'lead', 'harm':'fl', 'comp':('strum', 'gt'), 'comp2':('sparkle', 'glock'), 'bass':('walk', 'bass'), 'drums':'pop', 'crash':True, 'fill':True}),
        dict(name='turn', dyn=56, tex={'comp':('arp8', 'arp'), 'comp2':('sparkle', 'glock'), 'bass':('long', 'bass')})])

if __name__ == '__main__':
    print('%d bars, %.1f s' % make(CFG, sys.argv[1] if len(sys.argv) > 1 else 'spring.ogg'))
