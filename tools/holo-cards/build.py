"""闪卡册（2026-12-01 先生：30 张背景和服装 CG 做成闪卡）。
从 docs/art/coastal-backgrounds 与 docs/art/shio-costume-cg（不含 deprecated/ 的废弃稿）生成卡册所需的 cards.json、img/（原图 webp）、th/（缩略图）。
用法：python3 tools/holo-cards/build.py <输出目录>，再把 tools/holo-cards/index.html 复制进去即可（页面从 cdnjs 载入 three.js r128）。
交互原则参考 HRuiCcc/RuiC-card-skill 与 EverettFish/holo-card-studio（MIT）：视角驱动的全息箔、阻尼跟随倾斜、待机轻摆、翻面；没有拷贝它们的代码，也没有走 Blender / GLB 流程。"""
import re, json, os, sys
from PIL import Image
out = sys.argv[1] if len(sys.argv) > 1 else 'holo-cards-build'
os.makedirs(f'{out}/img', exist_ok=True); os.makedirs(f'{out}/th', exist_ok=True)
cards = []
s = open('docs/art/coastal-backgrounds/README.md', encoding='utf-8').read()
for n, t, _ in re.findall(r'- \[(\d+) · ([^\]]+)\]\((\d+)\.webp\)', s):
    cards.append({'kind': 'scene', 'src': f'docs/art/coastal-backgrounds/{n}.webp', 'title': t, 'id': f's{n}'})
s = open('docs/art/shio-costume-cg/README.md', encoding='utf-8').read().split('## 废弃稿件')[0]
for t, f in re.findall(r'## ([^\n]+)\n\n!\[[^\]]*\]\(([^)]+-cg\.webp)\)', s):
    cards.append({'kind': 'shio', 'src': f'docs/art/shio-costume-cg/{f}', 'title': t.strip(), 'id': 'c' + f[:2]})
for i, c in enumerate(cards):
    im = Image.open(c.pop('src')).convert('RGB'); im.save(f"{out}/img/{c['id']}.webp", quality=82, method=6)
    t = im.copy(); t.thumbnail((520, 300)); t.save(f"{out}/th/{c['id']}.jpg", quality=78)
    c.update(no=i + 1, img=f"img/{c['id']}.webp", th=f"th/{c['id']}.jpg")
json.dump(cards, open(f'{out}/cards.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(len(cards), 'cards →', out)
