// Extract a single continuous surface per bank from tapered sweep distances.
// Segment bins keep the distance evaluation local. Weld coordinates ride along the sweeps.
import * as T from "three";
import {
  edgeTable,
  triTable,
} from "three/examples/jsm/objects/MarchingCubes.js";
export function manifold(paths, side) {
  const H = 0.017,
    X = 1.12,
    Y = -0.58,
    Z = -2.91,
    nx = 112,
    ny = 144,
    nz = 342,
    xy = nx * ny,
    size = xy * nz;
  const dist = new Float32Array(size).fill(0.9),
    weld = new Float32Array(size),
    sweep = new Float32Array(size),
    d = new Float32Array(size).fill(0.9),
    u = new Float32Array(size);
  const touched = new Int32Array(size);
  for (const [curve, R, seams, ix] of paths) {
    const length = curve.getLength(),
      n = Math.ceil(length / 0.033);
    let A = curve.getPointAt(0),
      count = 0;
    for (let j = 1; j <= n; j++) {
      const B = curve.getPointAt(j / n),
        x = side * A.x,
        y = A.y,
        z = A.z,
        dx = B.x * side - x,
        dy = B.y - y,
        dz = B.z - z;
      const den = 1 / (dx * dx + dy * dy + dz * dz),
        b = R + 0.1;
      const x0 = Math.max(0, Math.floor((x - b - X) / H)),
        x1 = Math.min(nx - 1, Math.ceil((x + b - X) / H));
      const y0 = Math.max(0, Math.floor((y - b - Y) / H)),
        y1 = Math.min(ny - 1, Math.ceil((y + b - Y) / H));
      const z0 = Math.max(0, Math.floor((z - b - Z) / H)),
        z1 = Math.min(nz - 1, Math.ceil((z + b - Z) / H));
      for (let l = z0; l <= z1; l++)
        for (let m = y0; m <= y1; m++) {
          const v = Y + m * H - y,
            w = Z + l * H - z,
            pre = v * dy + w * dz;
          for (let h = x0, i = l * xy + m * nx + x0; h <= x1; h++, i++) {
            const f = X + h * H - x,
              r = Math.min(1, Math.max(0, (pre + f * dx) * den));
            const a = f - r * dx,
              c = v - r * dy,
              e = w - r * dz;
            const st = (j - 1 + r) / n;
            const sd = Math.sqrt(a * a + c * c + e * e) - R;
            if (sd < d[i] && sd < 0.098) {
              if (d[i] > 0.8) touched[count++] = i;
              d[i] = sd;
              u[i] = st;
            }
          }
        }
      A = B;
    }
    for (let j = 0; j < count; j++) {
      const i = touched[j],
        a = d[i],
        b = dist[i],
        r = 0.077;
      if (a < b) {
        let delta = 2;
        for (const seam of seams)
          if (Math.abs(seam - u[i]) < Math.abs(delta)) delta = u[i] - seam;
        weld[i] = Math.min(0.22, Math.abs(delta) * length);
        sweep[i] = ix + u[i] * 0.94;
      }
      const h = Math.max(0, r - Math.abs(a - b));
      dist[i] = Math.min(a, b) - (0.25 * h * h) / r;
      d[i] = 0.9;
    }
  }
  const ids = new Int32Array(3 * size);
  const order = [0, 1, nx + 1, nx, xy, xy + 1, xy + nx + 1, xy + nx];
  const start = [0, 1, 3, 0, 4, 5, 7, 4, 0, 1, 2, 3],
    axis = [0, 1, 0, 1, 0, 1, 0, 1, 2, 2, 2, 2],
    stride = [1, nx, xy];
  const V = [],
    N = [],
    uv = [],
    faces = [],
    cache = new Int32Array(12);
  function gradient(i, dir) {
    return dist[i + dir] - dist[i - dir];
  }
  for (let z = 1; z < nz - 2; z++)
    for (let y = 1; y < ny - 2; y++)
      for (let x = 1, i = z * xy + y * nx + 1; x < nx - 2; x++, i++) {
        if (Math.abs(dist[i]) > H * 1.85) continue;
        let flag = 0;
        for (let j = 0; j < 8; j++) if (dist[i + order[j]] < 0) flag |= 1 << j;
        const mask = edgeTable[flag];
        if (!mask) continue;
        for (let e = 0; e < 12; e++)
          if (mask & (1 << e)) {
            const off = order[start[e]],
              ax = axis[e],
              j = i + off,
              key = 3 * j + ax;
            if (!ids[key]) {
              const k = j + stride[ax],
                s = dist[j] / (dist[j] - dist[k]),
                q = 1 - s;
              V.push(
                side * (X + (x + (off % nx) + (ax === 0 ? s : 0)) * H),
                Y + (y + (off % xy >= nx ? 1 : 0) + (ax === 1 ? s : 0)) * H,
                Z + (z + (off >= xy ? 1 : 0) + (ax === 2 ? s : 0)) * H,
              );
              const g = (a) => gradient(j, a) * q + gradient(k, a) * s;
              const a = g(1),
                b = g(nx),
                c = g(xy),
                length = Math.sqrt(a * a + b * b + c * c) || 1;
              N.push((a * side) / length, b / length, c / length);
              uv.push(q * weld[j] + s * weld[k], sweep[j] * q + sweep[k] * s);
              ids[key] = V.length / 3;
            }
            cache[e] = ids[key] - 1;
          }
        for (let j = flag * 16; triTable[j] !== -1; j += 3)
          faces.push(
            cache[triTable[j]],
            cache[triTable[j + 1]],
            cache[triTable[j + 2]],
          );
      }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(V, 3));
  geom.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(faces);
  return geom;
}
