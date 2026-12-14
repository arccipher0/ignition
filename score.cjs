// XII. Two-channel machine score. Units are seconds and Hz.
const { order, motor, locks, clip, s, smooth, TAU } = require("./time.cjs"),
  fs = require("fs");
const sr = 48000,
  n = 32 * sr,
  L = new Float32Array(n),
  R = new Float32Array(n),
  roomL = new Float32Array(n),
  roomR = new Float32Array(n);
let state = 3059;
const rnd = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state / 2147483648;
  },
  sin = (x) => Math.sin(TAU * x),
  hz = (m) => 440 * 2 ** ((m - 69) / 12),
  exp = Math.exp;
function voice(at, len, pan, gain, wet, fn) {
  let i = Math.round(at * sr),
    end = Math.min(n, i + Math.ceil(len * sr)),
    l = gain * Math.sqrt(1 - pan),
    r = gain * Math.sqrt(1 + pan),
    j = 0;
  for (; i < end; i++, j++) {
    const t = j / sr;
    let x = fn(t, j) * Math.min(1, (end - i) / 370);
    if (i < 0) continue;
    L[i] += l * x;
    R[i] += r * x;
    roomL[i] += l * x * wet;
    roomR[i] += r * x * wet;
  }
}
function metal(t, f, p, g, len = 0.8) {
  voice(
    t,
    len + 0.3,
    p,
    g,
    0.62,
    (x) =>
      (sin(f * x) * 0.66 * exp((-6 * x) / len) +
        0.48 * sin(f * 2.739 * x) * exp((-10 * x) / len) +
        0.25 * sin(f * 5.77 * x) * exp((-25 * x) / len) +
        0.27 * sin(f * 1.484 * x) * exp((-15 * x) / len) +
        0.87 * rnd() * exp(-x * 306)) *
      clip(x * 2450),
  );
}
function piston(t, f, p, g) {
  voice(
    t,
    0.49,
    p,
    g,
    0.24,
    (x) =>
      Math.tanh(
        1.48 * sin(f * x + 0.64 * (1 - exp(-x * 53))) +
          0.76 * sin(2.05 * f * x) +
          rnd() * 0.68 * exp(-x * 43),
      ) *
      exp(-x * 13.2) *
      clip(x * 1450),
  );
  metal(t, 5.02 * f, p, g * 0.34, 0.29);
}
function air(t, len, p, g, up = true) {
  let lp = 0,
    lo = 0;
  voice(t, len, p, g, 0.61, (x) => {
    let v = up ? x / len : 1 - x / len;
    lp += (rnd() - lp) * (0.17 + 0.55 * v);
    lo += (lp - lo) * (0.014 + 0.36 * (1 - v));
    return (lp - lo) * v * v;
  });
}
function kick(t, g = 1) {
  voice(
    t,
    0.454,
    0,
    0.56 * g,
    0.034,
    (x) =>
      Math.tanh(
        1.74 *
          sin(47 * x + 2.01 * (1 - exp(-x * 68)) + 1.78 * (1 - exp(-x * 405))) +
          0.27 * rnd() * exp(-x * 492),
      ) *
      exp(-x * 8.47) *
      clip(1800 * x),
  );
}
function snare(t, v) {
  let hp = 0;
  voice(t, 0.45, -0.04, 0.32 * v, 0.46, (x) => {
    let w = rnd(),
      d = w - hp;
    hp += 0.62 * d;
    return (
      (sin(188 * x + 0.51 * (1 - exp(-x * 47))) * exp(-x * 25) +
        (0.71 * d + 0.43 * w) * (1 + 0.31 * Math.cos(331 * x)) * exp(-x * 15)) *
      clip(1700 * x)
    );
  });
  for (let i = 0; i < 3; i++)
    air(t + 0.005 + i * 0.009, 0.086, i * 0.53 - 0.51, 0.164 * v, false);
}
function hat(t, p, v, len) {
  let lag = 0;
  voice(t, len, p, 0.138 * v, 0.26, (x) => {
    let w = rnd(),
      d = w - lag;
    lag = w;
    return (
      (d + sin(6583 * x) * sin(12326 * x) * 0.56) *
      exp((-5 * x) / len) *
      clip(x * 3790)
    );
  });
}
function sub(t, len, m, v) {
  let f = hz(m);
  voice(
    t,
    len + 0.08,
    0,
    v,
    0.045,
    (x) =>
      (sin(x * f) +
        0.32 * Math.tanh(3 * sin(x * f * 2)) +
        0.13 * sin(3 * f * x)) *
      smooth(0, 0.023, x) *
      smooth(len + 0.054, len - 0.028, x),
  );
}
function pluck(t, m, p, g, len = 1) {
  const f = hz(m);
  voice(
    t,
    len,
    p,
    g,
    0.64,
    (x) =>
      (sin(x * f + 0.182 * sin(2 * f * x) * exp(-x * 21)) +
        0.42 * sin(x * f * 2.002) +
        0.2 * sin(x * f * 3.01)) *
      exp((-x * 6) / len) *
      smooth(0, 0.002, x),
  );
}
function strings(t, m, d, v) {
  const f = hz(m);
  for (let j of [-1, 1]) {
    let ph = 0,
      lp = 0,
      det = rnd() * 3;
    voice(t, d + 0.67, 0.67 * j, v, 0.51, (x, i) => {
      ph += (f * (1 + j * 0.0027 + 0.0017 * sin(4.55 * x + det))) / sr;
      let a =
        0.6 * sin(ph) +
        0.39 * sin(ph * 2.003) +
        0.21 * sin(ph * 3) +
        0.18 * sin(ph * 4.006) +
        0.112 * sin(ph * 5) +
        0.1 * sin(ph * 8.012);
      const duck = (t + x) % 0.5;
      return (
        a *
        smooth(0, 0.21, x) *
        smooth(d + 0.66, d - 0.24, x) *
        (0.58 + 0.42 * smooth(0, 0.226, duck))
      );
    });
  }
}
function ratchet(t, pan, level) {
  let u = 0,
    v = 0;
  for (let [dt, g] of [
    [0, 0.58],
    [0.013, 0.21],
    [0.041, 0.092],
  ]) {
    voice(t + dt, 0.153, pan, g * level, 0.37, (x, j) => {
      let a = rnd();
      u += 0.64 * (a - u);
      v += 0.21 * (u - v);
      return (
        (0.62 * (u - v) +
          0.34 * u +
          0.2 * sin(2141 * x) +
          0.15 * sin(4271 * x)) *
          exp(-x * 116) +
        (0.23 * sin(353 * x) +
          0.24 * sin(799 * x) +
          0.24 * sin(506 * x) +
          0.16 * sin(1267 * x)) *
          exp(-x * 51)
      );
    });
  }
}
ratchet(0, 0.46, 0.81);
ratchet(0.117, 0.41, 0.62);
for (let [j, t] of locks.entries())
  ratchet(t, j % 2 ? 0.33 : -0.33, t > 2 && t < 4 ? 0.67 : 1.1);
