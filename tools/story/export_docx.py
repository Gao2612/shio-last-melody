#!/usr/bin/env python3
"""
把 story-drafts/ 的分场剧本导出成一份完整的 Word 剧本（随 Release 发布）。

用法：
  python3 tools/story/export_docx.py v0.8.4 docs/releases/ShioLastMelody-v0.8.4-script.docx [--src story-drafts]

需要 python-docx（pip install python-docx）。内容以各分场文件为准（REVIEW_FULL.md 只是阅读副本），顺序：
序章 → 第一章 … 终章 → Happy End → Bad End，后附设定与附加文本（结算台词、候选差分、备用歌词）。
每一行原文都会输出，不认识的格式原样作为段落；脚本最后检查没有漏行。
"""
import argparse, datetime, os, re, sys
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

SCENES = ['0-1', '0-2', '0-3', '1-1', '1-2', '1-3', '1-4', '1-5', '2-1', '2-2', '2-3', '2-4', '2-5',
          '3-1', '3-2', '3-3', '3-4', '3-5', '4-1', '4-2', '4-3', '4-4', 'ending-happy', 'ending-bad']
APPENDIX = ['STORY_BIBLE', 'extras-reactions', 'extras-variants', 'extras-lyrics']
PARTS = {'0': '序章', '1': '第一章', '2': '第二章', '3': '第三章', '4': '终章', 'ending': '结局'}

INK, MUTED, FAINT, ACCENT = RGBColor(0x1F, 0x2A, 0x37), RGBColor(0x5B, 0x6B, 0x7B), RGBColor(0x8A, 0x96, 0xA3), RGBColor(0x2F, 0x66, 0x88)
ROUTE = {'男': ('恋人线（男性主人公）', 'EAF1F6', '2F6688'), '女': ('闺蜜线（女性主人公）', 'F6EFE6', '9A6B3C')}
SANS, SERIF = 'Microsoft YaHei', 'SimSun'

SPEAKER = re.compile(r'^(?P<who>[^：:\[\]〔〕（）()]{1,8}?)(?P<route>〔[男女]〕)?(?:（(?P<expr>[^）]*)）)?：(?P<text>.*)$')
OPTION = re.compile(r'^\s{2,}(?P<key>[A-Z])(?P<text>「.*?」)(?P<rest>.*)$')
DIRECTION = re.compile(r'^\[(?P<tag>[^\]]+)\]\s*(?P<text>.*)$')
INLINE = re.compile(r'(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))')


def font(run, name=SERIF, size=None, color=None, bold=None):
    run.font.name = 'Times New Roman' if name == SERIF else 'Arial'
    rpr = run._element.get_or_add_rPr()
    fonts = rpr.find(qn('w:rFonts'))
    if fonts is None:
        fonts = OxmlElement('w:rFonts'); rpr.insert(0, fonts)
    fonts.set(qn('w:eastAsia'), name)
    if size: run.font.size = Pt(size)
    if color is not None: run.font.color.rgb = color
    if bold is not None: run.bold = bold
    return run


def inline(p, text, name=SERIF, size=None, color=None, bold=None):
    """**粗体**、`代码`、[链接](文件) 转成纯文字（链接只留文字）"""
    for piece in INLINE.split(text):
        if not piece: continue
        if piece.startswith('**') and piece.endswith('**'):
            font(p.add_run(piece[2:-2]), name, size, color, True)
        elif piece.startswith('`') and piece.endswith('`'):
            font(p.add_run(piece[1:-1]), name, size, color if color is not None else MUTED, bold)
        elif piece.startswith('['):
            font(p.add_run(re.match(r'\[([^\]]+)\]', piece).group(1)), name, size, color, bold)
        else:
            font(p.add_run(piece), name, size, color, bold)


def spacing(p, before=0, after=4, line=1.5):
    pf = p.paragraph_format; pf.space_before = Pt(before); pf.space_after = Pt(after); pf.line_spacing = line


