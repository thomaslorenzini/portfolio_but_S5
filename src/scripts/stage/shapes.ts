import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Every shape is a cloud of N points (position + normal) sampled on its surface, centred and scaled to a radius of 1.
 * All clouds have the same N, so point i of one shape can fly to point i of another: that is the whole morph.
 * Points are sorted bottom to top, so the morph flows instead of crossing the whole object.
 */
export type ShapeId = 'donut' | 'typescript' | 'mug' | 'browser' | 'cap' | 'envelope';
export type Cloud = { id: string; pos: Float32Array; nor: Float32Array };
/** `relief`: how much depth brightens a character; high for flat, embossed shapes so their details read. */
export type ShapeConfig = { label: string; tilt: number; spin: 'full' | 'sway'; yaw: number; relief: number };

export const SHAPES: Record<ShapeId, ShapeConfig> = {
  donut: { label: 'Donut', tilt: 0.62, spin: 'full', yaw: 0, relief: 0 },
  typescript: { label: 'TypeScript', tilt: 0.1, spin: 'sway', yaw: -0.2, relief: 2.6 },
  mug: { label: 'Tasse', tilt: 0.36, spin: 'sway', yaw: 0.85, relief: 0 },
  browser: { label: 'Navigateur', tilt: 0.12, spin: 'sway', yaw: 0.25, relief: 4 },
  cap: { label: 'Toque', tilt: 0.72, spin: 'full', yaw: 0, relief: 0 },
  envelope: { label: 'Enveloppe', tilt: 0.12, spin: 'sway', yaw: -0.25, relief: 4 },
};

/** Shapes offered by the hero picker. Add an id here (and a builder below) to offer a new one. */
export const HERO_CHOICES: ShapeId[] = ['donut', 'typescript'];

const prep = (g: THREE.BufferGeometry) => {
  const out = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(out.attributes)) if (name !== 'position' && name !== 'normal') out.deleteAttribute(name);
  if (!out.attributes.normal) out.computeVertexNormals();
  return out;
};

const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map(prep))!;

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

const slab = (shape: THREE.Shape, depth: number, bevel = 0.03) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
};

const tube = (pts: [number, number, number][], r: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, r, 8, false);