for (let j = 0; j < 12; j++) {
  let a = j * 0.25 + 10;
  voice(
    a,
    0.247,
    j % 2 ? 0.32 : -0.32,
    0.318,
    0.42,
    (x) =>
      Math.tanh(
        rnd() * exp(-x * 16) + 1.32 * sin(46 * x + 1.5 * (1 - exp(-x * 43))),
      ) *
      exp(-x * 20) *
      clip(x * 3200),
  );
}
for (let i = 0; i < 5; i++) ratchet(9.027 + i * 0.058, -0.41, 0.39 - i * 0.052);
// A starter relay, intake, then the assembly in alternating stereo.
metal(0.016, 1318, 0.25, 0.17, 0.48);
metal(0.076, 771, -0.3, 0.1, 0.32);
sub(0, 0.89, 33, 0.135);
air(-0.09, 1, 0.37, 0.25);
for (let [i, t] of locks.entries()) {
  const p = (i % 2 ? 1 : -1) * 0.48;
  let f = hz([45, 52, 57, 60, 64, 69, 71, 76][i % 8]);
  let little = t > 2 && t < 4;
  metal(t, f * 2, p, little ? 0.083 : 0.111, little ? 0.318 : 1.09);
  piston(t, little ? 110 : 66, p * 0.42, little ? 0.146 : 0.251);
  air(t - (little ? 0.1 : 0.27), little ? 0.1 : 0.27, p, 0.077);
  if (!little) air(t, 0.137, -p, 0.083, false);
}
for (let t of [1, 2, 4, 6, 7, 8, 9]) {
  kick(t, 0.66);
  sub(t, 0.77, t < 6 ? 33 : 29, 0.178);
}
for (let j = 0; j < 16; j++)
  pluck(
    5 + 0.25 * j,
    [57, 64, 69, 71, 72, 69, 64, 52][j % 8],
    0.54 * sin(j * 0.37),
    0.035 + 0.002 * j,
    0.64,
  );