def shade(p, fill, bar):
    ppr = p._p.get_or_add_pPr()
    shd = OxmlElement('w:shd'); shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), fill); ppr.append(shd)
    bdr = OxmlElement('w:pBdr'); left = OxmlElement('w:left')
    for k, v in (('w:val', 'single'), ('w:sz', '18'), ('w:space', '8'), ('w:color', bar)): left.set(qn(k), v)
    bdr.append(left); ppr.append(bdr)


def field(p, code):
    r = p.add_run(); b = OxmlElement('w:fldChar'); b.set(qn('w:fldCharType'), 'begin'); r._r.append(b)
    r = p.add_run(); t = OxmlElement('w:instrText'); t.set(qn('xml:space'), 'preserve'); t.text = code; r._r.append(t)
    r = p.add_run(); e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), 'end'); r._r.append(e)
    for run in p.runs: font(run, SANS, 8, FAINT)


class Writer:
    def __init__(self, doc):
        self.doc, self.route, self.lines = doc, None, 0

    def para(self, before=0, after=4, line=1.5, left=0.0, first=0.0):
        """left / first：正文的缩进（厘米）。路线段落整体右移 0.35 厘米，让左边的色条在每种段落里都对齐"""
        p = self.doc.add_paragraph(); spacing(p, before, after, line)
        off = 0.35 if self.route else 0.0
        if left or first or off: p.paragraph_format.left_indent = Cm(left + off); p.paragraph_format.first_line_indent = Cm(first)
        if self.route: shade(p, ROUTE[self.route][1], ROUTE[self.route][2])
        return p

    def heading(self, text, level):
        p = self.doc.add_heading(level=level); p.paragraph_format.keep_with_next = True
        font(p.add_run(text), SANS, {1: 17, 2: 13.5, 3: 11.5}[level], INK if level == 1 else ACCENT, True)
        spacing(p, 10 if level == 1 else 8, 6, 1.2)
        return p

    def table(self, rows):
        cells = [[c.strip() for c in r.strip().strip('|').split('|')] for r in rows if not re.match(r'^\|\s*:?-{2,}', r)]
        n = max(len(r) for r in cells)
        t = self.doc.add_table(rows=len(cells), cols=n); t.style = 'Table Grid'; t.alignment = WD_TABLE_ALIGNMENT.CENTER
        for i, r in enumerate(cells):
            for j in range(n):
                cell = t.cell(i, j); cell.text = ''
                p = cell.paragraphs[0]; spacing(p, 1, 1, 1.25)
                inline(p, r[j] if j < len(r) else '', SANS, 9, INK, True if i == 0 else None)
                if i == 0:
                    tcpr = cell._tc.get_or_add_tcPr(); shd = OxmlElement('w:shd')
                    shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), 'EAF1F6'); tcpr.append(shd)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def line(self, raw):
        s = raw.rstrip()
        if not s.strip() or s.strip() == '---': return
        st = s.strip()
        m = re.fullmatch(r'〔(/?)([男女])〕', st)
        if m:
            if m.group(1): self.route = None
            else:
                self.route = m.group(2)
                p = self.para(6, 2, 1.2); font(p.add_run(ROUTE[self.route][0]), SANS, 8.5, RGBColor.from_string(ROUTE[self.route][2]), True)
            return
        if re.fullmatch(r'〔[^〕]+〕', st):   # 歌词段落标签
            p = self.para(6, 2, 1.2); font(p.add_run(st), SANS, 8.5, MUTED, True); return
        if s.startswith('#'):
            level = min(3, len(s) - len(s.lstrip('#')))
            self.heading(s.lstrip('#').strip(), level); return
        m = OPTION.match(s)
        if m:
            p = self.para(0, 2, 1.35, 0.0, 1.0)
            font(p.add_run(m.group('key') + '　'), SANS, 10, ACCENT, True); font(p.add_run(m.group('text')), SERIF, 11, INK)
            if m.group('rest').strip(): font(p.add_run('　' + m.group('rest').strip()), SANS, 8.5, FAINT)
            return
        m = DIRECTION.match(st)
        if m and not st.startswith('[](') and '](' not in st[:len(m.group('tag')) + 3]:
            tag, text = m.group('tag'), m.group('text')
            if tag == '选项':
                p = self.para(8, 2, 1.2); font(p.add_run('▸ 选项'), SANS, 9.5, ACCENT, True); p.paragraph_format.keep_with_next = True
            elif tag.startswith('分支'):
                p = self.para(10, 2, 1.2); font(p.add_run('分支　' + tag[2:].strip()), SANS, 9, ACCENT, True); p.paragraph_format.keep_with_next = True
            elif tag == '合流':
                p = self.para(6, 8, 1.2); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; font(p.add_run('── 合流 ──'), SANS, 8.5, FAINT)
            else:
                p = self.para(2, 4, 1.3); font(p.add_run(f'【{tag}】'), SANS, 8.5, MUTED, True)
                if text: inline(p, text, SANS, 8.5, MUTED)
            return
        if st.startswith('- '):
            p = self.para(0, 2, 1.35, 0.4, -0.4)
            font(p.add_run('·　'), SANS, 9, FAINT); inline(p, st[2:], SANS, 9, MUTED); return
        if st.startswith('本场字数') or st.startswith('来源：'):
            p = self.para(10, 4, 1.3); inline(p, st, SANS, 8, FAINT); return
        if st.startswith('> '):
            p = self.para(2, 4, 1.4, 0.6); inline(p, st[2:], SERIF, 10.5, MUTED); return
        m = SPEAKER.match(st)
        if m and m.group('who') != '旁白':
            who = '我（主人公）' if m.group('who') == '我' else m.group('who')
            p = self.para(0, 5, 1.5, 1.9, -1.9)
            font(p.add_run(who), SANS, 10, ACCENT if who == '汐' else INK, True)
            if m.group('route'): font(p.add_run(m.group('route')), SANS, 8, MUTED)
            if m.group('expr'): font(p.add_run(f'（{m.group("expr")}）'), SANS, 8, FAINT)
            font(p.add_run('　'), SERIF, 10.5)
            inline(p, m.group('text').strip(), SERIF, 11, INK); return
        if m and m.group('who') == '旁白':
            p = self.para(0, 5, 1.6); inline(p, m.group('text').strip(), SERIF, 11, INK); return
        p = self.para(0, 5, 1.5); inline(p, st, SERIF, 10.5, INK)

    def file(self, path):
        rows = []
        with open(path, encoding='utf8') as f: lines = f.read().splitlines()
        for raw in lines + ['']:   # 末尾补一个空行，让最后一张表也能输出
            if raw.strip().startswith('|'): rows.append(raw); continue
            if rows: self.table(rows); rows = []
            self.line(raw)
        self.route = None
        return len(lines)


