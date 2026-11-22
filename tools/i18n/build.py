#!/usr/bin/env python3
# 生成 src/lang/{en,ja,zh-TW}.js。用法：python3 tools/i18n/build.py
# 繁体中文需要 OpenCC：pip install opencc-python-reimplemented（没有时跳过 zh-TW，保留现有文件）
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from strings import S, ZH_TW_FIX
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
ph = lambda s: sorted(re.findall(r'\{(\w+)\}', s))
seen, bad = {}, []
for zh, en, ja in S:
    if zh in seen and seen[zh] != (en, ja): bad.append(f'重复的原文且译文不同：{zh}')
    seen[zh] = (en, ja)
    for lang, v in (('en', en), ('ja', ja)):
        if ph(v) != ph(zh): bad.append(f'{lang} 占位符不一致：{zh} → {v}')
    for tag in re.findall(r'</?\w+', zh):
        if tag not in en or tag not in ja: bad.append(f'HTML 标签缺失 {tag}：{zh}')
if bad: print('\n'.join(bad)); sys.exit(1)
def write(lang, mapping):
    body = json.dumps(mapping, ensure_ascii=False, indent=0, sort_keys=True)
    with open(os.path.join(ROOT, 'src/lang', f'{lang}.js'), 'w', encoding='utf-8') as f:
        f.write(f"// 由 tools/i18n/build.py 从 tools/i18n/strings.py 生成。不要手动编辑。\n(window.ShioLang = window.ShioLang || {{}})['{lang}'] = {body};\n")
    print(f'{lang}: {len(mapping)} 条')
write('en', {zh: v[0] for zh, v in seen.items()})
write('ja', {zh: v[1] for zh, v in seen.items()})
# 正式剧本的文本（tools/story/convert.cjs 生成的清单）：繁体中文自动转换；英文 / 日文等翻译稿到位后再加
script = []
try:
    with open(os.path.join(os.path.dirname(__file__), 'script_texts.json'), encoding='utf-8') as f: script = [x for x in json.load(f) if x not in seen]
except FileNotFoundError: pass
try:
    from opencc import OpenCC
    cc = OpenCC('s2twp'); tw = {}
    for zh in list(seen) + script:
        v = cc.convert(zh)
        for a, b in ZH_TW_FIX.items(): v = v.replace(cc.convert(a), b)
        v = re.sub(r'\{(\w+)\}', lambda m: '{' + m.group(1) + '}', v)
        if ph(v) != ph(zh): v = zh   # 占位符被转换坏了就保留原文
        tw[zh] = v
    write('zh-TW', tw)
except ImportError:
    print('zh-TW: 没有安装 OpenCC，跳过')
