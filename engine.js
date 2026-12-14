import { manifold } from "./manifold.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { order, motor, locks, clip, s, smooth, TAU } from "./time.cjs";
const pi = Math.PI,
  V = (...a) => new T.Vector3(...a),
  rotX = pi / 2;
export function engine(scene, mat, wire) {
  const flow = [],
    bolts = [],
    cams = [],
    bursts = [],
    root = new T.Group(),
    batches = new Map(),
    cache = new Map(),
    flying = [],
    gears = [],
    throws = [],
    units = [],
    fans = [],
    sparks = [];
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Object3D();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function fly(g, t, x, y, z, r = 0, span = 1.44) {
    flying.push([
      g,
      t,
      V(x, y, z),
      r,
      span,
      g.position.clone(),
      g.quaternion.clone(),
    ]);
    return g;
  }
  function geo(key, fn) {
    if (!cache.has(key)) cache.set(key, fn());
    return cache.get(key);
  }
  function part(
    g,
    geometry,
    m,
    x = 0,
    y = 0,
    z = 0,
    a = 0,
    b = 0,
    c = 0,
    w = 1,
    h = 1,
    d = 1,
  ) {
    const o = group(g, x, y, z);
    o.rotation.set(a, b, c);
    o.scale.set(w, h, d);
    o.m = m;
    if (!batches.has(geometry)) batches.set(geometry, []);
    batches.get(geometry).push(o);
    return o;
  }
  const steel = 0,
    al = 1,
    oil = 2,
    ruby = 3,
    bronze = 4,
    hot = 5,
    belt = 6,
    polish = 7,
    ceramic = 8,
    ember = 9,
    silver = 10,
    blue = 11;
  function box(g, m, x, y, z, w, h, d, r = 0.02) {
    return part(
      g,
      geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r)),
      m,
      x,
      y,
      z,
    );
  }
  function cyl(g, m, x, y, z, r, h, a = 0, n = 32, r2 = 1) {
    return part(
      g,
      geo("c" + n + "," + r2, () => new T.CylinderGeometry(1, r2, 1, n)),
      m,
      x,
      y,
      z,
      a,
      0,
      0,
      r,
      h,
      r,
    );
  }
  function disk(g, m, x, y, z, r, h, n = 64) {
    return cyl(g, m, x, y, z, r, h, rotX, n);
  }
  function ring(g, m, x, y, z, r, t, a = 0, n = 64) {
    return part(
      g,
      geo("t" + [t / r, n], () => new T.TorusGeometry(1, t / r, 10, n)),
      m,
      x,
      y,
      z,
      a,
      0,
      0,
      r,
      r,
      r,
    );
  }
  function pipe(g, m, pts, r, n = 28) {
    return part(
      g,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => V(...p))),
        n,
        r,
        r > 0.1 ? 32 : 12,
        false,
      ),
      m,
    );
  }
  function screw(g, x, y, z, r = 0.045, a = 0, m = al) {
    let q = group(g, x, y, z);
    q.rotation.x = a;
    cyl(q, steel, 0, 0, 0, r * 1.28, r * 0.27, 0, 16);
    cyl(q, m, 0, r * 0.49, 0, r, r * 0.8, 0, 6);
    cyl(q, oil, 0, r * 0.9, 0, r * 0.46, r * 0.03, 0, 6);
    return q;
  }
  function wind(q, at, reach = 1) {
    bolts.push([
      q,
      at,
      reach,
      q.position.clone(),
      q.quaternion.clone(),
      V(0, 1, 0).applyQuaternion(q.quaternion),
    ]);
    return q;
  }
  function linebolts(g, n, z, r, size, mat = al) {
    for (let j = 0; j < n; j++) {
      let a = (j * TAU) / n;
      screw(g, Math.sin(a) * r, Math.cos(a) * r, z, size, rotX, mat);
    }
  }
  function pulley(g, x, y, z, r, m) {
    const q = group(g, x, y, z);
    gears.push([q, 1 / r]);
    disk(q, oil, 0, 0, 0, r, 0.19);
    disk(q, m, 0, 0, 0.1, r * 0.96, 0.055);
    disk(q, oil, 0, 0, 0.132, r * 0.8, 0.022);
    ring(q, bronze, 0, 0, 0.138, r * 0.786, 0.004);
    ring(q, polish, 0, 0, 0.126, r * 0.94, 0.012);
    disk(q, m, 0, 0, 0.16, r * 0.34, 0.08);
    for (let i = 0; i < 6; i++) {
      let a = group(q);
      a.rotation.z = (i * pi) / 3;
      box(
        a,
        m,
        0,
        r * 0.55,
        0.149,
        r * 0.154,
        r * 0.56,
        0.045,
        0.014,
      ).rotation.z = -0.15;
    }
    linebolts(q, 6, 0.164, r * 0.61, 0.026, bronze);
    for (let j = -2; j <= 2; j++) ring(q, steel, 0, 0, 0.035 * j, r, 0.009);
    screw(q, 0, 0, 0.204, r * 0.18, rotX, polish);
    box(q, ruby, 0, r * 0.904, 0.14, r * 0.09, 0.057, 0.013, 0.006);
    return q;
  }
  // A single crank with six shared throws. Positive phase moves from the left bank to the right.
  const drive = fly(group(root), 1.5, 0, 1.7, 0, 0, 0.942),
    shaft = group(drive);
  for (let n = 0; n < 7; n++) {
    let z = (n - 3) * 0.92;
    disk(shaft, steel, 0, 0, z, 0.164, 0.239);
    ring(shaft, bronze, 0, 0, z, 0.17, 0.011);
  }
  for (let i = 0; i < 6; i++) {
    const z = (2.5 - i) * 0.92,
      q = group(shaft, 0, 0, z),
      ph = -pi / 6 - (order.indexOf(i + 1) * pi) / 3;
    q.rotation.z = -ph;
    throws.push(ph);
    disk(q, polish, 0, 0.335, 0, 0.131, 0.54);
    for (let k of [-1, 1]) {
      box(q, steel, 0, 0.02, k * 0.3, 0.34, 0.97, 0.163, 0.079);
      disk(q, al, 0, -0.297, k * 0.3, 0.261, 0.172, 36);
      disk(q, oil, 0, -0.295, k * 0.3 + 0.088, 0.084, 0.009, 16);
      disk(q, polish, 0, 0, k * 0.408, 0.199, 0.115);
    }
  }
  disk(shaft, steel, 0, 0, -2.923, 0.155, 0.244);
  disk(shaft, steel, 0, 0, 2.987, 0.155, 0.444);
  const wheel = fly(group(drive, 0, 0, -2.984), 2, 0, 0, -2.91, 0, 1.356);
  disk(wheel, steel, 0, 0, 0, 0.864, 0.17);
  disk(wheel, oil, 0, 0, 0.11, 0.71, 0.05);
  linebolts(wheel, 12, 0.145, 0.54, 0.05);
  ring(wheel, polish, 0, 0, 0.107, 0.818, 0.014);
  ring(wheel, bronze, 0, 0, 0.125, 0.703, 0.009);
  disk(wheel, al, 0, 0, 0.142, 0.412, 0.036);
  disk(wheel, steel, 0, 0, 0.169, 0.341, 0.026);
  disk(wheel, oil, 0, 0, 0.184, 0.177, 0.023);
  ring(wheel, bronze, 0, 0, 0.19, 0.183, 0.008);
  ring(wheel, polish, 0, 0, 0.164, 0.398, 0.011);
  linebolts(wheel, 8, 0.186, 0.273, 0.04, bronze);
  for (let j = 0; j < 6; j++) {
    let a = group(wheel);
    a.rotation.z = ((j + 0.5) * pi) / 3;
    box(a, steel, 0, 0.544, 0.146, 0.091, 0.321, 0.046, 0.019);
  }
  for (let j = 0; j < 78; j++) {
    let a = group(wheel);
    a.rotation.z = (j * TAU) / 78;
    box(a, al, 0, 0.864, 0, 0.049, 0.069, 0.14, 0.007);
  }
  gears.push([wheel, 1 / 0.522]);
  const frame = fly(group(root), 0.5, 0, -3.2, 0.1, 0.12, 2.8);
  box(frame, oil, 0, -0.69, 0, 1.47, 0.4, 5.68, 0.11);
  box(frame, steel, 0, -0.454, 0, 1.64, 0.099, 5.8);
  for (let i = -8; i <= 8; i++)
    box(frame, steel, 0, -0.789, i * 0.3, 1.56, 0.259, 0.076);
  for (let k of [-1, 1]) {
    box(frame, oil, k * 0.85, -0.336, 0, 0.17, 0.21, 5.9);
    for (let j = -8; j <= 8; j++)
      screw(frame, k * 0.85, -0.222, j * 0.34, 0.044);
  }
  for (let k of [-1, 1]) {
    const tilt = (-k * pi) / 6;
    function bank(y = 0) {
      let q = group(root, k * y * 0.5, y * 0.8660254, 0);
      q.rotation.z = tilt;
      return q;
    }
    for (let i = 0; i < 6; i++) {
      const z = (2.5 - i) * 0.92 - k * 0.112,
        idx = order.indexOf(i + 1 + (k > 0 ? 6 : 0));
      const mount = bank(),
        unit = fly(
          group(mount, 0, 0, z),
          2.25 + (i * 2 + (k > 0 ? 1 : 0)) * 0.125,
          k * 0.31,
          4.21 + i * 0.082,
          0.11 * Math.sin(i * 2),
          k * 0.116,
          0.94,
        );
      const crown = group(unit),
        rod = group(unit);
      units.push({ rod, crown, k, i, idx });
      cyl(crown, al, 0, 0.071, 0, 0.375, 0.47, 0, 64);
      cyl(crown, steel, 0, -0.163, 0, 0.36, 0.026, 0, 48);
      for (let j = 0; j < 3; j++) {
        cyl(crown, oil, 0, 0.117 + 0.062 * j, 0, 0.378, 0.034, 0, 56);
        ring(crown, polish, 0, 0.123 + 0.062 * j, 0, 0.377, 0.007, rotX);
      }
      cyl(crown, steel, 0, 0.312, 0, 0.288, 0.016, 0, 56);
      cyl(crown, 15, 0, 0.323, 0, 0.23, 0.013, 0, 72);
      for (let j of [-1, 1])
        for (let b of [-1, 1]) {
          cyl(crown, steel, 0.125 * b, 0.329, 0.161 * j, 0.076, 0.006, 0, 24);
          ring(
            crown,
            polish,
            0.125 * b,
            0.333,
            0.161 * j,
            0.076,
            0.003,
            rotX,
            24,
          );
        }
      ring(crown, polish, 0, 0.303, 0, 0.367, 0.009, rotX);
      disk(crown, oil, 0, 0, 0, 0.101, 0.758, 24);
      disk(crown, bronze, 0, 0, 0, 0.077, 0.762, 24);
      disk(crown, steel, 0, 0, 0, 0.057, 0.766, 24);
      box(rod, al, 0, 0.604, 0, 0.185, 1.21, 0.103, 0.026);
      for (let si of [-1, 1])
        ring(rod, bronze, 0, 0, 0.103 * si, 0.133, 0.009, 0, 40);
      for (let h of [-1, 1]) {
        box(rod, steel, 0, 0.607, h * 0.049, 0.096, 0.78, 0.018, 0.009);
        box(rod, polish, h * 0.092, 0.6, 0, 0.041, 0.944, 0.151, 0.018);
        box(rod, steel, h * 0.178, -0.01, 0, 0.072, 0.17, 0.168);
        cyl(rod, bronze, h * 0.18, 0.09, 0, 0.043, 0.046, 0, 6);
      }
      disk(rod, al, 0, 0, 0, 0.204, 0.195, 36);
      disk(rod, oil, 0, 0, 0, 0.145, 0.2, 32);
      ring(rod, polish, 0, 0, 0.101, 0.154, 0.013, 0, 32);
      let spark = group(mount, 0, 1.992, z);
      sparks.push([spark, idx]);
      let halo = group(mount, 0, 1.992, z);
      bursts.push([halo, idx]);
      part(
        halo,
        geo("flame front", () => new T.SphereGeometry(1, 42, 16)),
        12,
      );
      part(
        spark,
        geo("flame", () => new T.SphereGeometry(1, 28, 16)),
        ember,
      );
    }
    function shell(o) {
      o.shell = true;
      return o;
    }
    const close = 4.5;
    // Cluster the sleeves around the end throws. At the downbeat the six pairs seat.
    const cue = 4.006;
    // Honed liners and one continuous, pierced head gasket per bank.
    function deck(h, sx, sz, rad, m, y, delay) {
      const q = group(bank(y));
      const shape = new T.Shape(),
        r = 0.102,
        w = sx / 2,
        d = sz / 2;
      shape.moveTo(-w + r, -d);
      shape.lineTo(w - r, -d);
      shape.quadraticCurveTo(w, -d, w, -d + r);
      shape.lineTo(w, d - r);
      shape.quadraticCurveTo(w, d, w - r, d);
      shape.lineTo(-w + r, d);
      shape.quadraticCurveTo(-w, d, -w, d - r);
      shape.lineTo(-w, -d + r);
      shape.quadraticCurveTo(-w, -d, -w + r, -d);
      const holes = [];
      for (let j = 0; j < 6; j++)
        holes.push([0, -((2.5 - j) * 0.92 - k * 0.112), rad]);
      for (let j = 0; j < 7; j++)
        for (let side of [-1, 1])
          holes.push([side * 0.498, (j - 3) * 0.89, 0.05]);
      for (let [x, z, r] of holes) {
        const p = new T.Path();
        p.absarc(x, z, r, 0, TAU, false);
        shape.holes.push(p);
      }
      const g = new T.ExtrudeGeometry(shape, {
        depth: h,
        bevelEnabled: true,
        bevelSize: 0.005,
        bevelThickness: 0.005,
        bevelSegments: 2,
        curveSegments: 24,
      });
      part(q, g, m, 0, 0, 0, -rotX);
      shell(q);
      fly(q, close + delay, 0, 5.6, 0, 0, 0.51);
      return q;
    }
    const block = deck(0.113, 1.246, 5.917, 0.401, 1, 1.79, 0);
    const seal = deck(0.018, 1.277, 5.96, 0.414, 2, 1.917, 0.202);
    for (let j = 0; j < 6; j++) {
      const z = (2.5 - j) * 0.92 - k * 0.112;
      ring(seal, bronze, 0, 0.019, z, 0.422, 0.009, rotX, 96);
      ring(seal, steel, 0, 0.021, z, 0.44, 0.005, rotX, 96);
      for (let side of [-1, 1]) {
        for (let dz of [-0.308, 0.308]) {
          cyl(seal, oil, side * 0.461, 0.021, z + dz, 0.047, 0.011, 0, 24);
          ring(seal, al, side * 0.461, 0.024, z + dz, 0.047, 0.004, rotX, 24);
        }
        box(seal, steel, side * 0.573, 0.021, z, 0.01, 0.009, 0.851, 0.004);
      }
    }
    for (let j = 0; j < 6; j++) {
      const z = (2.5 - j) * 0.92 - k * 0.112;
      const seat = group(bank(1.307), 0, 0, z);
      const tube = shell(fly(seat, cue + j * 0.022, 0, 4.22, 0, 0, 0.493));
      part(
        tube,
        geo(
          "liner",
          () =>
            new T.LatheGeometry(
              [
                [0.395, 0.595],
                [0.425, 0.595],
                [0.45, 0.56],
                [0.45, -0.51],
                [0.431, -0.557],
                [0.397, -0.557],
                [0.39, -0.52],
                [0.39, 0.573],
                [0.395, 0.595],
              ].map((p) => new T.Vector2(...p)),
              64,
            ),
        ),
        steel,
      );
      for (let y of [-0.49, -0.41, 0.221, 0.304, 0.39, 0.465])
        ring(tube, al, 0, y, 0, 0.451, 0.022, rotX, 48);
      ring(tube, polish, 0, 0.598, 0, 0.406, 0.009, rotX, 64);
      for (let side of [-1, 1]) {
        box(tube, steel, side * 0.453, -0.077, 0, 0.084, 1.094, 0.118, 0.027);
        cyl(tube, al, side * 0.453, -0.014, 0, 0.033, 1.06, 0, 12);
      }
    }
    for (let side of [-1, 1]) {
      const rail = group(bank(1.036), side * 0.486, 0, 0);
      shell(rail);
      fly(rail, close - 0.057, 0, 5.1, 0, 0, 0.51);
      box(rail, 2, 0, 0, 0, 0.092, 1.31, 5.846, 0.043);
      for (let j = 0; j < 6; j++) {
        const z = (2.5 - j) * 0.92 - k * 0.112;
        for (let a of [-1, 1])
          box(
            rail,
            0,
            side * 0.055,
            0.059,
            z,
            0.039,
            0.852,
            0.063,
            0.018,
          ).rotation.x = a * 0.64;
        screw(
          rail,
          side * 0.096,
          0.056,
          z,
          0.054,
          -side * rotX,
          4,
        ).rotation.set(0, 0, -side * rotX);
      }
    }
    for (let j = 0; j < 7; j++) {
      const b = group(bank(1.112), 0, 0, (j - 3) * 0.92 - k * 0.112);
      b.shell = true;
      fly(b, close - 0.108, 0, 5.1, 0, 0, 0.52);
      for (let side of [-1, 1]) {
        box(b, oil, side * 0.455, 0, 0, 0.251, 1.32, 0.125, 0.046);
        box(b, steel, side * 0.565, 0.05, 0, 0.079, 1.16, 0.102, 0.027);
        wind(
          screw(b, side * 0.506, 0.67, 0, 0.063, 0, bronze),
          close + 0.06,
          0.58,
        );
      }
    }
    const head = shell(fly(bank(2.03), k < 0 ? 5 : 5.5, 0, 5.6, 0, 0, 0.556));
    box(head, steel, 0, 0, 0, 1.292, 0.175, 5.976, 0.056);
    for (let v = 0; v < 3; v++)
      box(head, al, 0, 0.012 - v * 0.04, 0, 1.307, 0.019, 5.968, 0.009);
    for (let j of [-1, 1]) {
      const cam = group(head, j * 0.26, 0.201, 0);
      cams.push([cam, k, j]);
      disk(cam, polish, 0, 0, 0, 0.057, 5.906);
      for (let i = 0; i < 6; i++) {
        const z = (2.5 - i) * 0.92 - k * 0.112;
        for (let dz of [-0.121, 0.121]) {
          const lobe = group(cam, 0, 0, z + dz);
          lobe.rotation.z = throws[i] / 2 + j * 0.93;
          disk(lobe, al, 0, 0.029, 0, 0.082, 0.091, 36);
          ring(lobe, polish, 0, 0.029, 0.041, 0.08, 0.005, 0, 20);
        }
        cyl(head, bronze, 0, 0.099, z, 0.067, 0.089, 0, 6);
      }
      for (let i = -3; i <= 3; i++) {
        let z = 0.904 * i;
        box(head, al, j * 0.26, 0.154, z, 0.346, 0.16, 0.116, 0.035);
        disk(head, steel, j * 0.26, 0.201, z, 0.106, 0.127, 24);
        for (let side of [-1, 1])
          wind(
            screw(head, j * 0.26 + side * 0.122, 0.248, z, 0.033),
            (k < 0 ? 5 : 5.5) + 0.1 + (i + 3) * 0.034,
            0.84,
          );
      }
    }
    const lid = shell(
      fly(bank(2.488), k < 0 ? 6 : 6.5, k * 0.091, 4, 0.05, k * 0.011, 0.614),
    );
    box(lid, oil, 0, -0.176, 0, 1.35, 0.113, 6.046, 0.046);
    box(lid, ruby, 0, 0, 0, 1.226, 0.36, 5.975, 0.107);
    for (let h of [-1, 1]) {
      box(lid, ruby, h * 0.455, 0.113, 0, 0.343, 0.27, 5.937, 0.091);
      for (let j = 0; j < 3; j++)
        box(
          lid,
          al,
          h * (0.345 + j * 0.061),
          0.244,
          0,
          0.028,
          0.015,
          5.65,
          0.007,
        );
      for (let j = 0; j < 8; j++)
        wind(
          screw(lid, h * 0.583, 0.199, (j - 3.5) * 0.797, 0.043, 0, polish),
          (k < 0 ? 6 : 6.5) + 0.028 + 0.037 * j,
          1.24 + 0.08 * j,
        );
    }
    box(lid, oil, 0, 0.184, 0, 0.43, 0.055, 5.68, 0.023);
    for (let i = 0; i < 6; i++) {
      let z = (2.5 - i) * 0.92 - k * 0.112;
      cyl(lid, steel, 0, 0.206, z, 0.176, 0.074);
      cyl(lid, oil, 0, 0.264, z, 0.136, 0.059, 0, 12);
      cyl(lid, bronze, 0, 0.309, z, 0.074, 0.058, 0, 6);
      pipe(
        lid,
        oil,
        [
          [0, 0.335, z],
          [-k * 0.04, 0.413, z],
          [-k * 0.31, 0.39, z - 0.07],
          [-k * 0.58, 0.288, z - 0.115],
          [-k * 0.74, 0.137, z - 0.07],
        ],
        0.039,
        14,
      );
      box(lid, bronze, k * 0.629, 0.018, z, 0.045, 0.13, 0.216);
    }
    for (let j = 0; j < 7; j++) {
      let z = (j - 3) * 0.895;
      screw(head, k * 0.58, 0.098, z, 0.045);
    }
    const induction = shell(
      fly(group(root), 7, k * 0.84, 5, 0.76, -k * 0.07, 0.91),
    );
    box(induction, oil, k * 0.397, 2.724, 0, 0.683, 0.628, 5.884, 0.225);
    box(induction, steel, k * 0.398, 3.015, 0, 0.43, 0.062, 5.435, 0.031);
    for (let side of [-1, 1])
      box(
        induction,
        4,
        k * 0.398 + side * 0.213,
        3.018,
        0,
        0.01,
        0.01,
        5.31,
        0.005,
      );
    for (let j = -2; j <= 2; j++)
      box(
        induction,
        oil,
        k * 0.398 + j * 0.039,
        3.044,
        0,
        0.023,
        0.013,
        5.348,
        0.005,
      );
    for (let i = 0; i < 6; i++) {
      const z = (2.5 - i) * 0.92 - k * 0.112;
      pipe(
        induction,
        polish,
        [
          [k * 0.372, 2.685, z],
          [k * 0.36, 2.302, z],
          [k * 0.443, 2.107, z],
          [k * 0.73, 1.974, z],
        ],
        0.186,
        16,
      );
      ring(induction, bronze, k * 0.365, 2.372, z, 0.194, 0.021, rotX, 28);
      for (let b of [-1, 1])
        screw(induction, k * 0.39 + b * 0.133, 3.047, z, 0.029);
    }
    const turboZ = 2.54,
      tx = 2.31,
      ty = 0.701;
    const exhaust = shell(
      fly(
        group(root),
        k < 0 ? 7.25 : 7.5,
        k * 4.34,
        0.04,
        -0.32,
        k * 0.15,
        0.88,
      ),
    );
    const paths = [];
    function exhaustRun(pts, r, seams) {
      const path = new T.CatmullRomCurve3(
        pts.map(([x, y, z]) => V(k * x, y, z)),
      );
      flow.push({ curve: path, k, r });
      paths.push([path, r, seams, paths.length]);
      // A small geometric ripple catches a moving strip of light around the bead.
      for (let at of seams) {
        const p = path.getPointAt(at),
          joint = group(exhaust, p.x, p.y, p.z);
        joint.quaternion.setFromUnitVectors(V(0, 0, 1), path.getTangentAt(at));
        const bead = geo("bead" + r, () => {
          const g = new T.TorusGeometry(r - 0.002, 0.012, 12, 240);
          const v = g.attributes.position;
          for (let i = 0; i < v.count; i++) {
            let theta = Math.atan2(v.getY(i), v.getX(i)),
              z = v.getZ(i);
            let x = theta * (r > 0.16 ? 51 : 39) + Math.sin(theta * 5) * 0.31;
            let d =
              0.0025 * Math.cos(x + z * z * 24300 + z * 82) +
              0.0008 * Math.sin(13 * theta);
            v.setXYZ(
              i,
              v.getX(i) + d * Math.cos(theta),
              v.getY(i) + d * Math.sin(theta),
              z * 0.98 + 0.001 * Math.cos(theta * 7),
            );
          }
          g.computeVertexNormals();
          return g;
        });
        part(joint, bead, 13);
      }
      return path;
    }
    const centers = [1.005, -1.197];
    for (let i = 0; i < 6; i++) {
      const z = (2.5 - i) * 0.92 - k * 0.112,
        j = (i % 3) - 1,
        a = i < 3 ? 0 : 1;
      const zl = centers[a] - k * 0.09;
      let flange = group(exhaust, k * 1.608, 1.45, z);
      flange.rotation.z = (-k * 2 * pi) / 3;
      box(flange, steel, 0, 0, 0, 0.492, 0.121, 0.563, 0.082);
      ring(flange, 4, 0, 0.088, 0, 0.154, 0.019, rotX);
      ring(flange, 0, 0, 0.082, 0, 0.179, 0.012, rotX);
      for (let side of [-1, 1])
        screw(flange, side * 0.202, 0.071, 0, 0.041, 0, bronze);
      const points = [
        [1.594, 1.462, z],
        [1.872, 1.31, z],
      ];
      if (j < 0) {
        if (!a)
          points.splice(
            1,
            1,
            [1.74, 1.352, z - 0.041],
            [1.801, 1.254, z - 0.174],
            [1.88, 1.104, 1.779],
            [2.086, 0.918, zl + 0.421],
            [2.211, 0.632, zl + 0.182],
          );
        else
          points.push(
            [2.093, 1.172, z - 0.11],
            [2.201, 0.99, zl + 0.554],
            [2.221, 0.81, zl + 0.277],
            [2.201, 0.609, zl + 0.151],
          );
      }
      if (j === 0)
        points.push(
          [2.154, 1.169, z - 0.029],
          [2.422, 1.018, z * 0.34 + zl * 0.66],
          [2.503, 0.823, zl],
          [2.459, 0.601, zl],
        );
      if (j > 0)
        points.push(
          [2.079, 1.177, z + 0.084],
          [2.196, 1.007, z + 0.264],
          [2.211, 0.81, zl - 0.36],
          [2.209, 0.587, zl - 0.175],
        );
      points.push([2.285, 0.37, zl]);
      exhaustRun(points, 0.129, [
        0.19 + i * 0.002,
        0.513 + 0.023 * j,
        0.728 + 0.023 * a,
      ]);
    }
    for (let a of [1, 0]) {
      const zl = centers[a] - k * 0.09;
      const path = a
        ? [
            [2.285, 0.431, zl],
            [2.285, 0.244, zl + 0.008],
            [2.255, 0.006, zl + 0.115],
            [2.167, -0.117, zl + 0.431],
            [2.092, -0.118, 0.648],
            [2.041, -0.049, 1.235],
            [2.103, 0.125, 1.629],
            [2.195, 0.47, 1.953],
          ]
        : [
            [2.285, 0.431, zl],
            [2.309, 0.27, zl + 0.012],
            [2.494, 0.12, zl + 0.235],
            [2.641, 0.203, 1.651],
            [2.559, 0.469, 1.989],
          ];
      const curve = exhaustRun(
        path,
        0.182,
        a ? [0.171, 0.317, 0.716, 0.848] : [0.27, 0.634],
      );
      if (a) {
        const p = curve.getPointAt(0.49),
          band = group(exhaust, p.x, p.y, p.z);
        band.quaternion.setFromUnitVectors(
          V(0, 0, 1),
          curve.getTangentAt(0.49),
        );
        disk(band, steel, 0, 0, 0, 0.228, 0.093);
        for (let s of [-1, 1]) {
          ring(band, al, 0, 0, 0.049 * s, 0.223, 0.012);
          disk(band, 19, 0, 0, 0.082 * s, 0.202, 0.036);
          ring(band, steel, 0, 0, 0.104 * s, 0.199, 0.008);
          box(
            band,
            steel,
            0.211 * k,
            0.026,
            s * 0.025,
            0.079,
            0.112,
            0.054,
            0.012,
          );
        }
        cyl(band, polish, 0.238 * k, 0.032, 0, 0.023, 0.263, 0, 16);
        cyl(band, bronze, 0.238 * k, 0.127, 0, 0.043, 0.064, 0, 6);
        ring(band, al, 0.238 * k, 0.094, 0, 0.04, 0.006, rotX, 18);
      }
    }
    part(exhaust, manifold(paths, k), 17);
    const snail = shell(
      fly(
        group(root, tx * k, ty, turboZ),
        k < 0 ? 8 : 8.5,
        k * 3.086,
        0.274,
        3.895,
        -k * 1.02,
        1.35,
      ),
    );
    disk(snail, hot, 0, 0, -0.546, 0.497, 0.324);
    ring(snail, 19, 0, 0, -0.706, 0.478, 0.034);
    ring(snail, steel, 0, 0, -0.74, 0.455, 0.029);
    disk(snail, steel, 0, 0, -0.749, 0.342, 0.062);
    disk(snail, oil, 0, 0, -0.787, 0.283, 0.052);
    for (let l = 0; l < 9; l++) {
      const stud = group(snail);
      stud.rotation.z = (l * TAU) / 9;
      screw(stud, 0, 0.398, -0.714, 0.038, -rotX, bronze);
    }
    ring(snail, hot, 0, 0, -0.548, 0.389, 0.214);
    disk(snail, oil, 0, 0, -0.245, 0.325, 0.403);
    for (let j = 0; j < 3; j++)
      ring(snail, bronze, 0, 0, -0.334 + 0.089 * j, 0.332, 0.019);
    ring(snail, steel, 0, 0, -0.139, 0.649, 0.047);
    disk(snail, steel, 0, 0, -0.083, 0.7, 0.155);
    ring(snail, 18, 0, 0, 0.051, 0.494, 0.229, 0, 120);
    ring(snail, polish, 0, 0, 0.088, 0.719, 0.012);
    linebolts(snail, 10, 0.244, 0.627, 0.035);
    disk(snail, oil, 0, 0, 0.264, 0.411, 0.053);
    ring(snail, steel, 0, 0, 0.27, 0.431, 0.069);
    ring(snail, polish, 0, 0, 0.349, 0.43, 0.037);
    ring(snail, al, 0, 0, 0.374, 0.436, 0.014);
    ring(snail, oil, 0, 0, 0.349, 0.398, 0.013);
    ring(snail, bronze, 0, 0, 0.358, 0.468, 0.009);
    for (let j = 0; j < 12; j++) {
      let slot = group(snail);
      slot.rotation.z = (TAU * (j + 0.25)) / 12;
      box(slot, steel, 0, 0.485, 0.275, 0.019, 0.078, 0.015, 0.006);
    }
    const fan = group(snail);
    fans.push([fan, k]);
    disk(fan, steel, 0, 0, 0.318, 0.106, 0.134);
    ring(fan, polish, 0, 0, 0.381, 0.099, 0.006);
    disk(fan, oil, 0, 0, 0.385, 0.093, 0.012);
    disk(fan, al, 0, 0, 0.391, 0.083, 0.009);
    ring(fan, polish, 0, 0, 0.395, 0.079, 0.0021);
    disk(fan, steel, 0, 0, 0.404, 0.071, 0.03, 6);
    cyl(fan, al, 0, 0, 0.422, 0.061, 0.009, rotX, 6, 1.161);
    disk(fan, oil, 0, 0, 0.427, 0.042, 0.004, 48);
    ring(fan, polish, 0, 0, 0.43, 0.042, 0.0027);
    disk(fan, steel, 0, 0, 0.431, 0.034, 0.006, 48);
    disk(fan, oil, 0, 0, 0.435, 0.021, 0.003, 6);
    for (let ix = 0; ix < 3; ix++)
      ring(snail, steel, 0, 0, 0.387 + 0.001 * ix, 0.424 + ix * 0.009, 0.0018);
    for (let ix = 0; ix < 14; ix++) {
      const b = group(fan);
      b.rotation.z = (TAU * (ix + 0.48)) / 14;
      part(
        b,
        geo("splitter", () => {
          const g = new T.BufferGeometry(),
            v = [],
            idx = [];
          for (let s = 0; s <= 12; s++)
            for (let w = 0; w <= 3; w++) {
              const u = 0.47 + (0.53 * s) / 12,
                r = 0.09 + 0.302 * u,
                phi = 0.68 * u + (0.277 * w) / 3;
              v.push(
                r * Math.cos(phi),
                r * Math.sin(phi),
                0.299 + (w / 3) * (0.066 * (1 - u) + 0.024),
              );
              if (s * w) {
                let i = 4 * s + w;
                idx.push(i - 5, i - 1, i, i - 5, i, i - 4);
              }
            }
          g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
          g.setIndex(idx);
          g.computeVertexNormals();
          return g;
        }),
        steel,
      );
    }
    for (let j = 0; j < 14; j++) {
      let a = group(fan);
      a.rotation.z = (TAU * j) / 14;
      part(
        a,
        geo("blade", () => {
          let geo = new T.BufferGeometry(),
            v = [],
            idx = [];
          for (let l = 0; l <= 12; l++)
            for (let m = 0; m <= 4; m++) {
              let u = l / 12,
                w = m / 4,
                r = 0.09 + 0.304 * u,
                phi = 0.68 * u + 0.35 * w;
              v.push(
                r * Math.cos(phi),
                r * Math.sin(phi),
                0.299 + w * (0.066 * (1 - u) + 0.031),
              );
              if (l * m) {
                let f = l * 5 + m;
                idx.push(f - 6, f - 1, f, f - 6, f, f - 5);
              }
            }
          geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
          geo.setIndex(idx);
          geo.computeVertexNormals();
          return geo;
        }),
        polish,
      );
    }
    const duct = shell(
      fly(group(root), 9, k * 0.42, 4.66, 3.2, -k * 0.15, 1.05),
    );
    pipe(
      duct,
      al,
      [
        [k * 2.793, 0.794, 2.562],
        [k * 2.685, 1.465, 2.562],
        [k * 2.54, 1.932, 2.812],
        [k * 2.074, 2.497, 3.263],
        [k * 1.32, 2.74, 3.365],
        [k * 0.62, 2.74, 3.271],
        [k * 0.397, 2.717, 2.884],
      ],
      0.199,
      48,
    );
    for (let j of [1.16, 1.257, 1.337])
      ring(
        duct,
        j === 1.257 ? belt : polish,
        k * 2.726,
        j,
        2.57,
        0.209,
        j === 1.257 ? 0.071 : 0.024,
        rotX,
      );
    for (let j of [1.058, 1.15, 1.244])
      ring(
        duct,
        j === 1.15 ? belt : bronze,
        k * j,
        2.744,
        3.361,
        0.21,
        j === 1.15 ? 0.074 : 0.023,
      ).rotation.y = pi / 2;
  }
  for (let k of [-1, 1]) {
    const bed = fly(
      group(root, k * 0.738, 0.001, 0),
      4.277,
      5.79 * k,
      0.001,
      0,
      0,
      0.411,
    );
    bed.shell = true;
    box(bed, oil, 0, 0, 0, 0.117, 0.83, 5.846, 0.053);
    for (let j = -3; j <= 3; j++) {
      const z = j * 0.9;
      const strut = box(
        bed,
        steel,
        k * 0.061,
        0.092,
        z,
        0.098,
        0.814,
        0.106,
        0.037,
      );
      strut.rotation.z = -k * 0.236;
      screw(bed, k * 0.12, -0.176, z, 0.05, 0, al).rotation.z = -k * rotX;
    }
    for (let j = -2; j <= 2; j++)
      box(
        bed,
        steel,
        k * 0.068,
        -0.067 + j * 0.068,
        0,
        0.044,
        0.028,
        5.77,
        0.012,
      );
  }
  const timing = fly(
    group(root, 0, 0, 3.056),
    6.96,
    0,
    -0.31,
    8.5,
    0.28,
    0.545,
  );
  timing.shell = true;
  box(timing, steel, 0, 0.49, 0, 1.32, 1.809, 0.152, 0.075);
  box(timing, silver, 0, 1.332, 0.116, 1.092, 0.423, 0.125);
  for (let k of [-1, 1])
    screw(timing, k * 0.465, 1.332, 0.184, 0.028, rotX, bronze);
  pulley(timing, 0, 0, 0.219, 0.522, steel);
  for (let k of [-1, 1]) {
    const bar = box(
      timing,
      steel,
      k * 0.746,
      1.271,
      0.006,
      0.718,
      2.246,
      0.183,
      0.09,
    );
    bar.rotation.z = -k * 0.523;
    pulley(timing, k * 1.15, 1.974, 0.215, 0.353, al);
    pulley(timing, k * 0.827, 0.585, 0.187, 0.209, steel);
  }
  // Common external tangents around the crank, guide wheels and cam pulleys.
  const beltPulleys = [
    [0, 0, 0.543],
    [0.827, 0.585, 0.231],
    [1.15, 1.974, 0.375],
    [-1.15, 1.974, 0.375],
    [-0.827, 0.585, 0.231],
  ];
  const path = [];
  function tangent(a, b) {
    const [x, y, r] = a,
      dx = b[0] - x,
      dy = b[1] - y;
    return Math.atan2(dy, dx) - Math.acos((r - b[2]) / Math.hypot(dx, dy));
  }
  for (let j = 0; j < 5; j++) {
    const p = beltPulleys[j],
      r = p[2];
    let a = tangent(beltPulleys[(j + 4) % 5], p),
      b = tangent(p, beltPulleys[(j + 1) % 5]);
    if (b < a) b += TAU;
    for (let i = 0; i <= 16; i++) {
      let theta = a + ((b - a) * i) / 16;
      path.push([p[0] + r * Math.cos(theta), p[1] + r * Math.sin(theta)]);
    }
    const next = beltPulleys[(j + 1) % 5];
    for (let i = 1; i <= 12; i++) {
      let f = i / 13,
        s = r + (next[2] - r) * f;
      path.push([
        p[0] + f * (next[0] - p[0]) + s * Math.cos(b),
        p[1] + f * (next[1] - p[1]) + s * Math.sin(b),
      ]);
    }
  }
  for (let zz of [0.155, 0.182, 0.209, 0.236]) {
    let c = new T.CatmullRomCurve3(
      path.map(([x, y]) => V(x, y, zz)),
      true,
      "catmullrom",
      0.23,
    );
    part(timing, new T.TubeGeometry(c, 296, 0.023, 8, true), belt);
  }
  const lists = [];
  let count = 0;
  for (const [g, parts] of batches) {
    const geometry = g.clone(),
      m = new T.InstancedMesh(geometry, mat, parts.length);
    const data = new Float32Array(parts.length * 2);
    parts.forEach((o, i) => {
      data[i * 2] = o.m;
      for (let p = o; p; p = p.parent) if (p.shell) data[2 * i + 1] = 1;
    });
    geometry.setAttribute("kind", new T.InstancedBufferAttribute(data, 2));
    m.frustumCulled = false;
    scene.add(m);
    count += parts.length;
    lists.push([m, parts]);
  }
  const quat = new T.Quaternion(),
    ax = V(0, 0, 1),
    aux = V();
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  function tick(t, p) {
    let a = (p * pi) / 3;
    shaft.rotation.z = -a;
    for (let [o, r] of gears) o.rotation.z = -a * r * 0.522;
    wheel.rotation.z += 2.1 * (1 - smooth(1, 2, t));
    for (let [o, k] of fans)
      o.rotation.z =
        k *
        (a * 0.376 +
          Math.min(t, 31.75) * 0.947 +
          smooth(32.013, 32.969, t) * 4.049);
    for (let { rod, crown, k, i } of units) {
      const theta = a + throws[i] - (k * pi) / 6,
        x = 0.335 * Math.sin(theta),
        y = 0.335 * Math.cos(theta);
      rod.position.set(x, y, 0);
      rod.rotation.z = Math.asin(x / 1.23);
      crown.position.y = y + Math.sqrt(1.23 ** 2 - x * x);
    }
    for (let [halo, idx] of bursts) {
      const d = (p - idx + 1200) % 12;
      const u =
        t >= 10 && t < 20
          ? smooth(0.0, 0.108, d) * (1 - smooth(0.69, 1, d))
          : 0;
      const spread = 0.001 + 0.319 * smooth(0, 0.37, d) + 0.048 * d;
      halo.scale.set(spread, 0.002 + 0.08 * u, spread);
      halo.position.y = 1.991 - 0.084 * d;
      halo.scale.multiplyScalar(0.02 + 0.98 * (1 - smooth(0.47, 0.994, d)));
      if (t < 10 || t >= 20 || d >= 1 || u < 0.01)
        halo.scale.setScalar(0.000001);
    }
    for (let [spark, idx] of sparks) {
      let f = (p - idx + 1200) % 12,
        l = t >= 10 && t < 20 ? Math.exp(-f * 1.73) * smooth(1.33, 0.92, f) : 0;
      spark.scale.set(
        0.337 * l,
        0.042 * l + 0.15 * Math.sin(f * 0.91) * l,
        0.337 * l,
      );
      spark.position.y = 1.986 - l * 0.071;
      if (l < 0.01) spark.scale.setScalar(0.000001);
    }
    for (let [o, k, j] of cams) o.rotation.z = -0.5 * a;
    for (let [o, at, reach, pos, ori, axis] of bolts) {
      const u = 1 - smooth(at - 0.6, at, t),
        twist = 1 - smooth(at - 0.18, at + 0.04, t);
      o.position.copy(pos).addScaledVector(axis, u * reach + twist * 0.14);
      o.quaternion.copy(ori);
      o.rotateY(twist * TAU * 1.7);
    }
    for (let [o, end, off, r, span, pos, q] of flying) {
      let x = clip((end - t) / span),
        u =
          x * x * (2.6 - 1.6 * x) +
          0.016 * Math.sin(x * 13) * Math.exp(-13 * x),
        arc = Math.sin(pi * u) * Math.min(1, Math.abs(r) * 3);
      const extra = Math.max((end - t) / span - 0.75, 0);
      // Stage the next group beyond the moving lens until the previous hit lands.
      if (end === 4.277 && t < 3.75) {
        o.position.set(90, 90, 90);
        continue;
      }
      o.position
        .copy(pos)
        .addScaledVector(off, u + Math.min(5, extra * extra * 1.9));
      o.position.x += arc * (r + 0.26 * off.z);
      if (t < end - span)
        o.position.y += Math.min(41, Math.max(0, end - span - t) ** 2 * 8);
      o.position.z += arc * 0.106 * off.y;
      o.quaternion.copy(q).multiply(quat.setFromAxisAngle(ax, r * u));
      o.rotateY(0.6 * arc * r);
    }
    root.updateMatrixWorld(true);
    for (let [m, objs] of lists) {
      for (let j = 0; j < objs.length; j++) {
        const o = objs[j];
        m.setMatrixAt(j, o.parent.visible ? o.matrixWorld : zero);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  }
  tick(10, 0);
  const lines = [],
    vp = V();
  for (let [m, objs] of lists) {
    let edge;
    for (let i = 0; i < objs.length; i++) {
      if (!m.geometry.getAttribute("kind").getY(i)) continue;
      if (
        [4, 6, 13, 14, 16, 17, 19, 20].includes(objs[i].m) ||
        m.geometry.type === "TorusGeometry" ||
        m.geometry.type === "LatheGeometry"
      )
        continue;
      if (m.geometry.type === "CylinderGeometry" && objs[i].scale.x < 0.125)
        continue;
      if (
        m.geometry.type === "RoundedBoxGeometry" &&
        m.geometry.parameters.depth < 0.33
      )
        continue;
      if (!edge) edge = new T.EdgesGeometry(m.geometry, 26).attributes.position;
      if (m.geometry.type === "TubeGeometry") {
        if (objs[i].m === oil || objs[i].m === belt) continue;
        const v = m.geometry.getAttribute("position"),
          stride = m.geometry.parameters.radialSegments + 1,
          segments = v.count / stride - 1;
        function emit(ix) {
          vp.fromBufferAttribute(v, ix).applyMatrix4(objs[i].matrixWorld);
          lines.push(vp.x, vp.y, vp.z);
        }
        for (let l = 0; l < segments; l++) {
          for (let j = 0; j < stride - 1; j += (stride - 1) / 4) {
            emit(l * stride + j);
            emit((l + 1) * stride + j);
          }
          if (l % 4 === 0)
            for (let j = 0; j < stride - 1; j++) {
              emit(l * stride + j);
              emit(l * stride + j + 1);
            }
        }
        continue;
      }
      for (let j = 0; j < edge.count; j++) {
        vp.fromBufferAttribute(edge, j).applyMatrix4(objs[i].matrixWorld);
        lines.push(vp.x, vp.y, vp.z);
      }
    }
  }
  // The illuminated brush follows one runner and its own collector, in firing order.
  // Geometry for the streaming trace is sampled once. Only its phase moves.
  function gasPath() {
    const points = [],
      params = [],
      expanded = [];
    for (let k of [-1, 1]) {
      const bank = flow.filter((f) => f.k === k);
      for (let i = 0; i < 6; i++) {
        const runner = bank[i].curve,
          collector = bank[i < 3 ? 7 : 6].curve;
        const idx = order.indexOf(1 + i + (k > 0 ? 6 : 0));
        const z = (2.5 - i) * 0.92 - k * 0.112;
        const port = new T.CubicBezierCurve3(
          V(0.991 * k, 1.715, z),
          V(1.161 * k, 1.917, z),
          V(1.344 * k, 1.6, z),
          runner.getPointAt(0),
        );
        const scroll = new T.CatmullRomCurve3([
          collector.getPointAt(1),
          V(2.561 * k, 0.35, 1.98),
          V(2.717 * k, 0.74, 1.991),
          V(2.562 * k, 1.041, 2.07),
          V(2.215 * k, 1.069, 2.14),
          V(1.991 * k, 0.746, 2.198),
          V(2.171 * k, 0.477, 2.28),
          V(2.385 * k, 0.5, 2.36),
        ]);
        for (let layer = -2; layer <= 2; layer++) {
          let amt = layer === 0 ? 1 : 0.472;
          for (let j = 0; j < 285; j++) {
            const f = j / 284,
              q =
                f < 0.142
                  ? port.getPointAt(f / 0.142)
                  : f < 0.436
                    ? runner.getPointAt((f - 0.142) / 0.294)
                    : f < 0.468
                      ? runner
                          .getPointAt(1)
                          .lerp(collector.getPointAt(0), (f - 0.436) / 0.032)
                      : f < 0.79
                        ? collector.getPointAt((f - 0.468) / 0.322)
                        : scroll.getPointAt(clip((f - 0.79) / 0.21));
            points.push(
              q.x + layer * 0.034 * Math.cos(f * 19),
              q.y + layer * 0.041 * Math.sin(f * 19),
              q.z + layer * 0.022,
            );
            params.push(idx, f, amt, k);
          }
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("trace", new T.Float32BufferAttribute(params, 4));
    const m = new T.ShaderMaterial({
      uniforms: {
        phase: { value: 0 },
        height: { value: 1080 },
        amount: { value: 0 },
        allowed: { value: Array(12).fill(1) },
      },
      vertexShader: `
   attribute vec4 trace;
   uniform float phase, height, amount;
   uniform float allowed[12];
   varying float amp,f,layer;
   void main(){
     f=trace.y;layer=trace.z;
     float t=mod(phase-trace.x+120.,12.)-.022-f*2.31;
     amp=(1.-smoothstep(.0,1.67,t))*smoothstep(-.036,.028,t)*(1.-smoothstep(.8,1.,f))*smoothstep(.0,.082,f)*amount*allowed[int(trace.x)]*layer;
     vec4 eye=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(height*(.172+.055*f)*layer/max(1.,-eye.z),2.,height*.056);
     if(amp<.001)gl_Position=vec4(4.);
   }`,
      fragmentShader: `
   varying float amp,f,layer;
   void main(){
    vec2 v=gl_PointCoord*2.-1.;
    float d=dot(v,v);
    if(d>1.)discard;
    vec3 hue=mix(vec3(1.,.453,.14),vec3(1.,.117,.009),f);
    gl_FragColor=vec4(hue,amp*(.139*exp(-d*3.)+.39*exp(-d*43.)));
   }`,
      blending: T.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      transparent: true,
    });
    const cloud = new T.Points(geo, m);
    cloud.frustumCulled = false;
    cloud.renderOrder = 2;
    scene.add(cloud);
    return (t, p, mask) => {
      m.uniforms.phase.value = p;
      m.uniforms.height.value = mat.uniforms.zoom.value * 484;
      m.uniforms.amount.value =
        smooth(10, 10.1, t) *
        (1 - smooth(18.86, 19.46, t)) *
        (0.57 + 0.77 * (1 - smooth(12.8, 14, t)) + 0.22 * smooth(16, 17.8, t));
      cloud.visible = m.uniforms.amount.value > 0.001;
      for (let i = 0; i < 12; i++)
        m.uniforms.allowed.value[i] = (mask ? !mask[i] : i > p) ? 0 : 1;
    };
  }
  // Sample area on the finished shell once. Each point has a persistent address on the
  // machine and an orbit, so even a reverse scrub returns every shaving to the same spot.
  function casting() {
    let state = 17838;
    const random = () =>
      (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
    const A = V(),
      B = V(),
      C = V(),
      pos = [],
      seed = [];
    for (const [m, objs] of lists) {
      const attr = m.geometry.attributes.position,
        index = m.geometry.index;
      function vertex(i, v, o) {
        v.fromBufferAttribute(attr, index ? index.getX(i) : i).applyMatrix4(
          o.matrixWorld,
        );
      }
      for (let l = 0; l < objs.length; l++) {
        const o = objs[l];
        if (
          m.geometry.attributes.kind.getY(l) === 0 ||
          [4, 13, 14].includes(o.m)
        )
          continue;
        const n = index ? index.count : attr.count;
        for (let j = 0; j < n; j += 3) {
          vertex(j, A, o);
          vertex(j + 1, B, o);
          vertex(j + 2, C, o);
          B.sub(A);
          C.sub(A);
          const x = B.y * C.z - B.z * C.y,
            y = B.z * C.x - B.x * C.z,
            z = B.x * C.y - B.y * C.x;
          const area = 0.5 * Math.sqrt(x * x + y * y + z * z);
          const count = Math.floor(
            area * (o.m === 3 || o.m === 17 ? 220 : 163) + random(),
          );
          for (let k = 0; k < count; k++) {
            const f = Math.sqrt(random()),
              u = f * random(),
              v = f - u;
            pos.push(
              A.x + B.x * u + C.x * v,
              A.y + B.y * u + C.y * v,
              A.z + B.z * u + C.z * v,
            );
            seed.push(random(), random(), random(), o.m);
          }
        }
      }
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geom.setAttribute("grain", new T.Float32BufferAttribute(seed, 4));
    console.log("surface samples", pos.length / 3);
    const snd = new T.ShaderMaterial({
      uniforms: mat.uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
 attribute vec4 grain;
 varying vec3 radiance; varying float settle;
 uniform float time,zoom,cut;
 void main(){
  vec3 p=position;
  float a=grain.x*6.283185,t=time;
  float hit=pow(max(0.,1.-fract(t*2.)),5.);
  float gate=smoothstep(16.43,17.48,t-abs(p.z)*.066-grain.y*.326);
  float lat=(1.-smoothstep(17.963,18.826,t-.077*grain.z+.031*p.z));
  float phi=6.283185*floor(grain.x*12.)/12.;
  float r1=2.697+.052*sin(2.13*position.z+time*5.+phi*3.)+.097*hit;
  float rad=r1+.151*(grain.z-.5);
  float spin=phi+1.62*lat+.356*p.z+.046*sin(p.z*1.207+phi+time*2.)+.044*(grain.y-.5)+.723*(time-17.);
  vec2 groove=rad*vec2(cos(spin),sin(spin));
  float fold=lat*lat*(3.-2.*lat);
  float roll=lat*(1.-lat)*2.8;
  vec2 q=mix(p.xy-vec2(0.,1.),groove,fold);
  q+=roll*(.32+grain.y*grain.y*.8)*vec2(cos(spin+.93),sin(spin+.93));
  p.xy=q+vec2(0.,1.);
  p.z+=fold*.251*(grain.z-.5);
  float wave=exp(-abs(p.z-(t-18.)*5.+2.75)*1.44);
  float power=(.161+.912*pow(grain.z,4.))*(.69+hit*.316+wave*.35)*(1.13-.5*lat);
  float tail=1.-smoothstep(19.44,19.91,t);
  float solid=smoothstep(cut-.6,cut+.06,p.z);
  vec3 glass=mix(vec3(.047,.277,.747),vec3(.281,.718,1.),grain.z*grain.z);
  vec3 copper=vec3(1.,.38,.094);
  float fire=smoothstep(.54,.98,cos(phi+time*4.18879))*.84+step(16.5,grain.w)*.46;
  settle=1.-smoothstep(0.,.33,lat); radiance=gate*tail*(1.-solid)*power*mix(glass,copper,clamp(fire+.41*wave,0.,1.));
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_PointSize=max(1.2,zoom*(.612+grain.y*grain.y*1.32+.463*settle)*12./max(1.,-eye.z));
  gl_Position=projectionMatrix*eye;
  if(gate<=.001||solid>=.999)gl_Position=vec4(4.);
 }`,
      fragmentShader: `
 varying vec3 radiance; varying float settle; uniform sampler2D castZ; uniform float zoom;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float z=texture2D(castZ,gl_FragCoord.xy/(484.*zoom*vec2(1.7777778,1.))).r;
   float lit=1.-smoothstep(.000058,.000226,gl_FragCoord.z-z);
   gl_FragColor=vec4(radiance*(exp(-dot(p,p)*3.26))*.89*mix(1.,.058+lit*2.96,settle),1.);
 }`,
    });
    const obj = new T.Points(geom, snd);
    obj.frustumCulled = false;
    obj.renderOrder = 1;
    scene.add(obj);
    return (t) => (obj.visible = t > 16.59 && t < 19.93);
  }
  const dust = casting();

  const breathe = gasPath();

  // Trace only the important longitudinal lines and stitch rings on the exhaust.
  for (const { curve, r } of flow) {
    const F = curve.computeFrenetFrames(60, false);
    function point(i, a) {
      const p = curve
        .getPointAt(i / 60)
        .addScaledVector(F.normals[i], r * Math.cos(a))
        .addScaledVector(F.binormals[i], r * Math.sin(a));
      lines.push(...p.toArray());
    }
    for (let j = 0; j < 60; j++) {
      for (let l = 0; l < 4; l++) {
        point(j, l * pi * 0.5);
        point(j + 1, l * pi * 0.5);
      }
      if (j % 6 === 0)
        for (let l = 0; l < 20; l++) {
          point(j, l * pi * 0.1);
          point(j, (l + 1) * pi * 0.1);
        }
    }
  }
  const contour = new T.BufferGeometry();
  contour.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  const line = new T.LineSegments(contour, wire);
  scene.add(line);
  console.log(
    "components",
    count,
    "batches",
    lists.length,
    "edges",
    lines.length / 6,
  );
  return (t, p, cut, mask) => {
    for (let [obj, i] of [...sparks, ...bursts]) obj.visible = !mask || mask[i];
    tick(t, p);
    breathe(t, p, mask);
    dust(t);
    line.visible = cut > -4.2;
  };
}
