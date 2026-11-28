"""剧情 BGM「silence」：几乎没有音乐（终章与 Bad End 最安静的时刻）。A 小调，56 BPM。
极稀疏的钢琴单音 + 很轻的长音铺底一直在（先生不喜欢长停顿：不再出现完全无声的空白，只是很安静）。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from piece import make

CFG = dict(key='A', mode='minor', bpm=56, seed=66, mel_range=(64, 79), mel_start=72, comp_range=(48, 64),
  ins={'lead':('piano', 92, 60, 100), 'pad':('halo', 56, 64, 100), 'str':('slowstr', 56, 64, 100), 'bass':('cello', 58, 50, 90)},
  sections={'a':[['Am9'], ['Fmaj7'], ['Cmaj7'], ['G/B'], ['Am9'], ['Fmaj7'], ['Dm7'], ['Esus4', 'E7']],
            'b':[['Fmaj7'], ['Em7'], ['Dm7'], ['Am9'], ['Fmaj7'], ['Cmaj7/G'], ['Dm7'], ['Esus4']]},
  rhythms=[[[(0, 3)], [(1, 3)]], [[(0, 2), (2.5, 1.5)], [(0, 4)]]],
  form=[dict(name='a', dyn=48, rhythm=0, tex={'lead':'lead', 'comp':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='b', dyn=50, rhythm=1, tex={'lead':'lead', 'comp':('pad', 'pad'), 'comp2':('pad', 'str'), 'bass':('long', 'bass')}),
        dict(name='a', dyn=48, rhythm=0, mel_shift=-5, tex={'lead':'lead', 'comp':('pad', 'pad'), 'bass':('long', 'bass')})])

if __name__ == '__main__':
    print('%d bars, %.1f s' % make(CFG, sys.argv[1] if len(sys.argv) > 1 else 'silence.ogg', lufs=-26))   # 比其他 BGM 小 6 dB
