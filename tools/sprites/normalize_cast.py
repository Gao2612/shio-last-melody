#!/usr/bin/env python3
"""把配角立绘按身高统一缩放、对齐地面线（docs/CAST_SPRITES.md）。

规格：1500×3000 透明 PNG，比例尺与汐相同（约 16.6 px / cm），脚底离画布底边 17 px。
生成工具画不准身高时，用这个脚本把人物缩放到设定身高、脚底对齐、水平居中。原图在 git 历史里。

用法：python3 tools/sprites/normalize_cast.py            # 检查并修正 assets/characters/{chen,lin,xu}/*.png
      python3 tools/sprites/normalize_cast.py --check    # 只检查，不改文件
"""
import glob, os, sys
from PIL import Image

PX_PER_CM = 16.6          # 汐 158 cm ≈ 2620 px（1500×2700 画布）
W, H, FOOT = 1500, 3000, 17
HEIGHT_CM = {'chen': 170, 'lin': 165, 'xu': 156}
TOL = 0.01                # 身高误差 1% 以内、脚底误差 4 px 以内不动


def bbox(im):
    return im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()


def main():
    check = '--check' in sys.argv
    root = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'characters')
    bad = 0
    for cid, cm in HEIGHT_CM.items():
        for p in sorted(glob.glob(os.path.join(root, cid, f'{cid}_*.png'))):
            im = Image.open(p).convert('RGBA'); bb = bbox(im)
            if not bb: print(f'{os.path.basename(p)}：没有可见内容，跳过'); continue
            target = round(cm * PX_PER_CM); h = bb[3] - bb[1]; foot = im.height - bb[3]
            ok = im.size == (W, H) and abs(h - target) <= target * TOL and abs(foot - FOOT) <= 4
            print(f'{os.path.basename(p)}：{im.size[0]}×{im.size[1]}，人物 {h} px（≈{h / PX_PER_CM:.0f} cm，应为 {cm} cm），脚底离底边 {foot} px' + ('' if ok else '  → 需要修正'))
            if ok or check: bad += not ok; continue
            fig = im.crop(bb); k = target / h
            fig = fig.resize((max(1, round(fig.width * k)), target), Image.LANCZOS)
            out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            cx = (bb[0] + bb[2]) / 2 * W / im.width   # 保持原来的水平位置（按画布宽度换算）
            out.alpha_composite(fig, (round(cx - fig.width / 2), H - FOOT - target))
            out.save(p, optimize=True); print('    已修正')
    if check and bad: sys.exit(1)


if __name__ == '__main__':
    main()
