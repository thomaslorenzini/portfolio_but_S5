/** Small interactions shared by every page. Everything here is an enhancement: the site works without it. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- mobile menu: close after choosing a link ----------
const menu = document.querySelector<HTMLDetailsElement>('.nav details.mobile');
menu?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('a')) menu.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu?.open) {
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }
});

// ---------- labels that decode from random glyphs when they appear ----------
const GLYPHS = '.,:;-=+*#%@<>/_';
const scramble = (el: HTMLElement) => {
  const final = el.dataset.text ?? el.textContent ?? '';
  el.dataset.text = final;
  const start = performance.now();
  const dur = 700;
  const tick = (now: number) => {
    const t = Math.min((now - start) / dur, 1);
    const shown = Math.floor(final.length * t);
    el.textContent =
      final.slice(0, shown) +
      [...final.slice(shown)].map((c) => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = final;
  };
  requestAnimationFrame(tick);
};
const scrambles = document.querySelectorAll<HTMLElement>('[data-scramble]');
if (!reduce && scrambles.length) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        scramble(e.target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  scrambles.forEach((el) => io.observe(el));
}

// ---------- copy-to-clipboard buttons ----------
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
  btn.hidden = false;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy ?? '');
      const label = btn.querySelector<HTMLElement>('[data-label]');
      if (!label) return;
      const before = label.textContent;
      label.textContent = 'Copié !';
      btn.classList.add('done');
      setTimeout(() => {
        label.textContent = before;
        btn.classList.remove('done');
      }, 1600);
    } catch {
      /* clipboard refused: the address stays visible and selectable */
    }
  });
});

// ---------- buttons that follow the cursor a little ----------
if (!reduce && matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.18;
      const y = (e.clientY - r.top - r.height / 2) * 0.28;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });
}