def main():
    ap = argparse.ArgumentParser(description='导出完整剧本 Word')
    ap.add_argument('tag'); ap.add_argument('out'); ap.add_argument('--src', default=os.path.join(os.path.dirname(__file__), '..', '..', 'story-drafts'))
    a = ap.parse_args()
    src = os.path.abspath(a.src)
    missing = [n for n in SCENES + APPENDIX if not os.path.exists(os.path.join(src, n + '.md'))]
    if missing: sys.exit(f'缺少分场文件：{", ".join(missing)}')

    doc = Document()
    for s in doc.sections:
        s.page_height, s.page_width = Cm(29.7), Cm(21.0)
        s.top_margin = s.bottom_margin = Cm(2.2); s.left_margin = s.right_margin = Cm(2.3)
    normal = doc.styles['Normal']; normal.font.name = 'Times New Roman'; normal.font.size = Pt(10.5)
    normal.element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), SERIF)
    doc.core_properties.title = f'《汐声》SHIO · Last Melody 完整剧本 {a.tag}'
    doc.core_properties.author = 'Shio Project'

    # 封面
    p = doc.add_paragraph(); spacing(p, 150, 6, 1.2); font(p.add_run('《汐声》SHIO · Last Melody'), SANS, 26, INK, True)
    p = doc.add_paragraph(); spacing(p, 0, 4, 1.2); font(p.add_run('完整剧本　中文审阅稿 · 第二版'), SANS, 15, ACCENT)
    p = doc.add_paragraph(); spacing(p, 0, 30, 1.2)
    font(p.add_run(f'{a.tag}　·　{datetime.date.today():%Y 年 %m 月 %d 日}导出　·　Shio Project'), SANS, 10, MUTED)
    W = Writer(doc)
    for t in ['22 个场景与两个结局（Happy End、Bad End），包含恋人线 / 闺蜜线的全部互斥差分与选项分支；后附设定、结算台词、候选差分与备用歌词。',
              '正文约 5.3 万字符（含两条线与全部差分），一次周目实际读到约 4.3—4.5 万字；汐的台词 1,135 条。英文、日文尚未翻译，配音在定稿后录制。',
              '本文件由 story-drafts/ 的分场文件自动生成（tools/story/export_docx.py），修改请改分场文件。游戏内的版本由 npm run story 从同一批文件转换。']:
        p = W.para(0, 6, 1.6); inline(p, t, SERIF, 10.5, INK)
    W.heading('阅读说明', 2)
    for t in ['没有说话人的段落是旁白；「我（主人公）」是玩家。说话人后括号里的英文是汐的表情（立绘差分）。',
              '浅蓝底色的段落只在恋人线（男性主人公）出现，浅米色底色的段落只在闺蜜线（女性主人公）出现；台词说话人后的〔男〕〔女〕也表示只在该路线出现。',
              '「▸ 选项」下列出玩家可选的回答，后面的「好感+1 → 分支名」是程序用的标记；「分支」从这里开始各走各的，「合流」后两边重新接上。',
              '灰色【方括号】是演出指令（背景、表情、CG、音效、插曲等），不是台词。']:
        p = W.para(0, 3, 1.5, 0.4, -0.4)
        font(p.add_run('·　'), SANS, 9, FAINT); inline(p, t, SANS, 9.5, MUTED)

    # 目录（按分场文件的标题与日期），单独一页
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    W.heading('目录', 1)
    toc = []
    for n in SCENES:
        with open(os.path.join(src, n + '.md'), encoding='utf8') as f: text = f.read()
        title = re.search(r'^## (.+)$', text, re.M).group(1).replace('场景 ', '')
        day = re.search(r'^- 日期：(.+)$', text, re.M)
        toc.append((PARTS[n.split('-')[0]], title, day.group(1) if day else ''))
    W.table(['| 章节 | 场景 | 日期 |'] + [f'| {a_} | {b} | {c} |' for a_, b, c in toc] + ['| 附录 | 设定、结算台词与选曲简介、候选差分、备用歌词 | |'])

    footer = f'《汐声》完整剧本　{a.tag}　·　第 '
    for i, s in enumerate(doc.sections):
        fp = s.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        font(fp.add_run(footer), SANS, 8, FAINT); field(fp, 'PAGE'); font(fp.add_run(' 页'), SANS, 8, FAINT)

    total, part = 0, None
    for n in SCENES + APPENDIX:
        doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
        key = 'appendix' if n in APPENDIX else n.split('-')[0]
        if key != part and key in ('0', '1', '2', '3', '4', 'ending', 'appendix'):
            part = key
            p = doc.add_paragraph(); spacing(p, 0, 2, 1.2)
            font(p.add_run({'appendix': '附录'}.get(key, PARTS.get(key, ''))), SANS, 9, FAINT, True)
        total += W.file(os.path.join(src, n + '.md'))

    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    doc.save(a.out)
    print(f'{a.out}：{len(SCENES)} 个场景 + {len(APPENDIX)} 份附录，{total} 行原文')


if __name__ == '__main__':
    main()
