import * as THREE from 'three';

/** Character ramp, from faint to dense. No space: a lit point always draws something. */
export const RAMP = '.,:;-=+*#%@';

/** One row of glyphs drawn in the mono font; each tile has the aspect of a character cell (0.6). */
export function buildAtlas(font: string): THREE.Texture {
  const gw = 48;
  const gh = 80;
  const c = document.createElement('canvas');
  c.width = gw * RAMP.length;
  c.height = gh;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `500 ${Math.round(gh * 0.78)}px ${font}`;
  [...RAMP].forEach((ch, i) => g.fillText(ch, i * gw + gw / 2, gh * 0.54));
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/*
 * Every particle is a point sprite the size of one character cell, snapped to the character grid after projection.
 * Pass 1 writes the depth of each full cell, pass 2 draws glyphs with depth <= that value: only the nearest particle of
 * each cell survives, which is exactly a z-buffered ASCII render, with particles that can still fly between shapes.
 */
const VERTEX = /* glsl */ `
  uniform mat3 uRot;
  uniform float uScale, uMix, uBurst, uTime, uDpr, uDepthBias, uRelief, uEdgeA, uEdgeB;
  uniform vec2 uRes, uCell, uOffset;
  uniform vec4 uEdge; // the strip along the screen's edge, in canvas px (y up): x0, x1, y0, y1
  uniform vec3 uLight;
  attribute vec3 aPosA, aNorA, aPosB, aNorB;
  attribute float aWildA, aWildB;
  attribute vec4 aRand;
  attribute float aIdx;
  varying float vGlyph, vBright;

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    float delay = aRand.x * 0.25 + aIdx * 0.2;
    float e = clamp((uMix - delay) / 0.55, 0.0, 1.0);
    e = e * e * (3.0 - 2.0 * e);
    float fly = sin(e * 3.14159265);
    vec3 dir = normalize(aRand.yzw * 2.0 - 1.0 + vec3(0.001));
    // A or B may be "the edge": a strip along the screen's side, in screen space. The particle then blends its
    // projected position on the other shape with its place in the strip (w = how much of it is in the strip).
    float w = clamp(uEdgeA * (1.0 - e) + uEdgeB * e, 0.0, 1.0);
    vec3 pa = uEdgeA > 0.5 ? aPosB : aPosA, pb = uEdgeB > 0.5 ? aPosA : aPosB;
    vec3 na = uEdgeA > 0.5 ? aNorB : aNorA, nb = uEdgeB > 0.5 ? aNorA : aNorB;
    vec3 p = mix(pa, pb, e) + dir * fly * uBurst * (0.18 + aRand.y * 0.42);
    vec3 n = normalize(mix(na, nb, e) + vec3(0.0001));

    float zl = p.z; // local depth: embossed details (logo letters, envelope flap…) read brighter, whatever the rotation
    p = uRot * p * uScale;
    n = normalize(uRot * n);

    vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vec2 ndc = clip.xy / clip.w;
    vec2 px = (ndc * 0.5 + 0.5) * uRes;
    px += uOffset; // where the object sits on the canvas (in px from the centre)
    vec2 strip = vec2(mix(uEdge.x, uEdge.y, aRand.w), mix(uEdge.z, uEdge.w, fract(aRand.y + aIdx * 7.31)));
    px = mix(px, strip, w);
    px = (floor(px / uCell) + 0.5) * uCell;
    ndc = px / uRes * 2.0 - 1.0;
    gl_Position = vec4(ndc * clip.w, clip.z + uDepthBias * clip.w, clip.w);
    gl_PointSize = uCell.y * uDpr;

    float lit = max(dot(n, uLight), 0.0);
    float spec = pow(max(dot(reflect(-uLight, n), vec3(0.0, 0.0, 1.0)), 0.0), 14.0);
    float b = clamp(0.06 + 0.58 * lit + 0.35 * spec + zl * uRelief, 0.0, 1.0);
    float g = floor(b * ${RAMP.length - 1}.0 + 0.5);
    // a snapshot taken mid-morph keeps its particles in flight (flickering glyphs) until they land
    float wild = max(fly * uBurst, mix(uEdgeA > 0.5 ? aWildB : aWildA, uEdgeB > 0.5 ? aWildA : aWildB, e));
    if (wild > 0.18) g = floor(hash(aRand.z * 91.7 + floor(uTime * 14.0)) * ${RAMP.length}.0);
    // in the strip, glyphs flicker slowly, dimmer than the object
    if (w > 0.5) g = floor(hash(aRand.z * 53.1 + floor(uTime * (1.5 + aRand.x * 3.0))) * ${RAMP.length}.0);
    vGlyph = g;
    vBright = mix(mix(0.4 + 0.6 * b, 0.6, clamp(wild, 0.0, 1.0)), 0.35 + 0.35 * aRand.y, w);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uColor;
  uniform float uAspect, uOpacity, uDepthOnly, uInk;
  varying float vGlyph, vBright;

  void main() {
    vec2 pc = gl_PointCoord;
    float u = (pc.x - 0.5) / uAspect + 0.5;
    if (u < 0.0 || u > 1.0) discard;
    if (uDepthOnly > 0.5) { gl_FragColor = vec4(0.0); return; }
    float a = texture2D(uAtlas, vec2((vGlyph + u) / ${RAMP.length}.0, 1.0 - pc.y)).a;
    if (a < 0.03) discard;
    // dark theme: light on black, dim glyphs are darker. Light theme (uInk = 1): ink on paper, dim glyphs are more
    // transparent instead, so shadows fade toward the page rather than turning brown.
    gl_FragColor = vec4(uColor * mix(vBright, 1.0, uInk), a * uOpacity * mix(1.0, 0.3 + 0.7 * vBright, uInk));
  }
`;

export function makeMaterials(uniforms: Record<string, THREE.IUniform>) {
  const depth = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...uniforms, uDepthOnly: { value: 1 }, uDepthBias: { value: 0.0004 } },
    colorWrite: false,
    depthWrite: true,
  });
  const color = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...uniforms, uDepthOnly: { value: 0 }, uDepthBias: { value: 0 } },
    transparent: true,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
  });
  return { depth, color };
}
