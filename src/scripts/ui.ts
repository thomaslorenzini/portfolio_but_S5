/** Small interactions shared by every page. Everything here is an enhancement: the site works without it. */

import { swapTheme } from './theme-swap';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- mobile menu: close after choosing a link ----------
const menu = document.querySelector<HTMLDetailsElement>('.bar details.menu');
menu?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('a')) menu.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu?.open) {
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }
});

// ---------- light / dark theme ----------
// The saved choice is applied in <head> (src/layouts/Base.astro) before the first paint; this only wires the button.
// Pages with canvases (ASCII scene, timeline) listen to `themechange` to pick up the new colours.
const themeBtn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
if (themeBtn) {
  const root = document.documentElement;
  const sync = () => {
    const label = root.dataset.theme === 'light' ? 'Passer en thème sombre' : 'Passer en thème clair';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
  };
  themeBtn.hidden = false;
  sync();
  let swapping = false;
  themeBtn.addEventListener('click', () => {
    if (swapping) return;
    swapping = true;
    setTimeout(() => (swapping = false), 1050);
    const light = root.dataset.theme !== 'light';
    const apply = () => {
      if (light) root.dataset.theme = 'light';
      else delete root.dataset.theme;
      try {
        localStorage.setItem('theme', light ? 'light' : 'dark');
      } catch {
        /* private mode: the theme just won't be remembered */
      }
      sync();
      document.dispatchEvent(new Event('themechange'));
    };
    // the page dissolves into ASCII from the button (src/scripts/theme-swap.ts)
    const r = themeBtn.getBoundingClientRect();
    swapTheme(apply, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });
}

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