air(6, 3.05, -0.35, 0.23);
air(7, 2, 0.52, 0.178);
voice(
  7,
  2.12,
  0.19,
  0.061,
  0.61,
  (x) => sin(69 * x + 96 * x * x * x) * x * x * 0.25 * smooth(2.09, 2, x),
);
metal(9.51, 1309, 0, 0.158, 0.35);
for (let j = 0; j < 12; j++) {
  let t = 10 + 0.25 * j,
    p = (j % 2 ? 1 : -1) * 0.45;
  piston(t, 82.4 + 3 * (j % 3), p, 0.319);
  if (j % 2 === 0) kick(t, 0.62);
  pluck(t, [57, 64, 67, 71, 72, 76, 81, 79, 76, 72, 71, 64][j], p, 0.109, 0.75);
}
air(11.96, 2.04, 0, 0.25);
air(13.01, 0.975, 0.68, 0.19);
for (let j = 0; j < 8; j++) snare(13 + j * 0.125, 0.11 + 0.05 * j);
// The note at six times crank frequency comes directly from the same integral used by the crank.
let lp = 0,
  noise = 0,
  spin = 0,
  flutter = 0;
for (let i = sr * 10; i < n; i++) {
  const t = i / sr,
    [phase, f] = motor(t),
    p = phase / 12;
  const gain = smooth(11.93, 14, t) * smooth(29.61, 28, t);
  noise += 0.004 * (rnd() - noise);
  flutter += noise * 0.02;
  const a = phase + 0.29 * flutter;
  let core =
    0.52 * sin(a) +
    0.36 * sin(2 * a + 0.32) +
    0.16 * sin(3 * a + 0.35) +
    0.081 * sin(4 * a) +
    0.08 * sin(5 * a) +
    0.035 * sin(6 * a);
  const bank =
    0.43 * sin(a * 0.5 + 0.55) + 0.22 * sin(1.5 * a) + 0.18 * sin(2.5 * a);
  const raw =
    1.27 * sin(p) +
    0.91 * sin(p * 2 + 0.56) +
    core +
    bank +
    0.22 * sin(4 * p) +
    rnd() * (0.3 + 0.37 * Math.abs(core));
  lp += (raw - lp) * (0.165 + 0.21 * smooth(0, 880, f));
  spin += (840 + f * 3.35) / sr;
  const load = 0.78 + 0.22 * sin(p * 2) + 0.08 * noise;
  const boost = 0.043 * gain * smooth(55, 443, f) * sin(spin + flutter * 2);
  const v =
    0.269 *
    gain *
    (1 - 0.36 * smooth(340, 800, f)) *
    Math.tanh(1.34 * lp) *
    load;
  L[i] += v + boost * 0.39 + bank * 0.025 * gain;
  R[i] += v + boost * 0.29 - bank * 0.025 * gain;
  roomL[i] += v * 0.26;
  roomR[i] += v * 0.26;
}
const changes = [
  [33, 57, 60, 64, 71],
  [29, 53, 60, 64, 69],
  [26, 53, 57, 60, 64],
  [28, 52, 59, 62, 68],
  [29, 57, 60, 64, 69],
  [31, 55, 59, 62, 69],
  [33, 57, 60, 64, 71],
];
for (let [bar, ch] of changes.entries()) {
  const t = 14 + 2 * bar;
  for (let i = 0; i < 4; i++) {
    kick(t + 0.5 * i);
    if (i % 2) snare(t + 0.5 * i, 1);
  }
  for (let i = 0; i < 16; i++) {
    let u = t + i * 0.125;
    if (i % 2 || i % 4 === 2)
      hat(
        u,
        0.38 * sin(i * 0.4),
        i % 4 === 2 ? 0.96 : 0.32,
        i % 4 === 2 ? 0.168 : 0.052,
      );
    let m = ch[1 + [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 2, 1, 3, 2][i]];
    pluck(
      u,
      m + (i % 3 === 2 ? 12 : 0),
      0.53 * sin(i * 0.34),
      i % 4 === 0 ? 0.091 : 0.052,
      0.289,
    );
    if (i % 4 === 2 || i % 4 === 1)
      sub(u, 0.106, ch[0] + (i === 13 ? 12 : 0), i % 4 === 2 ? 0.214 : 0.137);
  }
  for (let j = 1; j < 5; j++) strings(t, ch[j], 1.86, bar < 3 ? 0.031 : 0.068);
  if ([0, 3, 5].includes(bar)) {
    air(t, 0.98, 0.46, 0.166, false);
    air(t, 0.86, -0.326, 0.141, false);
  }
}
for (let [j, m] of [76, 76, 74, 72, 71, 69, 74, 76, 79, 81, 79, 76].entries()) {
  const t = 22 + j * 0.5;
  pluck(t, m, -0.27, 0.128, 1.12);
  pluck(t + 0.375, m, 0.56, 0.049, 0.731);
}
for (let t of [16, 18, 22, 26, 28]) {
  air(t - 0.24, 0.24, -0.34, 0.27);
  air(t, 0.26, 0.49, 0.18, false);
  metal(t, 440, 0.18, 0.079, 0.43);
}
air(26.07, 1.93, 0.25, 0.17);
air(27.08, 0.92, -0.44, 0.2);
kick(28, 1.08);
sub(28, 1.63, 33, 0.226);
for (let m of [45, 57, 64, 71, 72, 76]) strings(27.98, m, 1.53, 0.04);
air(28, 1.38, 0.4, 0.36, false);
air(28.14, 1.25, -0.64, 0.35, false);
for (let t of [28.13, 28.21, 28.32, 28.46, 28.64])
  air(t, 0.13, 0.4, 0.231, false);
