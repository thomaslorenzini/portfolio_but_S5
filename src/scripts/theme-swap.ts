/**
 * The light / dark switch, as an ASCII dissolve.
 *
 * A canvas covering the screen is painted with the OLD background, then the theme changes underneath it (so nothing
 * flashes). The cover then breaks up into characters in a wave that starts at the button: each cell becomes an orange
 * glyph at the front of the wave, then a glyph in the old background colour that thins out through the density ramp
 * ('@' → '.'), then nothing, revealing the page in its new theme. It lasts under half a second, and is skipped when the visitor
 * prefers reduced motion. The canvas ignores the pointer, so the page stays usable while it plays.
 */

const RAMP = '@%#*+=-:.';
const FRONT = '<>/\\|_*#';
const DURATION = 450; // ms
const SOFT = 0.22; // share of the timeline each cell needs to go from cover to empty

const hash = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function swapTheme(apply: () => void, origin: { x: number; y: number }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const css = () => getComputedStyle(root);
  const oldBg = css().getPropertyValue('--bg').trim();
  const accent = '#f2a03d';
  const mono = css().getPropertyValue('--mono').trim() || 'ui-monospace, monospace';

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (reduce || !ctx) {
    apply();
    return;
  }

  const W = innerWidth;
  const H = innerHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: `${W}px`,
    height: `${H}px`,
    zIndex: '200',
    pointerEvents: 'none',
  });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // the cover, painted before the theme changes: the first frame shows exactly the old page colour
  ctx.fillStyle = oldBg;
  ctx.fillRect(0, 0, W, H);
  document.body.append(canvas);
  apply();

  const FONT = 14;
  ctx.font = `600 ${FONT}px ${mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cw = Math.max(7, Math.ceil(ctx.measureText('@').width));
  const ch = 16;
  const cols = Math.ceil(W / cw);
  const rows = Math.ceil(H / ch);
  // the farthest corner sets the wave's reach
  const reach = Math.max(
    Math.hypot(origin.x, origin.y),
    Math.hypot(W - origin.x, origin.y),
    Math.hypot(origin.x, H - origin.y),
    Math.hypot(W - origin.x, H - origin.y),
  );
  // when each cell starts to break up (0..1 - SOFT): distance from the button, roughened so the front isn't a circle
  const start = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const d = Math.hypot(c * cw + cw / 2 - origin.x, r * ch + ch / 2 - origin.y) / reach;
      start[r * cols + c] = Math.min(1 - SOFT, Math.max(0, d * 0.72 + (hash(c, r) - 0.5) * 0.12));
    }
  }

  const t0 = performance.now();
  const frame = (now: number) => {
    const t = Math.min(1, (now - t0) / DURATION);
    // ease in-out: the wave gathers speed, crosses the page, then settles
    const k = t * t * (3 - 2 * t);
    const seed = Math.floor(now / 60);
    ctx.clearRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) {
      const y = r * ch;
      for (let c = 0; c < cols; c++) {
        const p = (k - start[r * cols + c]) / SOFT; // 0 = still covered, 1 = gone
        const x = c * cw;
        if (p <= 0) {
          ctx.fillStyle = oldBg;
          ctx.fillRect(x, y, cw, ch);
        } else if (p < 0.22) {
          // the front of the wave: flickering orange characters on the old background
          ctx.fillStyle = oldBg;
          ctx.fillRect(x, y, cw, ch);
          ctx.fillStyle = accent;
          ctx.fillText(FRONT[Math.floor(hash(c + seed, r) * FRONT.length)], x + cw / 2, y + ch / 2);
        } else if (p < 1) {
          // behind it, the old background thins out through the density ramp
          const i = Math.min(RAMP.length - 1, Math.floor(((p - 0.22) / 0.78) * RAMP.length));
          ctx.fillStyle = oldBg;
          ctx.fillText(RAMP[i], x + cw / 2, y + ch / 2);
        }
      }
    }
    if (t < 1) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
