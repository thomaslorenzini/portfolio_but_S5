import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Every shape is a cloud of N points (position + normal) sampled on its surface, centred and scaled to a radius of 1.
 * All clouds have the same N, so point i of one shape can fly to point i of another: that is the whole morph.
 * Points are sorted bottom to top, so the morph flows instead of crossing the whole object.
 */
export type ShapeId = 'donut' | 'code' | 'mug' | 'browser' | 'cap' | 'dish' | 'envelope' | 'garment' | 'f1' | 'bluesky';
/** `wild`: per particle, how much it is still in flight (snapshots taken mid-morph); missing means 0. */
export type Cloud = { id: string; pos: Float32Array; nor: Float32Array; wild?: Float32Array };
/** `relief`: how much depth brightens a character; high for flat, embossed shapes so their details read. */
export type ShapeConfig = { label: string; tilt: number; spin: 'full' | 'sway'; yaw: number; relief: number };

export const SHAPES: Record<ShapeId, ShapeConfig> = {
  donut: { label: 'Donut', tilt: 0.62, spin: 'full', yaw: 0, relief: 0 },
  code: { label: '</>', tilt: 0.16, spin: 'sway', yaw: -0.3, relief: 0.5 },
  mug: { label: 'Tasse', tilt: 0.36, spin: 'sway', yaw: 0.85, relief: 0 },
  browser: { label: 'Navigateur', tilt: 0.12, spin: 'sway', yaw: 0.25, relief: 4 },
  cap: { label: 'Toque', tilt: 0.72, spin: 'full', yaw: 0, relief: 0 },
  dish: { label: 'Antenne', tilt: 0.08, spin: 'sway', yaw: 0.3, relief: 0.4 },
  envelope: { label: 'Enveloppe', tilt: 0.12, spin: 'sway', yaw: -0.25, relief: 4 },
  // shown while a project is hovered
  garment: { label: 'Vêtement', tilt: 0.1, spin: 'sway', yaw: -0.25, relief: 1.6 },
  f1: { label: 'Formule 1', tilt: 0.3, spin: 'sway', yaw: 0.38, relief: 0 },
  bluesky: { label: 'Bluesky', tilt: 0.12, spin: 'sway', yaw: 0.25, relief: 0.6 },
};

/** Shapes offered by the hero picker. Add an id here (and a builder below) to offer a new one. */
export const HERO_CHOICES: ShapeId[] = ['donut', 'code'];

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