metal(28, 220, 0.0, 0.192, 2.12);
metal(30.11, 1158, 0.62, 0.068, 0.39);
metal(30.56, 879, -0.62, 0.048, 0.28);
metal(31.326, 1391, 0.24, 0.044, 0.27);
const combs = [1237, 1543, 1811, 2131, 2473, 2909, 3371, 3739].map((l) => [
  new Float32Array(l),
  new Float32Array(l + 113),
]);
let dl = 0,
  dr = 0,
  peak = 0;
const pcm = Buffer.alloc(n * 4);
for (let i = 0; i < n; i++) {
  let a = 0,
    b = 0;
  for (let [u, v] of combs) {
    const x = i % u.length,
      y = i % v.length,
      q = u[x],
      r = v[y];
    u[x] = roomL[i] + 0.68 * r;
    v[y] = roomR[i] + 0.684 * q;
    a += q;
    b += r;
  }
  dl += 0.41 * (a - dl);
  dr += 0.41 * (b - dr);
  let g = smooth(32, 31.57, i / sr);
  for (let j = 0; j < 2; j++) {
    const z =
      (j ? R[i] : L[i]) +
      0.092 * (j ? dr : dl) +
      (i >= 18000 ? 0.163 * (j ? roomL : roomR)[i - 18000] : 0);
    let out = 0.655 * Math.tanh(1.51 * z) * g;
    peak = Math.max(peak, Math.abs(out));
    pcm.writeInt16LE(Math.round(out * 32767), 4 * i + 2 * j);
  }
}
console.log("peak", peak);
fs.writeFileSync("music.pcm", pcm);
