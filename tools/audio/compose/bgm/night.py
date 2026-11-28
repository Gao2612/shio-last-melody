"""剧情 BGM「night」：夜里两个人说话，安静、亲近（第一、三章、终章的夜晚，结局；标题·终章进度）。E♭ 大调，66 BPM，没有鼓。
引子（电钢琴和弦 + 铺底）→ A 颤音琴旋律 → A' 钢琴接旋律、电钢琴伴奏 → B 弦乐长音 → A'' 颤音琴 + 钢琴三度和声 → 尾句。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); from piece import make

A = [['Ebmaj7'], ['Cm7'], ['Abmaj7'], ['Bb7sus4', 'Bb7'], ['Gm7'], ['Cm7'], ['Fm7'], ['Abmaj7', 'Bb7']]
CFG = dict(key='Eb', mode='major', bpm=66, seed=44, mel_range=(63, 79), mel_start=70,
  ins={'vib':('vibes', 92, 70, 90), 'pno':('piano', 90, 56, 80), 'ep':('ep', 74, 60, 80), 'str':('slowstr', 68, 64, 100), 'pad':('halo', 48, 64, 100), 'bass':('abass', 76, 64, 40)},
  sections={'intro':[['Abmaj7'], ['Gm7'], ['Fm7'], ['Bb7sus4', 'Bb7']], 'A':A,
            'B':[['Abmaj7'], ['Bb/Ab'], ['Gm7'], ['Cm7'], ['Fm7'], ['Bb7'], ['Ebmaj7'], ['Fm7', 'Bb7sus4']], 'turn':[['Abmaj7'], ['Gm7'], ['Fm7'], ['Bb7sus4']]},
  rhythms=[[[(0, 1.5), (1.5, .5), (2, 2)], [(0, 1), (1, 1), (2, 2)]],
           [[(.5, 1), (1.5, .5), (2, 2)], [(0, 3), (3, 1)]],
           [[(0, 4)], [(0, 2), (2, 2)]]],
  form=[dict(name='intro', dyn=50, tex={'comp':('block', 'ep'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=54, rhythm=0, tex={'lead':'vib', 'comp':('pulse', 'ep'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=56, rhythm=1, tex={'lead':'pno', 'comp':('sync', 'ep'), 'comp2':('pad', 'pad'), 'bass':('rf', 'bass')}),
        dict(name='B', dyn=58, rhythm=2, mel_shift=-12, tex={'lead':'str', 'comp':('arp8', 'pno'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')}),
        dict(name='A', dyn=60, rhythm=0, mel_shift=3, tex={'lead':'vib', 'harm':'pno', 'comp':('sync', 'ep'), 'comp2':('pad', 'str'), 'bass':('rf', 'bass')}),
        dict(name='turn', dyn=50, tex={'comp':('block', 'ep'), 'comp2':('pad', 'pad'), 'bass':('long', 'bass')})])

if __name__ == '__main__':
    print('%d bars, %.1f s' % make(CFG, sys.argv[1] if len(sys.argv) > 1 else 'night.ogg'))
