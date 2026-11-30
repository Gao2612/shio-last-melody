/* 汐声的数字字形（2026-11-30 自绘，几何细线，项目原创，不依赖第三方字体）
   用在结算页、演奏中的分数等大号数字上：每个字形是 100 高的格子里的一条描边路径，round 端点；
   数字等宽（tabular），滚动时不左右跳。ShioDigits.svg('987654', { weight }) 返回一段内联 SVG，高度 = 1em。 */
(function (root){
  const G = {
    '0':{ w:60, d:'M30 6C16 6 8 24 8 50S16 94 30 94S52 76 52 50S44 6 30 6Z' },
    '1':{ w:44, d:'M10 20L26 7V94' },
    '2':{ w:60, d:'M9 26C10 14 19 6 31 6C43 6 51 14 51 26C51 40 40 50 9 93H53' },
    '3':{ w:60, d:'M10 16C15 9 22 6 30 6C42 6 50 13 50 25C50 37 41 45 27 46C43 46 53 55 53 69C53 84 42 94 29 94C20 94 12 90 8 83' },
    '4':{ w:62, d:'M43 94V7L6 69H57' },
    '5':{ w:60, d:'M49 7H15L11 47C16 41 23 38 31 38C45 38 53 48 53 65C53 83 42 94 28 94C19 94 12 90 8 84' },
    '6':{ w:60, d:'M47 13C42 8 37 6 31 6C16 6 8 25 8 52C8 79 16 94 31 94C45 94 53 83 53 67C53 51 44 41 31 41C21 41 12 47 8 57' },
    '7':{ w:58, d:'M6 7H53L23 94' },
    '8':{ w:60, d:'M30 46C18 46 11 39 11 26C11 14 19 6 30 6S49 14 49 26C49 39 42 46 30 46ZM30 46C16 46 8 55 8 70C8 85 17 94 30 94S52 85 52 70C52 55 44 46 30 46Z' },
    '9':{ w:60, d:'M13 87C18 92 23 94 29 94C44 94 52 75 52 48C52 21 44 6 29 6C15 6 7 17 7 33C7 49 16 59 29 59C39 59 48 53 52 43' },
    '.':{ w:22, d:'M11 90V90.5' },
    '%':{ w:76, d:'M20 10C12 10 8 17 8 26S12 42 20 42S32 35 32 26S28 10 20 10ZM56 58C48 58 44 65 44 74S48 90 56 90S68 83 68 74S64 58 56 58ZM62 8L14 92' },
    '+':{ w:52, d:'M26 32V72M6 52H46' }, '-':{ w:40, d:'M6 52H34' }, '−':{ w:40, d:'M6 52H34' }, '±':{ w:52, d:'M26 26V62M6 44H46M6 78H46' },
    ':':{ w:22, d:'M11 34V34.5M11 80V80.5' }, ' ':{ w:24, d:'' }
  };
  const DIGIT_W = 60;
  function svg(str, opt = {}){
    const sw = opt.weight || 5, gap = opt.gap ?? 7; let x = 0, ps = '';
    for (const ch of String(str)){
      const g = G[ch]; if (!g) continue;
      const adv = /\d/.test(ch) ? DIGIT_W : g.w, dx = (adv - g.w) / 2;   // 数字按 60 等宽排，窄的「1」居中
      if (g.d) ps += `<path transform="translate(${x + dx} 0)" d="${g.d}"/>`;
      x += adv + gap;
    }
    x = Math.max(0, x - gap);
    const vw = x + sw * 2, vh = 100 + sw * 2;
    return `<svg class="dg" viewBox="${-sw} ${-sw} ${vw} ${vh}" style="width:${(vw / vh).toFixed(3)}em" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ps}</g></svg>`;
  }
  root.ShioDigits = { svg, glyphs:G };
  if (typeof module !== 'undefined') module.exports = root.ShioDigits;
})(typeof window !== 'undefined' ? window : globalThis);