const BUILDERS: Record<Exclude<ShapeId, 'typescript'>, () => THREE.BufferGeometry> = {
  donut: () => new THREE.TorusGeometry(1, 0.46, 48, 120),

  mug: () => {
    const profile = [
      [0.001, -1], [0.78, -1], [0.86, -0.96], [0.9, -0.8], [0.95, 0.95], [0.95, 1.02], [0.86, 1.02], [0.82, 0.9], [0.77, -0.82], [0.001, -0.82],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.LatheGeometry(profile, 72);
    const handle = new THREE.TorusGeometry(0.42, 0.1, 16, 48, Math.PI);
    handle.rotateZ(-Math.PI / 2);
    handle.translate(0.93, 0.05, 0);
    const coffee = new THREE.CircleGeometry(0.8, 48);
    coffee.rotateX(-Math.PI / 2);
    coffee.translate(0, 0.68, 0);
    const steam = [-0.3, 0.05, 0.38].map((x, i) =>
      tube([[x, 1.12, 0], [x + 0.14, 1.38, 0.05], [x - 0.08, 1.62, 0], [x + 0.1, 1.88 + i * 0.06, 0]], 0.045),
    );
    return merge([body, handle, coffee, ...steam]);
  },

  browser: () => {
    const frame = slab(roundedRect(3.4, 2.3, 0.16), 0.12);
    frame.translate(0, 0, -0.06);
    const parts: THREE.BufferGeometry[] = [frame, box(3.4, 0.34, 0.2, 0, 0.98, 0.12)];
    [-1.5, -1.3, -1.1].forEach((x) => {
      const dot = new THREE.CylinderGeometry(0.075, 0.075, 0.12, 20);
      dot.rotateX(Math.PI / 2);
      dot.translate(x, 0.98, 0.26);
      parts.push(dot);
    });
    parts.push(box(1.7, 0.18, 0.1, 0.6, 0.98, 0.26)); // address bar
    parts.push(box(1.6, 0.5, 0.24, -0.7, 0.42, 0.14)); // hero block
    [0.0, -0.2, -0.4].forEach((y, i) => parts.push(box(1.5 - i * 0.35, 0.09, 0.18, -0.75 - i * 0.17, y, 0.11)));
    [0.55, 1.25].forEach((x) => parts.push(box(0.58, 0.95, 0.24, x, 0.0, 0.14)));
    parts.push(box(2.9, 0.3, 0.16, 0, -0.75, 0.1)); // footer bar
    return merge(parts);
  },

  cap: () => {
    const board = new THREE.BoxGeometry(2.7, 0.1, 2.7);
    board.rotateY(Math.PI / 4);
    board.translate(0, 0.3, 0);
    const skull = new THREE.CylinderGeometry(0.95, 1.0, 0.72, 48, 1, true);
    skull.translate(0, -0.08, 0);
    const rim = new THREE.TorusGeometry(1.0, 0.05, 10, 48);
    rim.rotateX(Math.PI / 2);
    rim.translate(0, -0.44, 0);
    const button = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 20);
    button.translate(0, 0.39, 0);
    const cord = tube([[0, 0.38, 0], [0.9, 0.37, 0.05], [1.85, 0.34, 0.02], [1.9, 0.05, 0.02], [1.9, -0.4, 0.02]], 0.035);
    const tassel = new THREE.CylinderGeometry(0.05, 0.16, 0.5, 16);
    tassel.translate(1.9, -0.65, 0.02);
    return merge([board, skull, rim, button, cord, tassel]);
  },

  envelope: () => {
    const w = 3.2;
    const h = 2.1;
    const body = slab(roundedRect(w, h, 0.08), 0.12);
    body.translate(0, 0, -0.06);
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-w / 2 + 0.06, h / 2 - 0.06);
    flapShape.lineTo(w / 2 - 0.06, h / 2 - 0.06);
    flapShape.lineTo(0, -0.05);
    flapShape.closePath();
    const flap = slab(flapShape, 0.18, 0.03);
    flap.translate(0, 0, 0.06);
    const folds = [
      tube([[-w / 2 + 0.08, -h / 2 + 0.08, 0.12], [-0.55, -0.25, 0.14], [-0.25, -0.05, 0.14]], 0.06),
      tube([[w / 2 - 0.08, -h / 2 + 0.08, 0.12], [0.55, -0.25, 0.14], [0.25, -0.05, 0.14]], 0.06),
    ];
    const seal = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 32);
    seal.rotateX(Math.PI / 2);
    seal.translate(0, 0.02, 0.3);
    return merge([body, flap, ...folds, seal]);
  },
};

/** Normalise a sampled cloud: centre it, scale it to a radius of 1, sort it bottom to top. */
function finish(id: string, pos: Float32Array, nor: Float32Array): Cloud {
  const n = pos.length / 3;
  const c = new THREE.Vector3();
  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (let i = 0; i < n; i++) {
    min.min(c.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    max.max(c);
  }
  const mid = min.add(max).multiplyScalar(0.5);
  let r = 0;
  for (let i = 0; i < n; i++) {
    pos[i * 3] -= mid.x;
    pos[i * 3 + 1] -= mid.y;
    pos[i * 3 + 2] -= mid.z;
    r = Math.max(r, Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
  }
  // sort by height with a native numeric sort: each key packs the quantised height and the index (n < 65536)
  const keys = new Float64Array(n);
  for (let i = 0; i < n; i++) keys[i] = Math.round((pos[i * 3 + 1] / r + 2) * 1e5) * 65536 + i;
  keys.sort();
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  for (let dst = 0; dst < n; dst++) {
    const src = keys[dst] % 65536;
    for (let k = 0; k < 3; k++) {
      P[dst * 3 + k] = pos[src * 3 + k] / r;
      N[dst * 3 + k] = nor[src * 3 + k];
    }
  }
  return { id, pos: P, nor: N };
}

function sampleGeometry(id: string, g: THREE.BufferGeometry, n: number): Cloud {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(g)).build();
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sampler.sample(p, q);
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
    nor[i * 3] = q.x;
    nor[i * 3 + 1] = q.y;
    nor[i * 3 + 2] = q.z;
  }
  g.dispose();
  return finish(id, pos, nor);
}

