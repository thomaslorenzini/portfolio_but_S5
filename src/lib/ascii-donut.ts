/**
 * A donut rendered in ASCII on the CPU, at build time. It is the hero's poster: visible before any JavaScript runs,
 * and the fallback when WebGL is unavailable. Characters are 0.6 as wide as they are tall, hence the x stretch.
 */
export function asciiDonut(cols = 64, rows = 40, A = 0.62, B = 0.5, ramp = '.,:;-=+*#%@'): string {
  const out = new Array<string>(cols * rows).fill(' ');
  const zb = new Float32Array(cols * rows);
  const [lx, ly, lz] = (() => {
    const v = [-0.45, 0.5, 1];
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  })();
  const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
  const R1 = 0.46, R2 = 1, ext = 1.46;
  const K2 = 7;
  const K1 = (rows * 0.43 * K2) / ext;
  const R = ramp.length - 1;
  for (let th = 0; th < Math.PI * 2; th += 0.05) {
    const ct = Math.cos(th), st = Math.sin(th);
    for (let ph = 0; ph < Math.PI * 2; ph += 0.015) {
      const cp = Math.cos(ph), sp = Math.sin(ph);
      // torus around the y axis, like THREE.TorusGeometry rotated to match the WebGL stage
      const cx = R2 + R1 * ct;
      let x = cx * cp, y = cx * sp, z = R1 * st;
      let nx = ct * cp, ny = ct * sp, nz = st;
      // yaw (around y) then tilt (around x)
      const x1 = x * cB + z * sB, z1 = -x * sB + z * cB;
      const nx1 = nx * cB + nz * sB, nz1 = -nx * sB + nz * cB;
      const y2 = y * cA - z1 * sA, z2 = y * sA + z1 * cA;
      const ny2 = ny * cA - nz1 * sA, nz2 = ny * sA + nz1 * cA;
      x = x1; y = y2; z = z2; nx = nx1; ny = ny2; nz = nz2;
      const ooz = 1 / (K2 - z);
      const xp = Math.floor(cols / 2 + (K1 * ooz * x) / 0.6);
      const yp = Math.floor(rows / 2 - K1 * ooz * y);
      if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;
      const i = yp * cols + xp;
      if (ooz > zb[i]) {
        zb[i] = ooz;
        const L = nx * lx + ny * ly + nz * lz;
        out[i] = ramp[L > 0 ? Math.min(R, 1 + Math.floor(L * R)) : 0];
      }
    }
  }
  const lines: string[] = [];
  for (let r = 0; r < rows; r++) lines.push(out.slice(r * cols, (r + 1) * cols).join('').replace(/\s+$/, ''));
  return lines.join('\n');
}
