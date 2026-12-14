import { pose } from "./scene.js";
window.capture = (i, n) => {
  const frames = [
    0, 60, 120, 225, 276, 330, 390, 600, 780, 840, 960, 1200, 1320, 1440, 1680,
    1920,
  ];
  for (let j = 0; j < n; j++) {
    const shutter =
      i >= 1200 && i < 1680 ? 0.87 : i >= 225 && i < 330 ? 0.45 : 0.648;
    const jitter = ((j + 0.5) / n - 0.5) * shutter;
    const t =
      i === 0 ? 0 : (i + (frames.includes(i) ? Math.abs(jitter) : jitter)) / 60;
    pose(t, j, n);
  }
};
window.pose = pose;
pose(28);

window.ready = true;