/**
 * The TypeScript logo, extruded from a raster: a rounded square with "TS" embossed in its bottom-right corner.
 * Front faces, back face and the walls between height levels are sampled separately.
 */
function sampleTypeScript(n: number, font: string): Cloud {
  const S = 260;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = 'rgb(128,0,0)';
  g.beginPath();
  g.roundRect(S * 0.04, S * 0.04, S * 0.92, S * 0.92, S * 0.09);
  g.fill();
  g.fillStyle = 'rgb(255,0,0)';
  g.font = `700 ${S * 0.42}px ${font}`;
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  g.fillText('TS', S * 0.9, S * 0.86);
  const data = g.getImageData(0, 0, S, S).data;
  const BASE = 0.32;
  const TOP = 0.62;
  const height = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= S || y >= S) return -1;
    const v = data[(y * S + x) * 4];
    return v > 192 ? TOP : v > 64 ? BASE : -1;
  };
  const front: [number, number][] = [];
  const walls: [number, number, number, number, number][] = []; // x, y, z0, z1, direction
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const h = height(x, y);
      if (h < 0) continue;
      front.push([x, y]);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy], dir) => {
        const hn = height(x + dx, y + dy);
        if (hn < h) walls.push([x, y, Math.max(hn, 0), h, dir]);
      });
    }
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < n; i++) {
    const r = Math.random();
    let x: number, y: number, z: number, nx = 0, ny = 0, nz = 0;
    if (r < 0.6) {
      [x, y] = front[(Math.random() * front.length) | 0];
      z = height(x, y);
      nz = 1;
    } else if (r < 0.72) {
      [x, y] = front[(Math.random() * front.length) | 0];
      z = 0;
      nz = -1;
    } else {
      const w = walls[(Math.random() * walls.length) | 0];
      [x, y] = w;
      z = w[2] + Math.random() * (w[3] - w[2]);
      [nx, ny] = dirs[w[4]];
      ny = -ny;
    }
    const jx = Math.random() - 0.5;
    const jy = Math.random() - 0.5;
    pos.set([((x + jx) / S - 0.5) * 2.6, -((y + jy) / S - 0.5) * 2.6, z - 0.31], i * 3);
    nor.set([nx, ny, nz], i * 3);
  }
  return finish('typescript', pos, nor);
}

/** A loose sphere of points: the dust the hero shape assembles from on load. */
export function dustCloud(n: number): Cloud {
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.randomDirection();
    nor[i * 3] = v.x;
    nor[i * 3 + 1] = v.y;
    nor[i * 3 + 2] = v.z;
    const d = 1.4 + Math.random() * 1.6;
    pos[i * 3] = v.x * d;
    pos[i * 3 + 1] = v.y * d;
    pos[i * 3 + 2] = v.z * d;
  }
  const c = finish('dust', pos, nor);
  for (let i = 0; i < c.pos.length; i++) c.pos[i] *= 2.4;
  return c;
}

const cache = new Map<string, Cloud>();

export function getShape(id: ShapeId, n: number, font: string): Cloud {
  const key = `${id}:${n}`;
  let c = cache.get(key);
  if (!c) {
    c = id === 'typescript' ? sampleTypeScript(n, font) : sampleGeometry(id, BUILDERS[id](), n);
    cache.set(key, c);
  }
  return c;
}
