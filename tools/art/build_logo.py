#!/usr/bin/env python3
"""Build portable outline-only logo SVGs from the project's OFL Noto Serif SC.
Requires fonttools[brotli]. Raster exports are made by build_steam.cjs.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[2]
GLYPHS = {}
needed = set('汐声SHIO · LAST MELODY') - {' '}
for p in sorted((ROOT / 'assets/fonts').glob('noto-serif-sc-*-400-normal.woff2')):
    f = TTFont(p)
    cmap = f.getBestCmap()
    gs = f.getGlyphSet()
    for ch in needed - GLYPHS.keys():
        if ord(ch) in cmap:
            name = cmap[ord(ch)]
            pen = SVGPathPen(gs)
            gs[name].draw(pen)
            GLYPHS[ch] = (pen.getCommands(), f['hmtx'][name][0], f['head'].unitsPerEm)
    if needed <= GLYPHS.keys():
        break
assert needed <= GLYPHS.keys(), needed - GLYPHS.keys()

def text(value, x, y, size, spacing=0):
    out = []
    for ch in value:
        if ch == ' ':
            x += size * .32 + spacing
            continue
        d, advance, upm = GLYPHS[ch]
        scale = size / upm
        out.append(f'<path d="{d}" transform="translate({x:.3f} {y}) scale({scale:.6f} {-scale:.6f})"/>')
        x += advance * scale + spacing
    return ''.join(out)

def svg(stacked=False):
    w, h = (1000, 600) if stacked else (1600, 520)
    content = text('汐声', 190 if stacked else 42, 360 if stacked else 344, 310)
    content += text('SHIO · LAST MELODY', 168 if stacked else 724, 464 if stacked else 294, 36 if stacked else 43, 3)
    line_y = 516 if stacked else 410
    start, end = (140, 860) if stacked else (58, 1534)
    wave = f'<path d="M{start} {line_y} H{end}" fill="none" stroke="#f5edda" stroke-width="5"/>'
    mid = (start + end) / 2
    for i, v in enumerate([9, 17, 28, 43, 59, 40, 26, 16, 8]):
        x = mid + (i - 4) * 17
        wave += f'<path d="M{x} {line_y-v} V{line_y+v}" stroke="#f5edda" stroke-width="7" stroke-linecap="round"/>'
    wave += f'<circle cx="{end}" cy="{line_y}" r="8" fill="#d49389"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="汐声 SHIO · LAST MELODY"><title>汐声 SHIO · LAST MELODY</title><g fill="#f5edda" stroke="#3e506a" stroke-width="2" paint-order="stroke">{content}</g>{wave}</svg>\n'

dest = ROOT / 'assets/logo'
dest.mkdir(parents=True, exist_ok=True)
(dest / 'shio-logo-vector.svg').write_text(svg(), encoding='utf-8')
(dest / 'shio-logo-stacked.svg').write_text(svg(True), encoding='utf-8')
print('Built two outline-only SVG logos; no external fonts or raster data.')
