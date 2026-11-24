import * as THREE from 'three';
import { SHAPES, dustCloud, getShape, type Cloud, type ShapeConfig, type ShapeId } from './shapes';
import { buildAtlas, makeMaterials } from './shaders';

const MONO = '"Geist Mono Variable", ui-monospace, monospace';

/**
 * A timed morph from what is on screen (the intro dust, or the hero shape before a switch) to the state the scroll
 * asks for. Its target is recomputed from the scroll on every frame, so when it ends nothing jumps.
 */
type Override = { from: Cloud; fromCfg: ShapeConfig; fromOp: number; start: number; dur: number };
/** Orientation and relief of what is drawn; `full` when its yaw is the free spin. */
type Pose = { tilt: number; yaw: number; relief: number; full: boolean };
/** A short morph shown while something on the page is hovered (a project row), then back to the chapter's shape. */
type Hover = { from: Cloud; fromCfg: ShapeConfig; to: Cloud; toCfg: ShapeConfig; start: number; active: boolean };
const HOVER_MS = 900;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpAngle = (a: number, b: number, t: number) => a + wrap(b - a) * t;
const hexToVec = (h: string) => {
  const n = parseInt(h.replace('#', ''), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Give the main thread back between heavy steps, so booting the stage never blocks input for long. */
const yieldTask = () => new Promise<void>((r) => setTimeout(r, 0));

export type Stage = { setHeroShape(id: ShapeId): void; setHover(id: ShapeId | null): void; destroy(): void };

/**
 * Mounts the ASCII stage on a canvas that lives in its own panel (it never sits under text).
 * Each `[data-chapter]` element of the page names a shape (`data-shape`); scrolling from one chapter to the next
 * morphs one shape into the next. Hovering the object tilts it toward the cursor; the light follows the cursor.
 */
export async function mountStage(canvas: HTMLCanvasElement, accent: string): Promise<Stage | null> {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 1023px)').matches;
  // fine characters need many particles: every visible cell of the surface must get at least one
  const N = small ? 16000 : 56000;

  await document.fonts.load(`500 64px ${MONO}`).catch(() => {});
  await yieldTask();

  const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
  if (!chapters.length) return null;
  const shapes = chapters.map((c) => (c.dataset.shape as ShapeId) ?? 'donut');

  // ---------- scene ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 7);
  camera.lookAt(0, 0, 0);

  const geo = new THREE.BufferGeometry();
  const attr = (size: number) => new THREE.BufferAttribute(new Float32Array(N * size), size);
  const aPosA = attr(3), aNorA = attr(3), aPosB = attr(3), aNorB = attr(3);
  const aRand = attr(4), aIdx = attr(1), aWildA = attr(1), aWildB = attr(1);
  const still = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    aRand.setXYZW(i, Math.random(), Math.random(), Math.random(), Math.random());
    aIdx.setX(i, i / N);
  }
  geo.setAttribute('position', aPosA);
  geo.setAttribute('aPosA', aPosA);
  geo.setAttribute('aNorA', aNorA);
  geo.setAttribute('aPosB', aPosB);
  geo.setAttribute('aNorB', aNorB);
  geo.setAttribute('aRand', aRand);
  geo.setAttribute('aIdx', aIdx);
  geo.setAttribute('aWildA', aWildA);
  geo.setAttribute('aWildB', aWildB);

  const uniforms = {
    uRot: { value: new THREE.Matrix3() },
    uScale: { value: 1 },
    uMix: { value: 0 },
    uBurst: { value: reduce ? 0 : 1 },
    uTime: { value: 0 },
    uDpr: { value: 1 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uCell: { value: new THREE.Vector2(4.8, 8) },
    uOffset: { value: new THREE.Vector2(0, 0) },
    uEdge: { value: new THREE.Vector4(0, 0, 0, 0) },
    uEdgeA: { value: 0 },
    uEdgeB: { value: 0 },
    uLight: { value: new THREE.Vector3(-0.4, 0.5, 1).normalize() },
    uAtlas: { value: buildAtlas(MONO) },
    uColor: { value: hexToVec(accent) },
    uAspect: { value: 0.6 },
    uOpacity: { value: 1 },
    uRelief: { value: 0 },
    uInk: { value: 0 },
  };
  // colours follow the theme (light / dark toggle in the bar)
  const onTheme = () => {
    const root = document.documentElement;
    const c = getComputedStyle(root).getPropertyValue('--ascii').trim();
    if (/^#[0-9a-f]{6}$/i.test(c)) uniforms.uColor.value.copy(hexToVec(c));
    uniforms.uInk.value = root.dataset.theme === 'light' ? 1 : 0;
  };
  onTheme();
  document.addEventListener('themechange', onTheme);
  const { depth, color } = makeMaterials(uniforms);
  const depthPts = new THREE.Points(geo, depth);
  const colorPts = new THREE.Points(geo, color);
  depthPts.frustumCulled = colorPts.frustumCulled = false;
  depthPts.renderOrder = 0;
  colorPts.renderOrder = 1;
  scene.add(depthPts, colorPts);
  await yieldTask();

  const shape = (id: ShapeId) => getShape(id, N);
  let pairKey = '';
  const setPair = (a: Cloud, b: Cloud) => {
    const key = `${a.id}|${b.id}`;
    if (key === pairKey) return;
    pairKey = key;
    (aPosA.array as Float32Array).set(a.pos);
    (aNorA.array as Float32Array).set(a.nor);
    (aPosB.array as Float32Array).set(b.pos);
    (aNorB.array as Float32Array).set(b.nor);
    (aWildA.array as Float32Array).set(a.wild ?? still);
    (aWildB.array as Float32Array).set(b.wild ?? still);
    for (const x of [aPosA, aNorA, aPosB, aNorB, aWildA, aWildB]) x.needsUpdate = true;
  };

  // the first shapes, one task each; the others are prepared while the browser is idle
  const intro = reduce ? null : dustCloud(N);
  await yieldTask();
  shape(shapes[0]);
  await yieldTask();
  renderer.compile(scene, camera);
  await yieldTask();
  const idle = (cb: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(cb) : setTimeout(cb, 50));
  const hoverShapes = [...document.querySelectorAll<HTMLElement>('[data-hover-shape]')].map((el) => el.dataset.hoverShape as ShapeId);
  const pending = [...new Set([...shapes.slice(1), ...hoverShapes])];
  const prepareNext = () => {
    const id = pending.shift();
    if (!id) return;
    shape(id);
    idle(prepareNext);
  };
  setTimeout(() => idle(prepareNext), 2500);

  /*
   * ---------- small screens: the object forms in each section's margin, and rests along the screen's edge ----------
   * Each section has a `[data-slot]` head: while it is on screen the object fills the free space right of its text.
   * As the head reaches the menu bar, the particles leave the shape and spread into a thin strip along the right edge
   * of the screen (uEdgeA/uEdgeB in the shader); when the next head comes up they gather into its shape. Everything is
   * driven by the scroll position: no jump.
   *
   * Smoothness on phones: the page scrolls on the compositor (120 Hz on recent iPhones) while drawing follows
   * requestAnimationFrame (60 Hz in Safari), so anything placed from the scroll position by script trails the text.
   * Hence the canvas (the right 72 % of the screen, twice as tall as it) has two places:
   * - while a head holds (or is gathering) the object, the canvas is pinned ON THE PAGE, centred on that head: it
   *   scrolls natively with the text, and the shape is drawn at a fixed spot inside it (only the particles still in the
   *   strip or on their way depend on the scroll; the canvas is tall enough to cover the whole screen meanwhile);
   * - with only the strip left, the canvas is fixed to the screen and redrawn a few times a second, with a fraction of
   *   the particles and no depth pass.
   */
  const docking = matchMedia('(max-width: 1023px)');
  const viewer = canvas.parentElement as HTMLElement;
  const split = viewer.parentElement as HTMLElement;
  const slots = chapters.map((c) => c.querySelector<HTMLElement>('[data-slot]'));
  const BAR = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 56;
  const MIN_R = 20;
  const GAP = 20; // between the end of the text and the object
  const EDGE = 12; // between the object and the screen's right edge: the whole object always stays on screen
  const STRIP_N = Math.min(N, 3000); // enough to fill the strip's cells
  const STRIP_MS = 110; // the strip only flickers: a few frames per second
  /** Per head, measured once per layout change (not per frame): page position, height, start of the free space. */
  let slotTop: number[] = [], slotH: number[] = [], freeLeft: number[] = [], splitTop = 0;
  const measure = () => {
    const sy = scrollY;
    splitTop = split.getBoundingClientRect().top + sy;
    slots.forEach((el, i) => {
      const b = el?.getBoundingClientRect();
      slotTop[i] = b ? b.top + sy : -1e9;
      slotH[i] = b?.height ?? 0;
      let right = 0; // the right end of the head's actual text lines
      for (const child of el?.children ?? []) {
        if (child.classList.contains('slot')) continue;
        const range = document.createRange();
        range.selectNodeContents(child);
        for (const r of range.getClientRects()) if (r.width > 2) right = Math.max(right, r.right);
      }
      freeLeft[i] = right + GAP;
    });
  };

  // ---------- layout: the canvas fills its panel (large screens) or a band on the right (small screens) ----------
  let W = 1, H = 1, focal = 1, scale = 1, radiusPx = 1;
  let tops: number[] = [];
  const layout = () => {
    measure();
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    focal = H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    radiusPx = Math.min(W, H) * 0.4;
    scale = (radiusPx * camera.position.z) / focal;
    const cellH = small ? 6 : 8;
    uniforms.uCell.value.set(cellH * 0.6, cellH);
    uniforms.uRes.value.set(W, H);
    uniforms.uDpr.value = dpr;
    tops = chapters.map((c) => c.getBoundingClientRect().top + scrollY);
    placed = ''; // re-place the canvas with the new measures
  };
  let placed = '';
  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  ro.observe(document.body);
  document.fonts.ready.then(layout).catch(() => {});

  /*
   * How formed the object is follows the scroll with a little delay (EASE_RATE, per second): a quick flick no longer
   * throws it into the strip at once, the move goes on for a few tenths of a second after the finger stops (when the
   * scroll is steady, so it is also the smoothest part on iPhone). The scroll windows are wider than before as well.
   */
  const ARRIVE = 0.4; // head rising from 85 % to 45 % of the screen
  // The object stays whole until its top touches the menu bar, then spreads into the strip while it slides under the
  // bar: done when its middle is half a radius above the bar's edge. Measured on the object itself, so on every screen.
  const LEAVE_START = 8; // px between the object's top and the bar when it starts to leave
  const LEAVE_END = 0.5; // in radii: the object's middle above the bar's edge when it has left
  const EASE_RATE = 5;
  // an exponential ease never quite ends: below this speed (per second) it goes on at this speed, so a move always
  // ends within about half a second
  const MIN_SPEED = 0.8;
  /** The largest object that fits between the head's text and the screen's edge, and in the head's height. */
  const radiusOf = (i: number) => Math.max(MIN_R, Math.min((innerWidth - EDGE - freeLeft[i]) / 2, slotH[i] * 0.48));
  const raw: number[] = slots.map(() => 0);
  const kd: number[] = slots.map(() => 0);
  let holder = -1;
  let eased = false;
  /** The head that holds the object (-1: none, all particles in the strip), how formed it is (0-1), and its pose. */
  const travel = (dt: number) => {
    const vh = innerHeight;
    let best = -1;
    slots.forEach((_, i) => {
      const top = slotTop[i] - scrollY, h = slotH[i];
      const arrive = clamp((0.85 * vh - top) / (ARRIVE * vh));
      const r = radiusOf(i), mid = top + h / 2;
      const from = BAR + LEAVE_START + r, to = BAR - LEAVE_END * r; // where the object's middle starts / ends leaving
      const leave = clamp((mid - to) / (from - to));
      raw[i] = top + h < 0 || top > vh ? 0 : Math.min(arrive, leave);
      if (raw[i] > 0 && (best < 0 || raw[i] > raw[best])) best = i;
    });
    // the head holding the object lets it go completely before another one gathers it: never a jump between shapes.
    // If its object is already out of sight (under the menu bar or below the screen), nobody sees it go: it is let go
    // at once, so a fast scroll never waits for an invisible object to spread into the strip.
    if (holder >= 0 && holder !== best && kd[holder] > 0) {
      const mid = slotTop[holder] - scrollY + slotH[holder] / 2, r = radiusOf(holder);
      if (mid + r < BAR || mid - r > vh) kd[holder] = 0;
    }
    if (holder < 0 || kd[holder] <= 0) holder = best;
    slots.forEach((_, i) => {
      const target = i === holder ? raw[i] : 0;
      if (!eased || reduce) return void (kd[i] = target);
      const gap = target - kd[i];
      const step = Math.max(Math.abs(damp(kd[i], target, EASE_RATE, dt) - kd[i]), MIN_SPEED * dt);
      kd[i] = Math.abs(gap) <= step ? target : kd[i] + Math.sign(gap) * step;
    });
    eased = true;
    const at = { i: -1, k: 0, x: 0, y: 0, r: MIN_R, pin: false };
    if (holder < 0 || kd[holder] <= 0) return at;
    const i = holder, top = slotTop[i] - scrollY, h = slotH[i];
    const r = radiusOf(i), mid = top + h / 2;
    // the canvas (centred on the head, H tall) covers the whole screen only while the head's middle stays this close
    const pin = mid >= vh - H / 2 && mid <= H / 2;
    return Object.assign(at, { i, k: kd[i], x: freeLeft[i] + r, y: mid, r, pin });
  };

  /**
   * Puts the canvas on the page around a landed head, or fixes it to the screen. Returns the canvas's top in screen
   * coordinates, to convert screen positions into canvas positions.
   */
  let anchorY = 0;
  const place = (landedOn: number) => {
    const mode = landedOn >= 0 ? `head-${landedOn}` : 'screen';
    if (mode !== placed) {
      placed = mode;
      if (landedOn >= 0) {
        anchorY = slotTop[landedOn] + slotH[landedOn] / 2 - H / 2;
        viewer.classList.remove('on-screen');
        viewer.style.transform = `translate3d(0, ${anchorY - splitTop}px, 0)`;
      } else {
        viewer.classList.add('on-screen');
        viewer.style.transform = '';
      }
    }
    return landedOn >= 0 ? anchorY - scrollY : 0;
  };
  const unplace = () => {
    if (!placed) return;
    placed = '';
    viewer.classList.remove('on-screen');
    viewer.style.transform = '';
  };

  /** Scroll -> a continuous chapter position: 2.4 means 40 % of the way from chapter 2's shape to chapter 3's. */
  const chapterPosition = () => {
    const vh = innerHeight;
    let p = 0;
    for (let j = 0; j < chapters.length - 1; j++) {
      const s = tops[j + 1] - 0.85 * vh;
      const e = tops[j + 1] - 0.25 * vh;
      if (scrollY >= s) p = j + clamp((scrollY - s) / (e - s));
    }
    return p;
  };

  // ---------- pointer: hovering the object tilts it, the light follows ----------
  const finePointer = matchMedia('(pointer: fine)').matches;
  const pointer = { x: 0, y: 0, over: 0, has: false };
  const tilt = { yaw: 0, pitch: 0, lx: -0.45, ly: 0.5 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - (r.left + r.width / 2)) / radiusPx;
    pointer.y = (e.clientY - (r.top + r.height / 2)) / radiusPx;
    pointer.has = true;
  };
  const onLeave = () => (pointer.has = false);
  addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  // ---------- animation state ----------
  let P = chapterPosition();
  let override: Override | null = intro
    ? { from: intro, fromCfg: { label: '', tilt: 0.3, spin: 'full', yaw: 0, relief: 0 }, fromOp: 1, start: performance.now(), dur: 2000 }
    : null;
  let hover: Hover | null = null;
  const settled = () => Math.abs(P - Math.round(P)) < 0.03;
  const chapterAt = () => clamp(Math.round(P), 0, chapters.length - 1);
  let spin = 0;
  let last = performance.now();
  let raf = 0;
  let readyFlag = false;
  let lastDraw = 0;
  let wasStripOnly = false;
  const rot = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');
  const sway = (t: number) => (reduce ? 0 : Math.sin(t * 0.5) * 0.3);
  const yawOf = (cfg: ShapeConfig, t: number) => (cfg.spin === 'full' ? wrap(spin) : cfg.yaw + sway(t));
  const poseOf = (cfgA: ShapeConfig, cfgB: ShapeConfig, k: number, time: number): Pose => ({
    tilt: lerp(cfgA.tilt, cfgB.tilt, k),
    yaw: lerpAngle(yawOf(cfgA, time), yawOf(cfgB, time), k),
    relief: lerp(cfgA.relief, cfgB.relief, k),
    full: cfgA.spin === 'full' && cfgB.spin === 'full',
  });
  /** Characters fade a little halfway through a morph. */
  const dip = (k: number) => 1 - 0.25 * Math.sin(Math.PI * k);

  /** What the last frame drew, so a new morph can start exactly from it. */
  const shown = {
    a: null as Cloud | null,
    b: null as Cloud | null,
    t: 0,
    pose: { tilt: 0, yaw: 0, relief: 0, full: true } as Pose,
    op: 1,
  };
  let snapCount = 0;
  /**
   * The cloud and orientation currently on screen. Mid-morph, every particle's position is recomputed on the CPU with
   * the vertex shader's own formula, so an interrupted morph resumes from where the characters are — never a jump.
   */
  const onScreen = (): { cloud: Cloud; cfg: ShapeConfig; op: number } => {
    const { a, b, t, pose, op } = shown;
    if (!a || !b) {
      const id = shapes[chapterAt()];
      return { cloud: shape(id), cfg: SHAPES[id], op: 1 };
    }
    const cfg: ShapeConfig = {
      label: '',
      tilt: pose.tilt,
      relief: pose.relief,
      spin: pose.full ? 'full' : 'sway',
      yaw: pose.full ? 0 : pose.yaw - sway(performance.now() / 1000),
    };
    return { cloud: t <= 0.001 ? a : t >= 0.999 ? b : mixCloud(a, b, t), cfg, op };
  };

  /** Cache for the scroll state an override heads to: only recomputed when the scroll moved. */
  let target = { key: '', t: -1, cloud: null as Cloud | null };
  const scrollCloud = (a: Cloud, b: Cloud, t: number) => {
    if (t <= 0.001) return a;
    if (t >= 0.999) return b;
    const key = `${a.id}|${b.id}`;
    if (key !== target.key || Math.abs(t - target.t) > 0.004 || !target.cloud) {
      target = { key, t, cloud: mixCloud(a, b, t) };
    }
    return target.cloud!;
  };

  /** The positions the shader draws for the pair (a, b) at mix t, computed on the CPU. */
  const mixCloud = (a: Cloud, b: Cloud, t: number): Cloud => {
    const pos = new Float32Array(N * 3);
    const nor = new Float32Array(N * 3);
    const wild = new Float32Array(N);
    const rnd = aRand.array as Float32Array;
    const idx = aIdx.array as Float32Array;
    const burst = uniforms.uBurst.value;
    for (let i = 0; i < N; i++) {
      const delay = rnd[i * 4] * 0.25 + idx[i] * 0.2;
      let e = clamp((t - delay) / 0.55);
      e = e * e * (3 - 2 * e);
      const fly = Math.sin(e * Math.PI) * burst * (0.18 + rnd[i * 4 + 1] * 0.42);
      wild[i] = Math.max(Math.sin(e * Math.PI) * burst, lerp(a.wild?.[i] ?? 0, b.wild?.[i] ?? 0, e));
      let dx = rnd[i * 4 + 1] * 2 - 1 + 0.001, dy = rnd[i * 4 + 2] * 2 - 1 + 0.001, dz = rnd[i * 4 + 3] * 2 - 1 + 0.001;
      const dl = Math.hypot(dx, dy, dz);
      dx /= dl; dy /= dl; dz /= dl;
      let nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        pos[j] = a.pos[j] + (b.pos[j] - a.pos[j]) * e;
        const n = a.nor[j] + (b.nor[j] - a.nor[j]) * e;
        if (k === 0) nx = n; else if (k === 1) ny = n; else nz = n;
      }
      pos[i * 3] += dx * fly;
      pos[i * 3 + 1] += dy * fly;
      pos[i * 3 + 2] += dz * fly;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nor[i * 3] = nx / nl;
      nor[i * 3 + 1] = ny / nl;
      nor[i * 3 + 2] = nz / nl;
    }
    return { id: `snapshot-${++snapCount}`, pos, nor, wild };
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const time = now / 1000;

    // while the cursor is over the object it slows down, so it can be examined
    const dist = Math.hypot(pointer.x, pointer.y);
    pointer.over = damp(pointer.over, pointer.has && finePointer && dist < 1.25 ? 1 : 0, 6, dt);
    if (!reduce) spin += dt * 0.45 * (1 - 0.8 * pointer.over);

    P = damp(P, chapterPosition(), 7, dt);
    // small screens: the shape comes from the head on screen, formed out of (or spread into) the edge strip
    const at = docking.matches ? travel(dt) : null;
    if (at) {
      hover = null;
      if (override && (at.i !== 0 || at.k < 1)) override = null;
    }

    // the state the scroll asks for: chapter ja's shape morphing into chapter jb's
    let a: Cloud, b: Cloud, cfgA: ShapeConfig, cfgB: ShapeConfig, t: number;
    let edge = 0;
    if (at && !override) {
      const id = shapes[Math.max(at.i, 0)];
      a = b = shape(id);
      cfgA = cfgB = SHAPES[id];
      edge = at.k < 1 ? 1 : 0;
      t = at.k < 1 ? at.k : 0;
    } else {
      const j = at ? 0 : Math.min(Math.floor(P), chapters.length - 2);
      const ja = Math.max(j, 0);
      const jb = at ? 0 : Math.min(ja + 1, chapters.length - 1);
      t = at ? 0 : clamp(P - ja);
      a = shape(shapes[ja]);
      b = shape(shapes[jb]);
      cfgA = SHAPES[shapes[ja]];
      cfgB = SHAPES[shapes[jb]];
    }
    if (!override && !at) {
      if (hover && !settled()) hover = null; // scrolling away cancels the hover morph
      if (hover) {
        t = clamp((now - hover.start) / HOVER_MS);
        a = hover.from;
        b = hover.to;
        cfgA = hover.fromCfg;
        cfgB = hover.toCfg;
        if (t >= 1 && !hover.active) {
          hover = null;
          const c = chapterAt();
          a = b = shape(shapes[c]);
          cfgA = cfgB = SHAPES[shapes[c]];
          t = 0;
        }
      }
    }
    let pose = poseOf(cfgA, cfgB, smooth(t), time);
    let op = dip(smooth(t));
    // a timed morph (intro, hero switch) lands on the scroll state itself, wherever the page is: no jump when it ends
    if (override) {
      const to = clamp((now - override.start) / override.dur);
      const ko = smooth(to);
      const from = poseOf(override.fromCfg, override.fromCfg, 0, time);
      pose = {
        tilt: lerp(from.tilt, pose.tilt, ko),
        yaw: lerpAngle(from.yaw, pose.yaw, ko),
        relief: lerp(from.relief, pose.relief, ko),
        full: from.full && pose.full,
      };
      op = lerp(override.fromOp, op, ko) * dip(ko);
      b = scrollCloud(a, b, t);
      a = override.from;
      t = to;
      if (to >= 1) override = null;
    }
    uniforms.uEdgeA.value = edge;
    uniforms.uEdgeB.value = at && at.i < 0 ? 1 : 0;
    setPair(a, b);
    Object.assign(shown, { a, b, t, pose, op });

    // tilt: the side under the cursor is pressed away, like a card under a finger
    const px = clamp(pointer.x, -1.2, 1.2), py = clamp(pointer.y, -1.2, 1.2);
    tilt.yaw = damp(tilt.yaw, px * 0.55 * pointer.over, 5, dt);
    tilt.pitch = damp(tilt.pitch, py * 0.45 * pointer.over, 5, dt);
    tilt.lx = damp(tilt.lx, pointer.has ? clamp(pointer.x, -1.6, 1.6) : -0.45, 4, dt);
    tilt.ly = damp(tilt.ly, pointer.has ? clamp(-pointer.y, -1.6, 1.6) : 0.5, 4, dt);

    euler.set(pose.tilt + tilt.pitch, pose.yaw + tilt.yaw, 0);
    uniforms.uRot.value.setFromMatrix4(rot.makeRotationFromEuler(euler));
    uniforms.uMix.value = t;
    let stripOnly = false;
    if (at) {
      const top = place(at.pin ? at.i : -1); // canvas top, in screen coordinates
      const left = innerWidth - W;
      // the strip, in canvas px with y up (as in the shader): a few character columns along the right edge
      uniforms.uEdge.value.set(W - 10, W - 1, H - (innerHeight - 12 - top), H - (BAR + 12 - top));
      if (at.i >= 0) {
        uniforms.uOffset.value.set(at.x - left - W / 2, H / 2 - (at.y - top));
        uniforms.uScale.value = (at.r * camera.position.z) / focal;
      }
      stripOnly = at.i < 0;
    } else {
      unplace();
      uniforms.uOffset.value.set(0, 0);
      uniforms.uScale.value = scale;
    }
    uniforms.uOpacity.value = op;
    uniforms.uRelief.value = pose.relief;
    uniforms.uTime.value = time;
    uniforms.uLight.value.set(tilt.lx, tilt.ly, 1).normalize();

    // with only the strip on screen, a few frames per second are enough, with fewer particles and no depth pass
    if (stripOnly && wasStripOnly && now - lastDraw < STRIP_MS) return;
    wasStripOnly = stripOnly;
    lastDraw = now;
    geo.setDrawRange(0, stripOnly ? STRIP_N : N);
    depthPts.visible = !stripOnly;
    renderer.render(scene, camera);
    if (import.meta.env.DEV) {
      const dbg = ((window as unknown as { __stage?: Record<string, unknown> }).__stage ??= {});
      Object.assign(dbg, { P, t, pair: pairKey, over: pointer.over, ms: performance.now() - now });
    }
    if (!readyFlag) {
      readyFlag = true;
      document.documentElement.classList.add('stage-ready');
    }
  };

  const start = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  // no frames while the tab is hidden or the panel is off screen (on small screens the loop places the canvas itself,
  // so it must keep running)
  let inView = true;
  const onVisibility = () => (document.hidden || (!inView && !docking.matches) ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);
  const seen = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    onVisibility();
  });
  seen.observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stop();
    document.documentElement.classList.remove('stage-ready');
  });
  start();

  return {
    setHeroShape(id) {
      if (id === shapes[0] && !override) return;
      // the hero shape is still (partly) on screen: morph from what is drawn to the new scroll state
      if (P < 0.999 && !reduce) {
        const { cloud, cfg, op } = onScreen();
        override = { from: cloud, fromCfg: cfg, fromOp: op, start: performance.now(), dur: 1400 };
      }
      shapes[0] = id;
    },
    setHover(id) {
      if (override || !settled()) return;
      const c = chapterAt();
      if (id && hover?.active && hover.to === shape(id)) return;
      if (!id && !hover) return;
      // the new morph starts from the characters as they are right now, even halfway through another morph
      const { cloud: from, cfg: fromCfg } = onScreen();
      if (id) {
        hover = { from, fromCfg, to: shape(id), toCfg: SHAPES[id], start: performance.now(), active: true };
      } else if (hover) {
        hover = { from, fromCfg, to: shape(shapes[c]), toCfg: SHAPES[shapes[c]], start: performance.now(), active: false };
      }
    },
    destroy() {
      stop();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('themechange', onTheme);
      ro.disconnect();
      seen.disconnect();
      geo.dispose();
      depth.dispose();
      color.dispose();
      renderer.dispose();
    },
  };
}
