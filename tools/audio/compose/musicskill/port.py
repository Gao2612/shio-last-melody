"""把手写曲（tools/audio/compose/hand/*.py）原样搬进 music-skill 渲染：音符、和声、结构一个不改，只换音色、演奏与混音。
先生 2026-12-09：「music-skill 的很不错，所有的都用它做吧」。I-3 是第一首试验（interlude-3_compose.py），其余用这个脚本。

用法（在 music-skill 的虚拟环境里运行，环境的搭法见 README.md）：
  python port.py <hand 模块名> <工程目录> [--loop] [--lufs -20]
  例：python port.py rain /tmp/ms/rain --loop --lufs -20

做法：
- 原稿的 Song.note 关掉随机偏差；时间与力度的人味交给 musiclib.expression。
- 每个声部按原稿的 GM 音色换成采样库里的对应乐器（PREFER）；音域超出那个采样时退回默认音色库（MuseScore MS Basic，MIT）的同一个 GM 音色，不丢音。
- music-skill 把每个声部按自己的参考电平（level_dbfs）对齐，所以把原稿的声部音量（CC7）和平均力度折算成电平，保留原来的轻重关系。
- BGM 用 music-skill 的游戏循环（loop start_bar 0：余音折回开头，首尾无缝）。
"""
import argparse, importlib, json, math, os, sys
from pathlib import Path

HAND = Path(__file__).resolve().parent.parent / 'hand'
SKILL = Path(os.environ.get('MUSIC_SKILL', '')).expanduser()
CONFIG = Path(os.environ.get('MUSIC_SKILL_CONFIG', '')).expanduser()

# GM 音色 → (采样库预设, 最低音, 最高音)；没有列出的走默认音色库
PREFER = {
    0: ('vcsl 0:0', 21, 108), 1: ('vcsl 0:0', 21, 108), 3: ('vcsl_keys 0:3', 22, 98),
    9: ('vsco 0:9', 67, 108), 11: ('vcsl 0:11', 53, 89), 12: ('vcsl 0:12', 36, 96), 14: ('vcsl 0:14', 60, 77),
    24: ('iowa_guitar 0:24', 40, 83), 32: ('bass_sneaky 0:32', 22, 62),
    40: ('vsco 0:40', 55, 100), 42: ('vsco_strings 0:42', 36, 81), 46: ('vcsl 0:46', 24, 103),
    48: ('vsco 0:48', 36, 103), 49: ('vsco 0:49', 36, 103), 68: ('vsco 0:68', 58, 93), 73: ('vsco 0:73', 59, 98),
}


def load(name):
    sys.path.insert(0, str(HAND)); sys.path.insert(0, str(HAND.parent))
    import lib as shio_lib
    real = shio_lib.Song.note
    shio_lib.Song.note = lambda self, tr, beat, pitch, dur, vel=80, human=True: real(self, tr, beat, pitch, dur, vel, human=False)
    mod = importlib.import_module(name)
    return mod, *mod.build()


def clean(notes, end):
    """同一声部同一时刻的同一个音只留一个（取较长、较响）；同一个音还没放开就再弹时，把前一个截短到再弹处。真实采样不允许一个琴键同时被敲两下。"""
    by = {}
    for beat, pitch, dur, vel in sorted(notes):
        b = round(max(0.0, beat), 4)
        if b >= end: continue
        key = (b, pitch)
        if key in by: by[key] = (b, pitch, max(by[key][2], dur), max(by[key][3], vel))
        else: by[key] = (b, pitch, dur, vel)
    out, last = [], {}
    for n in sorted(by.values()):
        b, pitch, dur, vel = n
        if pitch in last:
            i = last[pitch]; pb, pp, pd, pv = out[i]
            if pb + pd > b - .02: out[i] = (pb, pp, max(.05, b - pb - .02), pv)
        out.append((b, pitch, max(.05, min(dur, end - b)), vel)); last[pitch] = len(out) - 1
    return out


def instrument(track):
    notes = track['notes']; lo, hi = min(n[1] for n in notes), max(n[1] for n in notes)
    if track['ch'] == 9:
        return f"default 128:{track['program']}"
    p = track['program']
    if p in PREFER and PREFER[p][1] <= lo and hi <= PREFER[p][2]: return PREFER[p][0]
    return f'default 0:{p}'


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('name'); ap.add_argument('project'); ap.add_argument('--loop', action='store_true'); ap.add_argument('--lufs', type=float, default=-14)
    a = ap.parse_args()
    sys.path.insert(0, str(SKILL / 'scripts'))
    from musiclib.builder import Song
    from musiclib import expression
    mod, src, bars = load(a.name)
    proj = Path(a.project); proj.mkdir(parents=True, exist_ok=True)
    title = (mod.__doc__ or a.name).split('\n')[0][:60]
    song = Song(title, bars=bars, tempo=float(src.bpm), meter=(4, 4), tail_seconds=6 if not a.loop else 8, performance={'version': 2}, characters='auto', config=CONFIG)
    song.section('all', bars, intent='原样移植《汐声》手写曲 ' + a.name)
    tracks = {k: t for k, t in src.tracks.items() if t['notes']}
    # 主旋律声部：音高平均在 E4 以上、音符最多的那一个
    cand = [k for k, t in tracks.items() if t['ch'] != 9 and not 32 <= t['program'] <= 39 and sum(n[1] for n in t['notes']) / len(t['notes']) >= 64]
    lead = max(cand, key=lambda k: len(tracks[k]['notes'])) if cand else None
    used = {}
    for k, t in tracks.items():
        role = 'drums' if t['ch'] == 9 else 'bass' if 32 <= t['program'] <= 39 else 'melody' if k == lead else 'harmony'
        inst = instrument(t); used[k] = inst
        mean_vel = sum(n[3] for n in t['notes']) / len(t['notes'])
        level = -24 + 40 * math.log10(max(t['vol'], 1) / 100) + 40 * math.log10(max(mean_vel, 1) / 90)
        mix = {'level_dbfs': round(max(-48, min(-12, level)), 1), 'pan': round((t['pan'] - 64) / 64, 2), 'reverb_db': round(-28 + t['rev'] / 127 * 14, 1)}
        if role != 'drums': mix['width'] = .55
        ident = ''.join(c if c.isalnum() else '_' for c in k.lower()); ident = ident if ident[0].isalpha() else 'p' + ident   # music-skill 的声部名只能是小写字母、数字、下划线
        part = song.part(ident, role, inst, mix=mix)
        for beat, pitch, dur, vel in clean(t['notes'], bars * 4):
            part.note(int(beat // 4) + 1, beat % 4 + 1, pitch, dur, velocity=max(12, min(124, vel)))
    song.project['association'] = {'none': f'移植《汐声》已手写完成的 {a.name}，音符、和声、结构全部沿用原稿'}
    song.project['mix']['target_lufs'] = a.lufs
    if a.loop: song.project['loop'] = {'start_bar': 0}
    expression.apply(song.project, {}, 7)
    print(song.save(proj / 'song.json'))
    (proj / 'instruments.json').write_text(json.dumps(used, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
