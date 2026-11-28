"""剧情 BGM「morning」：清晨的海边小城，清爽、刚醒（第一、三章的早上；标题·序章进度）。D 大调，80 BPM。
引子（竖琴分解 + 铺底）→ A 钢琴旋律、尼龙吉他分解和弦 → A' 长笛接旋律、钢琴下方三度 → B 弦乐唱、转到下属方向 → A'' 钢琴高八度 + 长笛和声 + 钟琴 → 尾句。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from piece import make

A = [['Dmaj7'], ['F#m7'], ['Gmaj7'], ['A7'], ['Bm7'], ['F#m7'], ['Em7'], ['A7sus4', 'A7']]
CFG = dict(key='D', mode='major', bpm=80, seed=5, mel_range=(66, 81), mel_start=69, swing=0,
  ins={'lead':('piano', 98, 58, 70), 'fl':('flute', 80, 80, 85), 'gt':('nylon', 76, 40, 60), 'harp':('harp', 72, 30, 85), 'str':('slowstr', 74, 70, 100),
       'pad':('warmpad', 52, 64, 100), 'bass':('abass', 86, 64, 30), 'glock':('glock', 54, 88, 100), 'drums':(40, 60, 64, 40)},
  sections={'intro':[['Dmaj7'], ['Gmaj7'], ['Em7'], ['A7sus4', 'A7']], 'A':A,
            'B':[['Gmaj7'], ['A/G'], ['F#m7'], ['Bm7'], ['Em7'], ['A/C#'], ['D/F#'], ['Em7', 'A7']], 'turn':[['Gmaj7'], ['F#m7'], ['Em7'], ['A7sus4']]},
  rhythms=[[[(0, 1), (1, .5), (1.5, .5), (2, 1.5), (3.5, .5)], [(0, 1.5), (1.5, .5), (2, 2)]],
           [[(.5, .5), (1, 1), (2, .5), (2.5, .5), (3, 1)], [(0, 1), (1, 1), (2, 2)]],
           [[(0, 2), (2, 1), (3, 1)], [(0, 3), (3, 1)]]],
  form=[dict(name='intro', dyn=52, tex={'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=56, rhythm=0, tex={'lead':'lead', 'comp':('arp8', 'gt'), 'comp2':('pad', 'pad'), 'bass':('rf', 'bass'), 'drums':'shaker'}),
        dict(name='A', dyn=60, rhythm=1, tex={'lead':'fl', 'harm':'lead', 'comp':('arp8', 'gt'), 'comp2':('strum', 'harp'), 'bass':('walk', 'bass'), 'drums':'brush', 'fill':True}),
        dict(name='B', dyn=58, rhythm=2, mel_shift=-12, tex={'lead':'str', 'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass'), 'drums':'swirl'}),
        dict(name='A', dyn=66, rhythm=0, mel_shift=5, tex={'lead':'lead', 'harm':'fl', 'comp':('arp8', 'gt'), 'comp2':('sparkle', 'glock'), 'bass':('walk', 'bass'), 'drums':'brush', 'crash':True, 'fill':True}),
        dict(name='turn', dyn=54, tex={'comp':('arp8', 'harp'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')})])

if __name__ == '__main__':
    print('%d bars, %.1f s' % make(CFG, sys.argv[1] if len(sys.argv) > 1 else 'morning.ogg'))
