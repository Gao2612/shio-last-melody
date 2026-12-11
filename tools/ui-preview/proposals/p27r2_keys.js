// P27 效果图：弹层按钮前加键位提示（主按钮 Enter；只有一个次要按钮时它是 Esc）
(() => { const zone = document.getElementById('modalActions'); if (!zone) return;
  const tag = () => { if (document.querySelector('.modal.pause-modal, .modal.interlude-modal')) return;
    const sec = [...zone.querySelectorAll('.btn:not(.primary)')];
    zone.querySelectorAll('.btn').forEach(b => { if (b.querySelector('kbd')) return;
      const t = b.classList.contains('primary') ? 'Enter' : (sec.length === 1 ? 'Esc' : ''); if (!t) return;
      const k = document.createElement('kbd'); k.textContent = t; b.prepend(k); }); };
  new MutationObserver(tag).observe(zone, { childList:true }); })();
