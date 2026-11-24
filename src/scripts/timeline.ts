/**
 * The "Parcours" timeline: a rail drawn in ASCII characters on a small 2D canvas, next to the list (never under text).
 *
 * The rail grows with the scroll: its tip follows a "pen" placed at 60 % of the screen height, eased so it stays smooth.
 * Around the tip, characters flicker through the density ramp like the particles of the main scene, then settle into a
 * line. When the tip reaches an entry, its node blooms into a small shaded ASCII sphere. Everything is driven by the
 * scroll position, so scrolling back up undraws it. The animation loop only runs while something moves.
 */

const RAMP = ' .:-=+*#%@';
const HEAD = 34; // px of flickering characters behind the tip
const NODE_R = 13; // px, radius of a fully drawn node
const NODE_FONT = 6; // nodes use finer characters, so they read as round dots
const NODE_CW = 3.8;
const NODE_CH = 4.6;
const BLOOM = 40; // px of scroll over which a node grows

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Cheap deterministic noise: the same cell keeps its character for a few frames, so it reads as particles, not static. */
const hash = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function mountTimeline(root: HTMLElement, accent: string) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-node]')];
  if (!items.length) return;

  const css = getComputedStyle(document.documentElement);
  let ghost = css.getPropertyValue('--rule-strong').trim() || '#3a3a3a';
  // on the light theme the characters are ink on paper: faint ones would vanish, so they stay more opaque
  let ink = document.documentElement.dataset.theme === 'light';
  const mono = css.getPropertyValue('--mono').trim() || 'ui-monospace, monospace';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FONT = 12;
  const CH = 10; // row height
  let W = 0;
  let H = 0;
  let cw = 7;
  let cx = 0;
  let nodes: number[] = []; // y of each node, in px from the top of the timeline
  let target = 0;
  let current = 0;
  let running = false;
  let visible = false;
  let last = 0;

  const layout = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = root.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `500 ${FONT}px ${mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    cw = W / 5;
    cx = W / 2;
    const top = root.getBoundingClientRect().top;
    nodes = items.map((li) => {
      const anchor = li.querySelector('h3') ?? li;
      const r = anchor.getBoundingClientRect();
      return r.top - top + r.height / 2;
    });
  };

  /** Where the tip should be: the part of the timeline above 60 % of the screen. */
  const readTarget = () => {
    const pen = innerHeight * 0.6 - root.getBoundingClientRect().top;
    return clamp(pen, nodes[0] - BLOOM, nodes[nodes.length - 1] + BLOOM);
  };

  const glyph = (ch: string, x: number, y: number, color: string, alpha: number) => {
    ctx.globalAlpha = ink ? 0.45 + 0.55 * alpha : alpha;
    ctx.fillStyle = color;
    ctx.fillText(ch, x, y);
  };

  const draw = (moving: boolean, time: number) => {
    ctx.clearRect(0, 0, W, H);
    const seed = Math.floor(time / 70); // characters change ~14 times per second
    const first = nodes[0];
    const lastNode = nodes[nodes.length - 1];
    const bloom = nodes.map((ny) => {
      const b = clamp((current - ny + 8) / BLOOM, 0, 1);
      return 1 - (1 - b) ** 3;
    });

    // ---- the rail, one character per row
    for (let y = first + CH; y < lastNode - CH * 0.5; y += CH) {
      // leave room around the nodes
      if (nodes.some((ny) => Math.abs(y - ny) < NODE_R + CH * 0.6)) continue;
      const d = current - y;
      if (d <= 0) {
        glyph(':', cx, y, ghost, 0.9);
      } else if (d < HEAD && moving && !reduce) {
        const k = 1 - d / HEAD; // 1 at the tip
        const i = 3 + Math.floor(hash(y, seed) * 7);
        glyph(RAMP[Math.min(9, i)], cx + (hash(seed, y) - 0.5) * cw * 0.8 * k, y, accent, 0.45 + 0.55 * k);
      } else {
        glyph('|', cx, y, accent, 0.95);
      }
    }

    // ---- the nodes: a ghost "o" until reached, then a small shaded sphere
    nodes.forEach((ny, n) => {
      const b = bloom[n];
      if (b <= 0) {
        glyph('o', cx, ny, ghost, 1);
        return;
      }
      const R = NODE_R * b;
      const growing = b < 1 && !reduce;
      ctx.font = `600 ${NODE_FONT}px ${mono}`;
      const nr = Math.ceil(NODE_R / NODE_CH);
      const nc = Math.ceil(NODE_R / NODE_CW);
      for (let r = -nr; r <= nr; r++) {
        const y = ny + r * NODE_CH;
        for (let c = -nc; c <= nc; c++) {
          const x = cx + c * NODE_CW;
          const dx = (x - cx) / R;
          const dy = (y - ny) / R;
          const q = dx * dx + dy * dy;
          if (q >= 1) continue;
          const z = Math.sqrt(1 - q);
          // light from the top left, like the main scene
          let light = clamp(-0.45 * dx - 0.55 * dy + 0.7 * z, 0, 1);
          if (growing) light = clamp(light + (hash(c + n * 9, r + seed) - 0.5) * 0.5, 0, 1);
          const i = Math.min(9, 3 + Math.round(light * 6));
          glyph(RAMP[i], x, y, accent, 0.35 + 0.65 * light);
        }
      }
      ctx.font = `500 ${FONT}px ${mono}`;
    });
    ctx.globalAlpha = 1;
  };

  const tick = (time: number) => {
    const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
    last = time;
    target = readTarget();
    current = reduce ? target : current + (target - current) * (1 - Math.exp(-dt * 7));
    const moving = Math.abs(target - current) > 0.4;
    draw(moving, time);
    if (moving && visible) requestAnimationFrame(tick);
    else {
      running = false;
      draw(false, time);
    }
  };

  const start = () => {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  };

  // the light / dark toggle changes the colours: read them again and redraw
  document.addEventListener('themechange', () => {
    const now = getComputedStyle(document.documentElement);
    ghost = now.getPropertyValue('--rule-strong').trim() || ghost;
    accent = now.getPropertyValue('--ascii').trim() || accent;
    ink = document.documentElement.dataset.theme === 'light';
    draw(false, 0);
  });

  const init = () => {
    layout();
    target = readTarget();
    // arriving from below: start empty and draw it; arriving already past it (reload mid-page): show it as it is
    current = root.getBoundingClientRect().top < 0 || reduce ? target : nodes[0] - BLOOM;
    draw(false, 0);

    new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
      },
      { rootMargin: '120px 0px' },
    ).observe(root);
    addEventListener('scroll', () => visible && start(), { passive: true });
    new ResizeObserver(() => {
      layout();
      draw(false, 0);
      if (visible) start();
    }).observe(root);
  };

  // draw with the site's monospace font once it is ready
  document.fonts.load(`500 ${FONT}px ${mono}`).catch(() => {}).finally(init);
}
