#!/usr/bin/env python3
"""把 assets/characters/ 下的立绘 PNG 转成同名 WebP（有损 q92，保留透明）。

仓库里保留 PNG 原图（画师交付、改图都用 PNG），游戏只读 WebP：
引擎在素材清单里找到同名 .webp 就用它，发行包不带角色 PNG（package.json 的 build.files）。

用法：
  python3 tools/sprites/to_webp.py           # 转换新的或改过的 PNG（比较尺寸与源图指纹）
  python3 tools/sprites/to_webp.py --all     # 全部重新转换
  python3 tools/sprites/to_webp.py --check   # 只检查，有缺的或过期的就返回 1
之后运行 npm run manifest。
"""
import hashlib, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
DIR = os.path.join(ROOT, 'assets', 'characters')
QUALITY = 92
# 源图指纹写在 WebP 的 XMP 里，用来判断 PNG 改过没有（git 不保留修改时间）
TAG = b'shio-src-sha1:'


def sha1(path):
    with open(path, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()


def stored_sha(webp):
    try:
        with open(webp, 'rb') as f:
            data = f.read()
    except FileNotFoundError:
        return None
    i = data.find(TAG)
    return data[i + len(TAG):i + len(TAG) + 40].decode('ascii', 'replace') if i >= 0 else None


def convert(png, webp, digest):
    im = Image.open(png)
    im = im.convert('RGBA') if im.mode not in ('RGBA', 'RGB') else im
    xmp = b'<x:xmpmeta xmlns:x="adobe:ns:meta/">' + TAG + digest.encode() + b'</x:xmpmeta>'
    im.save(webp, 'WEBP', quality=QUALITY, method=6, alpha_quality=100, exact=False, xmp=xmp)


def main():
    args = set(sys.argv[1:])
    check, force = '--check' in args, '--all' in args
    stale, done, before, after = [], 0, 0, 0
    for d, _, files in sorted(os.walk(DIR)):
        for name in sorted(files):
            if not name.endswith('.png'):
                continue
            png = os.path.join(d, name)
            webp = png[:-4] + '.webp'
            digest = sha1(png)
            if not force and stored_sha(webp) == digest:
                continue
            rel = os.path.relpath(png, ROOT)
            if check:
                stale.append(rel)
                continue
            convert(png, webp, digest)
            done += 1
            before += os.path.getsize(png)
            after += os.path.getsize(webp)
            print(f'  {rel} → .webp  {os.path.getsize(png) / 1e6:.2f} → {os.path.getsize(webp) / 1e6:.2f} MB')
        # 删掉没有对应 PNG 的 WebP（立绘改名或删除后）
        for name in files:
            if name.endswith('.webp') and not os.path.exists(os.path.join(d, name[:-5] + '.png')):
                rel = os.path.relpath(os.path.join(d, name), ROOT)
                if check:
                    stale.append(rel + '（没有对应的 PNG）')
                else:
                    os.remove(os.path.join(d, name))
                    print(f'  删除 {rel}（没有对应的 PNG）')
    if check:
        if stale:
            print('这些立绘的 WebP 缺失或过期，请运行 python3 tools/sprites/to_webp.py 后再 npm run manifest：')
            for s in stale:
                print('  ' + s)
            return 1
        print('立绘 WebP 都是最新的')
        return 0
    if done:
        print(f'转换 {done} 张：{before / 1e6:.0f} MB → {after / 1e6:.0f} MB')
    else:
        print('没有需要转换的立绘')
    return 0


if __name__ == '__main__':
    sys.exit(main())
