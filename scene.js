import * as T from "three";
import { engine } from "./engine.js";
import { materials, output } from "./look.js";
import { motor, smooth, s, clip, order, locks } from "./time.cjs";
const C = document.querySelector("canvas"),
  opt = new URLSearchParams(location.search),
  w = [960, 1280, 1920, 3840].includes(Number(opt.get("w")))
    ? Number(opt.get("w"))
    : matchMedia("(max-width: 790px)").matches ? 1280 : 1920,
  h = Math.round((w * 9) / 16),
  renderer = new T.WebGLRenderer({
    canvas: C,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
renderer.setSize(w, h, false);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(32, 16 / 9, 0.28, 80);
const U = Object.fromEntries(
  [
    "time",
    "beat",
    "cut",
    "fade",
    "flare",
    "heat",
    "zoom",
    "blast",
    "phase",
    "load",
    "mixWeight",
    "focus",
    "aperture",
    "hotspot",
    "hotDepth",
    "rack",
    "slot",
  ].map((k) => [
    k,
    { value: k === "blast" || k === "hotspot" ? new T.Vector3() : 0 },
  ]),
);
const en = document.createElement("canvas");
en.width = 1024;
en.height = 400;
const g = en.getContext("2d");
g.fillStyle = "black";
g.fillRect(0, 0, 1024, 400);
g.fillStyle = "white";
g.textAlign = "center";
g.font = "italic 900 205px Helvetica Neue,Arial";
g.fillText("V12", 512, 227);
g.font = "bold 48px Helvetica Neue,Arial";
g.fillText("T W I N    T U R B O", 512, 317);
g.strokeStyle = "white";
g.lineWidth = 5;
g.strokeRect(40, 37, 944, 326);
U.badge = { value: new T.CanvasTexture(en) };
const model = engine(scene, ...materials(U)),
  render = output(renderer, cam, U, w, h);
const rad = Math.PI / 180;
function pose(t, sub = 0, count = 1, live = null) {
  const [raw, f] = motor(t);
  // Temporal magnification for the X-ray and macro lenses. Preserve order and all twelve solo attacks.
  const p = live
    ? live.phase
    : t <= 14
      ? raw
      : t < 28
        ? 26 +
          (t - 14) * 16 +
          (8 * Math.sin((t - 14) * Math.PI * 0.5)) / (Math.PI * 0.5)
        : 266 - 4 * Math.max(0, 30 - t) ** 2;
  const a = Math.floor(p) % 12,
    who = order[(a + 12) % 12],
    k = who > 6 ? 1 : -1,
    z = (2.5 - ((who - 1) % 6)) * 0.92 - k * 0.112;
  const cut = live
      ? live.xray
        ? 5
        : -5
      : -5 + 10 * (smooth(9.12, 10, t) - smooth(18.94, 19.98, t)),
    heat = live
      ? (live.rate - 2) * 0.087
      : (smooth(18.2, 22, t) * 0.38 +
          0.44 * smooth(22, 23.91, t) +
          0.18 * smooth(24, 27.5, t)) *
        (1 - smooth(28.25, 31.86, t));
  const beat =
    live && (!live.mask[a] || !live.heard[a])
      ? 0
      : t >= 10 && t < 20
        ? 0.16 + 0.84 * Math.exp(-(p % 1) * 3.25)
        : 0;
  U.blast.value.set(k * 0.99, 1.714, z);
  for (let [key, v] of Object.entries({
    cut,
    beat,
    heat,
    time: t,
    zoom: h / 484,
    fade: 1,
    phase: p,
    load: f / 880,
    flare: Math.exp(-Math.abs(t - 20) * 13),
  }))
    U[key].value = v;
  model(t, p, cut, live ? live.mask.map((on, i) => on && live.heard[i]) : null);
  let pos;
  function shot(b, e, q, r, m = 0) {
    if (t < b || t >= e) return;
    let u = (t - b) / (e - b);
    u = u * (1 - m) + s(u) * m;
    pos = q.map((x, i) => x + u * (r[i] - x));
  }
  // azimuth elevation distance, target x y z, roll, lens
  shot(
    0,
    1,
    [-6, 6, 2.79, 2.31, 0.701, 2.914, -11, 31],
    [19, 10, 3.43, 2.31, 0.703, 2.852, -6, 31],
    0.92,
  );
  if (t < 1) {
    model(32 + t, 266 + t * t * 2, -5);
    U.heat.value = 0;
    U.time.value = 32 + t;
  }
  if (t >= 1 && t < 2) {
    const u = s(t - 1),
      dy = clip((1.5 - t) / 0.942),
      dz = clip((2 - t) / 1.356);
    const l = dy * dy * (2.6 - 1.6 * dy),
      k = dz * dz * (2.6 - 1.6 * dz);
    pos = [
      12 + 52 * u,
      9 + 16 * u,
      4.051 + 6.01 * u,
      -0.138 * (1 - u),
      1.7 * l + 0.51 * u + 0.039 * (1 - u),
      (-2.984 - 2.91 * k) * (1 - u),
      -6.5 + 7 * u,
      31,
    ];
  }
  shot(
    2,
    3.75,
    [49, 12, 5.3, 0, 1.06, 2.23, -5, 31],
    [75, 14, 6.41, 0, 1.163, -1.46, 2, 32],
    0.36,
  );
  shot(
    3.75,
    4.6,
    [0, 4, 12.9, 0, 1.63, 0.3, 0, 26],
    [0, 4, 11.26, 0, 1.03, 0.4, 0, 25],
    0.82,
  );
  shot(
    4.6,
    5.5,
    [43, 60, 3.465, 0.938, 1.54, 1.935, -13, 31],
    [67, 42, 5.37, 1.003, 1.659, 0.077, 2, 31],
    0.64,
  );
  shot(
    5.5,
    6.5,
    [49, 33, 4.92, 1.12, 2.03, 1.91, 6, 32],
    [71, 26, 5.6, 1.14, 2.091, -1.33, -5, 31],
    0.43,
  );
  shot(
    6.5,
    8.5,
    [59, 18, 13.46, 0, 1.11, 0, 2, 32],
    [0, 6, 12.2, 0, 1.065, 0, 0, 31],
    0.69,
  );
  shot(
    8.5,
    10,
    [0, 6, 12.2, 0, 1.065, 0, 0, 31],
    [0, 2, 8.66, 0, 1.03, 0.437, 0, 35],
    0.68,
  );
  shot(
    10,
    13,
    [4, 55, 11.85, 0, 1.21, 0.26, -8, 34],
    [9, 75, 13.1, 0, 1.325, 0, 0, 32],
    0.78,
  );
  shot(
    13,
    14,
    [28, 15, 5.4, 0, 0.975, 2.45, 11, 31],
    [60, 9, 4.54, 0, 0.6, 1.55, 1, 29],
    0.96,
  );
  shot(
    14,
    16,
    [115, 19, 5.93, 0.62, 1.16, -1.96, -6, 30],
    [76, 19, 6.6, 0.53, 1.04, 1.92, 1, 33],
    0.34,
  );
  shot(
    16,
    20,
    [-4, 2, 10.19, 0, 1.01, 1.16, 0, 31],
    [-63, 10, 14.65, 0, 1.121, 0, -3, 31],
    0.7,
  );
  shot(
    20,
    22,
    [18, 5, 3.47, 2.21, 0.801, 2.7, 5, 31],
    [56, 11, 5.3, 2.29, 0.786, 1.395, -3, 30],
    0.67,
  );
  shot(
    22,
    24,
    [-126, 9, 2.47, -2.33, 0.789, -1.638, -10, 29],
    [-67, 14, 5.19, -2.15, 0.816, 1.12, 3, 32],
    0.68,
  );
  shot(
    24,
    28,
    [-98, 24, 13.82, 0, 1.1, 0, -2, 30],
    [36, 12, 13.16, 0, 1.012, 0, 0, 30],
    0.26,
  );
  shot(
    28,
    29.51,
    [36, 12, 13.16, 0, 1.012, 0, 0, 30],
    [45, 17, 13.72, 0, 1.1, 0, 0, 30],
    0.52,
  );
  shot(
    29.51,
    32,
    [45, 17, 13.72, 0, 1.1, 0, 0, 30],
    [-6, 6, 2.79, 2.31, 0.701, 2.914, -11, 31],
    1,
  );
  if (live) pos = [live.az, live.el, live.dist, 0, 1, 0, 0, 31];
  let [A, E, D, X, Y, Z, R, F] = pos;
  A *= rad;
  E *= rad;
  cam.fov = F;
  cam.updateProjectionMatrix();
  // Stratify the film samples in space as well as time to suppress specular crawl.
  if (count > 1) {
    cam.projectionMatrix.elements[8] +=
      (2 * ((sub + 0.5) / count - 0.5) * 0.88) / w;
    cam.projectionMatrix.elements[9] +=
      (2 * ((((sub * 2) % count) + 0.5) / count - 0.5) * 0.88) / h;
  }
  cam.position.set(
    X + D * Math.cos(E) * Math.sin(A),
    Y + D * Math.sin(E),
    Z + D * Math.cos(E) * Math.cos(A),
  );
  cam.lookAt(X, Y, Z);
  cam.rotateZ(rad * R);
  cam.updateMatrixWorld(true);
  const hot = U.hotspot.value.copy(U.blast.value);
  U.hotDepth.value = -hot.applyMatrix4(cam.matrixWorldInverse).z;
  hot.copy(U.blast.value).project(cam);
  const front =
    t < 1 || t > 31.5
      ? 0.056
      : t >= 5.5 && t < 6.5
        ? 0.16
        : t >= 20 && t < 22
          ? 0.303
          : t >= 22 && t < 24
            ? 0.026
            : 0.02;
  U.aperture.value =
    t < 1
      ? 0.99
      : t > 29.51
        ? 0.045 + 0.945 * smooth(29.82, 31.65, t)
        : t >= 1 && t < 2
          ? 0.5 - 0.292 * s(t - 1)
          : t >= 4.6 && t < 5.5
            ? 0.54
            : t >= 5.5 && t < 6.5
              ? 0.56
              : t >= 13 && t < 16
                ? 0.45
                : t >= 20 && t < 24
                  ? 0.484
                  : t >= 1 && t < 5.5
                    ? 0.251
                    : 0.051;
  U.focus.value = D - front;
  U.slot.value = t < 1 || t > 31.5 ? 0 : t;
  U.rack.value = t > 9.78 && t < 13.97 ? 1 : 0;
  U.mixWeight.value = 1 / count;
  render(scene, sub, count);
}

export { pose, cam, C };
