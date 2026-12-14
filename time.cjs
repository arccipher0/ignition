const TAU = 2 * Math.PI,
  clip = (x) => Math.min(1, Math.max(0, x)),
  s = (x) => clip(x) ** 2 * (3 - 2 * clip(x)),
  smooth = (a, b, x) => s((x - a) / (b - a));
const order = [1, 7, 5, 11, 3, 9, 6, 12, 2, 8, 4, 10];
// 6 power strokes for each crank revolution. Integrate a smooth frequency envelope exactly.
const ramps = [
  [0, 0],
  [8, 0],
  [10, 0],
  [12, 1],
  [13, 6],
  [14, 24],
  [15.75, 110],
  [16, 82.407],
  [17.75, 164.814],
  [18, 110],
  [20, 220],
  [21.875, 329.628],
  [22.125, 220],
  [24, 440],
  [25.875, 659.255],
  [26.125, 440],
  [27.8, 880],
  [28, 880],
  [28.25, 210],
  [29, 55],
  [30, 3],
  [30.75, 0],
  [32, 0],
];
// First cycle locks to eighth notes from 10s to 13s, then accelerates.
ramps.splice(2, 4, [10, 4], [13, 4], [14, 24]);
ramps[1] = [10, 0];
let base = 0;
for (let j = 0; j < ramps.length; j++) {
  const r = ramps[j];
  r.push(base);
  if (j + 1 < ramps.length) {
    let q = ramps[j + 1];
    base += (r[1] + q[1]) * 0.5 * (q[0] - r[0]);
  }
}
function motor(t) {
  if (t < 10)
    return [-0.55 + 0.47 * smooth(2, 7, t) + 0.08 * smooth(9, 10, t), 0];
  let j = 2;
  while (j + 2 < ramps.length && t >= ramps[j + 1][0]) j++;
  const [a, f, p] = ramps[j],
    [b, g] = ramps[j + 1],
    u = clip((t - a) / (b - a));
  return [
    p + (b - a) * u * (f + (g - f) * u * u * (1 - 0.5 * u)),
    f + (g - f) * s(u),
  ];
}
const locks = [
  0.5,
  1,
  1.5,
  2,
  ...Array.from({ length: 12 }, (_, i) => 2.25 + i * 0.125),
  4,
  4.5,
  5,
  5.5,
  6,
  6.5,
  7,
  7.25,
  7.5,
  8,
  8.5,
  9,
];
module.exports = { order, motor, locks, clip, s, smooth, TAU };