/** A thick bar from (x0, y0) to (x1, y1), extruded in depth: the strokes of the `</>` logo. */
const stroke = (x0: number, y0: number, x1: number, y1: number, w: number, d: number) => {
  const len = Math.hypot(x1 - x0, y1 - y0) + w; // overshoot by half a width at each end so joints close
  const g = new THREE.BoxGeometry(len, w, d);
  g.rotateZ(Math.atan2(y1 - y0, x1 - x0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return g;
};

/** A flat outline extruded, plus its mirror image: symmetric logos and garments are drawn as their right half. */
const mirrored = (half: THREE.Shape, depth: number, bevel = 0.04) => {
  const right = slab(half, depth, bevel);
  const left = right.clone();
  left.scale(-1, 1, 1);
  return [right, left];
};

const cylinder = (r: number, h: number, x: number, y: number, z: number) => {
  const g = new THREE.CylinderGeometry(r, r, h, 28);
  g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return g;
};

const BUILDERS: Record<ShapeId, () => THREE.BufferGeometry> = {
  donut: () => new THREE.TorusGeometry(1, 0.46, 48, 120),

  // the developers' logo: </>, two chevrons and a slash
  code: () => {
    const w = 0.3;
    const d = 0.5;
    return merge([
      stroke(-1.75, 0, -0.95, 0.8, w, d),
      stroke(-1.75, 0, -0.95, -0.8, w, d),
      stroke(0.95, 0.8, 1.75, 0, w, d),
      stroke(0.95, -0.8, 1.75, 0, w, d),
      stroke(-0.38, -1.15, 0.38, 1.15, w, d),
    ]);
  },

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

  // Legacy: a T-shirt on a hanger
  garment: () => {
    // one outline (not two mirrored halves) so no seam shows down the middle
    const side: [number, number][] = [[0.42, 1.18], [1.0, 1.02], [1.72, 0.38], [1.3, -0.04], [0.98, 0.26], [1.0, -1.5]];
    const shirt = new THREE.Shape();
    shirt.moveTo(-0.42, 1.18);
    shirt.quadraticCurveTo(-0.3, 0.88, 0, 0.86);
    shirt.quadraticCurveTo(0.3, 0.88, 0.42, 1.18);
    side.slice(1).forEach(([x, y]) => shirt.lineTo(x, y));
    [...side].reverse().slice(0, -1).forEach(([x, y]) => shirt.lineTo(-x, y));
    shirt.closePath();
    const collar = new THREE.TorusGeometry(0.43, 0.05, 8, 40, Math.PI);
    collar.rotateZ(Math.PI);
    collar.scale(1, 0.75, 1);
    collar.translate(0, 1.19, 0.3);
    const hook = tube([[0, 1.05, 0.12], [0, 1.45, 0.12], [0.08, 1.66, 0.12], [0.24, 1.62, 0.12], [0.26, 1.48, 0.12]], 0.045);
    const pocket = slab(roundedRect(0.42, 0.42, 0.04), 0.06, 0.01);
    pocket.translate(-0.5, 0.25, 0.27);
    return merge([slab(shirt, 0.26, 0.04), collar, hook, pocket]);
  },

  // GP Explorer: a Formula 1 car, nose to the left
  f1: () => {
    const parts: THREE.BufferGeometry[] = [
      box(2.4, 0.3, 0.5, -0.1, 0.05, 0), // monocoque
      box(2.9, 0.05, 1.25, 0.2, -0.17, 0), // floor
      box(1.3, 0.3, 0.42, 0.55, 0.02, 0.45), // sidepods
      box(1.3, 0.3, 0.42, 0.55, 0.02, -0.45),
      box(1.15, 0.32, 0.36, 0.95, 0.28, 0), // engine cover
      box(0.9, 0.42, 0.04, 1.15, 0.5, 0), // fin
      box(0.32, 0.05, 2.1, -2.2, -0.17, 0), // front wing
      box(0.42, 0.22, 0.04, -2.2, -0.08, 1.05),
      box(0.42, 0.22, 0.04, -2.2, -0.08, -1.05),
      box(0.36, 0.06, 1.35, 2.05, 0.66, 0), // rear wing
      box(0.5, 0.55, 0.04, 2.05, 0.45, 0.68),
      box(0.5, 0.55, 0.04, 2.05, 0.45, -0.68),
      box(0.08, 0.45, 0.06, 1.9, 0.38, 0),
      cylinder(0.4, 0.34, -1.35, 0.06, 0.88), // wheels
      cylinder(0.4, 0.34, -1.35, 0.06, -0.88),
      cylinder(0.47, 0.44, 1.35, 0.13, 0.9),
      cylinder(0.47, 0.44, 1.35, 0.13, -0.9),
    ];
    const nose = new THREE.CylinderGeometry(0.07, 0.2, 1.1, 14);
    nose.rotateZ(Math.PI / 2);
    nose.translate(-1.75, -0.02, 0);
    const helmet = new THREE.SphereGeometry(0.17, 20, 14);
    helmet.translate(-0.2, 0.33, 0);
    const halo = new THREE.TorusGeometry(0.28, 0.035, 8, 28, Math.PI);
    halo.rotateX(Math.PI / 2);
    halo.rotateZ(Math.PI / 2);
    halo.translate(-0.2, 0.47, 0);
    return merge([...parts, nose, helmet, halo]);
  },

  // Bluesky Bot: the butterfly, drawn as its right half
  bluesky: () => {
    const half = new THREE.Shape();
    half.moveTo(0, 0.05);
    half.bezierCurveTo(0.35, 0.55, 0.95, 1.25, 1.45, 1.32);
    half.bezierCurveTo(1.82, 1.37, 1.86, 1.0, 1.76, 0.55);
    half.bezierCurveTo(1.66, 0.15, 1.32, -0.06, 0.96, -0.08);
    half.bezierCurveTo(1.46, -0.22, 1.42, -0.96, 0.92, -1.12);
    half.bezierCurveTo(0.5, -1.24, 0.18, -0.72, 0, -0.36);
    half.closePath();
    return merge(mirrored(half, 0.32, 0.05));
  },

  // veille: a satellite dish picking up signals
  dish: () => {
    // the bowl is built around +Y (a paraboloid y = r² / 4f), then aimed up and towards the viewer
    const R = 1.25;
    const f = 0.95;
    const profile = Array.from({ length: 24 }, (_, i) => {
      const r = 0.001 + (R * i) / 23;
      return new THREE.Vector2(r, (r * r) / (4 * f));
    });
    const bowl = new THREE.LatheGeometry(profile, 72);
    const lip = (R * R) / (4 * f);
    const rim = new THREE.TorusGeometry(R, 0.05, 10, 72);
    rim.rotateX(Math.PI / 2);
    rim.translate(0, lip, 0);
    const hub = new THREE.CylinderGeometry(0.16, 0.2, 0.16, 24);
    hub.translate(0, 0.05, 0);
    const horn = new THREE.CylinderGeometry(0.1, 0.18, 0.3, 20);
    horn.translate(0, f, 0);
    const struts = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) =>
      tube([[Math.cos(a) * R * 0.92, lip * 0.85, Math.sin(a) * R * 0.92], [0, f + 0.1, 0]], 0.045),
    );
    // signal waves beyond the feed: three arcs that open towards the sky
    const waves = [0.32, 0.56, 0.8].map((r) => {
      const arc = new THREE.TorusGeometry(r, 0.05, 8, 32, Math.PI * 0.55);
      arc.rotateZ(Math.PI / 2 - Math.PI * 0.275);
      arc.translate(0, f + 0.12, 0);
      return arc;
    });
    const dish = merge([bowl, rim, hub, horn, ...struts, ...waves]);
    dish.rotateX(0.9);
    dish.rotateZ(-0.7);
    dish.translate(-0.1, 0.35, -0.1);
    const pole = new THREE.CylinderGeometry(0.09, 0.11, 1.55, 20);
    pole.translate(0, -0.55, -0.15);
    const joint = new THREE.SphereGeometry(0.17, 20, 14);
    joint.translate(0, 0.22, -0.15);
    const foot = new THREE.CylinderGeometry(0.6, 0.68, 0.14, 40);
    foot.translate(0, -1.33, -0.15);
    return merge([dish, pole, joint, foot]);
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

export function getShape(id: ShapeId, n: number): Cloud {
  const key = `${id}:${n}`;
  let c = cache.get(key);
  if (!c) {
    c = sampleGeometry(id, BUILDERS[id](), n);
    cache.set(key, c);
  }
  return c;
}
