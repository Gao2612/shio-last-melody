"""手写旋律检查：强拍（第 1、3 拍）或时值 ≥ 1 拍的音必须是当时和弦的和弦音（含 7、9 音）。用法：python3 clash.py 模块名 MEL变量:和声变量 ..."""
import sys, importlib
from _common import chord
mod = importlib.import_module(sys.argv[1]); bad = 0
for spec in sys.argv[2:]:
    mv, pv = spec.split(':'); mel, prog = getattr(mod, mv), getattr(mod, pv)
    for i, bar in enumerate(mel):
        cs = prog[i % len(prog)]
        for bt, p, d in bar:
            if p is None: continue
            j = min(int(bt // (4 / len(cs))), len(cs) - 1); r, iv, _ = chord(cs[j]); pcs = {(r + x) % 12 for x in iv}
            strong = abs(bt - round(bt)) < 1e-6 and int(round(bt)) % 2 == 0
            if (strong or d >= 1) and p % 12 not in pcs: bad += 1; print(f'{mv} 第 {i + 1} 小节 拍 {bt}：音 {p} 不在 {cs[j]} 里')
print('撞音', bad)
