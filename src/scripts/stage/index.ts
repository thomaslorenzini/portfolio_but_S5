import * as THREE from 'three';
import { SHAPES, dustCloud, getShape, type Cloud, type ShapeConfig, type ShapeId } from './shapes';
import { buildAtlas, makeMaterials } from './shaders';

const MONO = '"Geist Mono Variable", ui-monospace, monospace';
const SANS = '"Geist Variable", system-ui, sans-serif';

type Place = { x: number; y: number; scale: number; opacity: number };
type Override = { from: Cloud; fromCfg: ShapeConfig; to: ShapeId; start: number; dur: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpAngle = (a: number, b: number, t: number) => a + wrap(b - a) * t;
const hexToVec = (h: string) => {
  const n = parseInt(h.replace('#', ''), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Give the main thread back between heavy steps, so booting the stage never blocks input for long. */
const yieldTask = () => new Promise<void>((r) => setTimeout(r, 0));

export type Stage = { setHeroShape(id: ShapeId): void; destroy(): void };

/**
 * Mounts the ASCII stage on a fixed, full-screen canvas.
 * Each `[data-chapter]` element of the page names a shape (`data-shape`) and holds a `[data-stage-slot]` where the shape
 * should sit. Scrolling from one chapter to the next morphs one shape into the next and glides it to its new slot.
 */
export async function mountStage(canvas: HTMLCanvasElement, accent: string): Promise<Stage | null> {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 899px)');
  const finePointer = matchMedia('(pointer: fine)').matches;
  const N = narrow.matches ? 9000 : 18000;

  await Promise.all([document.fonts.load(`500 64px ${MONO}`), document.fonts.load(`700 64px ${SANS}`)]).catch(() => {});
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
  const aRand = attr(4), aIdx = attr(1);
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

  const uniforms = {
    uRot: { value: new THREE.Matrix3() },
    uScale: { value: 1 },
    uMix: { value: 0 },
    uBurst: { value: reduce ? 0 : 1 },
    uTime: { value: 0 },
    uDpr: { value: 1 },
    uPush: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uCell: { value: new THREE.Vector2(8.4, 14) },
    uOffset: { value: new THREE.Vector2() },
    uMouse: { value: new THREE.Vector2(-9999, -9999) },
    uLight: { value: new THREE.Vector3(-0.4, 0.5, 1).normalize() },
    uAtlas: { value: buildAtlas(MONO) },
    uColor: { value: hexToVec(accent) },
    uAspect: { value: 0.6 },
    uOpacity: { value: 1 },
    uRelief: { value: 0.4 },
  };
  const { depth, color } = makeMaterials(uniforms);
  const depthPts = new THREE.Points(geo, depth);
  const colorPts = new THREE.Points(geo, color);
  depthPts.frustumCulled = colorPts.frustumCulled = false;
  depthPts.renderOrder = 0;
  colorPts.renderOrder = 1;
  scene.add(depthPts, colorPts);
  await yieldTask();

  const shape = (id: ShapeId) => getShape(id, N, SANS);
  // the first shapes, one task each; the others are prepared later, while the browser is idle
  const intro = reduce ? null : dustCloud(N);
  await yieldTask();
  shape(shapes[0]);
  await yieldTask();
  renderer.compile(scene, camera);
  await yieldTask();
  const idle = (cb: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(cb) : setTimeout(cb, 50));
  const pending = [...new Set(shapes.slice(1))];
  const prepareNext = () => {
    const id = pending.shift();
    if (!id) return;
    shape(id);
    idle(prepareNext);
  };
  setTimeout(() => idle(prepareNext), 2500);
  let pairKey = '';
  const setPair = (a: Cloud, b: Cloud) => {
    const key = `${a.id}|${b.id}`;
    if (key === pairKey) return;
    pairKey = key;
    (aPosA.array as Float32Array).set(a.pos);
    (aNorA.array as Float32Array).set(a.nor);
    (aPosB.array as Float32Array).set(b.pos);
    (aNorB.array as Float32Array).set(b.nor);
    for (const x of [aPosA, aNorA, aPosB, aNorB]) x.needsUpdate = true;
  };

  // ---------- layout ----------
  let vw = 1, vh = 1, focal = 1;
  let tops: number[] = [];
  let places: Place[] = [];

  const layout = () => {
    vw = innerWidth;
    vh = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    focal = vh / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const cellH = narrow.matches ? 11 : vw < 1280 ? 12 : 14;
    uniforms.uCell.value.set(cellH * 0.6, cellH);
    uniforms.uRes.value.set(vw, vh);
    uniforms.uDpr.value = dpr;
    tops = chapters.map((c) => c.getBoundingClientRect().top + scrollY);
    places = chapters.map((c) => {
      const slot = c.querySelector<HTMLElement>('[data-stage-slot]');
      const r = slot?.getBoundingClientRect();
      if (narrow.matches || !r || r.width < 10) {
        const px = Math.min(vw * 0.82, vh * 0.48);
        return { x: 0, y: 0.18, scale: (px / 2) * camera.position.z / focal, opacity: 0.26 };
      }
      const px = Math.min(r.width * 0.86, vh * 0.66);
      const cx = r.left + r.width / 2;
      return { x: (cx / vw) * 2 - 1, y: 0, scale: (px / 2) * camera.position.z / focal, opacity: 1 };
    });
  };
  layout();
  addEventListener('resize', layout);
  const ro = new ResizeObserver(() => layout());
  ro.observe(document.body);

  /** Scroll -> a continuous chapter position: 2.4 means 40 % of the way from chapter 2's shape to chapter 3's. */
  const chapterPosition = () => {
    let p = 0;
    for (let j = 0; j < chapters.length - 1; j++) {
      const s = tops[j + 1] - 0.9 * vh;
      const e = tops[j + 1] - 0.3 * vh;
      if (scrollY >= s) p = j + clamp((scrollY - s) / (e - s));
    }
    return p;
  };

  // ---------- input ----------
  const mouse = { x: -0.45, y: 0.5, tx: -0.45, ty: 0.5, px: -9999, py: -9999, inside: false };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = (e.clientX / vw) * 2 - 1;
    mouse.ty = -((e.clientY / vh) * 2 - 1);
    mouse.px = e.clientX;
    mouse.py = vh - e.clientY;
    mouse.inside = true;
  };
  const onLeave = () => {
    mouse.tx = -0.45;
    mouse.ty = 0.5;
    mouse.inside = false;
  };
  addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  // ---------- animation state ----------
  let P = chapterPosition();
  let override: Override | null = !intro
    ? null
    : { from: intro, fromCfg: { label: '', tilt: 0.3, spin: 'full', yaw: 0, relief: 0.3 }, to: shapes[0], start: performance.now(), dur: 2200 };
  let spin = 0;
  let pushAmt = 0;
  let last = performance.now();
  let raf = 0;
  let readyFlag = false;
  const rot = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');

  const yawOf = (cfg: ShapeConfig, t: number) => (cfg.spin === 'full' ? wrap(spin) : cfg.yaw + (reduce ? 0 : Math.sin(t * 0.55) * 0.42));

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const time = now / 1000;
    if (!reduce) spin += dt * 0.5;

    P = lerp(P, chapterPosition(), 1 - Math.exp(-dt * 7));
    if (override && P > 0.35) {
      shapes[0] = override.to;
      override = null;
    }

    let a: Cloud, b: Cloud, cfgA: ShapeConfig, cfgB: ShapeConfig, t: number, place: Place;
    if (override) {
      t = clamp((now - override.start) / override.dur);
      a = override.from;
      b = shape(override.to);
      cfgA = override.fromCfg;
      cfgB = SHAPES[override.to];
      place = places[0];
      if (t >= 1) override = null;
    } else {
      const j = Math.min(Math.floor(P), chapters.length - 2);
      t = j < 0 ? 0 : clamp(P - j);
      const ja = Math.max(j, 0);
      const jb = Math.min(ja + 1, chapters.length - 1);
      a = shape(shapes[ja]);
      b = shape(shapes[jb]);
      cfgA = SHAPES[shapes[ja]];
      cfgB = SHAPES[shapes[jb]];
      const k = smooth(t);
      const pa = places[ja], pb = places[jb];
      place = { x: lerp(pa.x, pb.x, k), y: lerp(pa.y, pb.y, k), scale: lerp(pa.scale, pb.scale, k), opacity: lerp(pa.opacity, pb.opacity, k) };
    }
    setPair(a, b);

    const k = smooth(t);
    mouse.x = lerp(mouse.x, mouse.tx, 1 - Math.exp(-dt * 5));
    mouse.y = lerp(mouse.y, mouse.ty, 1 - Math.exp(-dt * 5));
    pushAmt = lerp(pushAmt, mouse.inside && finePointer && !reduce ? 1 : 0, 1 - Math.exp(-dt * 6));

    euler.set(
      lerp(cfgA.tilt, cfgB.tilt, k) - mouse.y * 0.18,
      lerpAngle(yawOf(cfgA, time), yawOf(cfgB, time), k) + mouse.x * 0.3,
      0,
    );
    uniforms.uRot.value.setFromMatrix4(rot.makeRotationFromEuler(euler));
    uniforms.uMix.value = t;
    uniforms.uScale.value = place.scale;
    uniforms.uOffset.value.set(place.x, place.y);
    uniforms.uOpacity.value = place.opacity * (1 - 0.3 * Math.sin(Math.PI * k));
    uniforms.uRelief.value = lerp(cfgA.relief, cfgB.relief, k);
    uniforms.uTime.value = time;
    uniforms.uPush.value = pushAmt;
    uniforms.uMouse.value.set(mouse.px, mouse.py);
    uniforms.uLight.value.set(mouse.x * 1.3, mouse.y * 1.3, 1).normalize();

    renderer.render(scene, camera);
    if (import.meta.env.DEV) {
      const dbg = ((window as unknown as { __stage?: Record<string, unknown> }).__stage ??= {});
      Object.assign(dbg, { P, t, pair: pairKey, override: !!override, ms: performance.now() - now });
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
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stop();
    document.documentElement.classList.remove('stage-ready');
  });
  start();

  return {
    setHeroShape(id) {
      if (id === shapes[0] && !override) return;
      if (P < 0.35 && !reduce) {
        const current = override ? shape(override.to) : shape(shapes[0]);
        const currentCfg = override ? SHAPES[override.to] : SHAPES[shapes[0]];
        override = { from: current, fromCfg: currentCfg, to: id, start: performance.now(), dur: 1500 };
      }
      shapes[0] = id;
    },
    destroy() {
      stop();
      removeEventListener('resize', layout);
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      ro.disconnect();
      geo.dispose();
      depth.dispose();
      color.dispose();
      renderer.dispose();
    },
  };
}
