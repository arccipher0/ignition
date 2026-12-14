import * as T from "three";
import { pose, cam, C } from "./scene.js";
import { motor, order, clip } from "./time.cjs";
const $ = (id) => document.getElementById(id),
  track = $("track"),
  go = $("go"),
  mask = order.map(() => true),
  heard = order.map(() => false),
  live = {
    heard,
    az: 59,
    el: 43,
    dist: 11.9,
    xray: true,
    rate: 4,
    phase: 0,
    mask,
  };
let jam = false,
  playing = false,
  muted = false,
  scrub = false,
  raf = 0,
  ac,
  bus,
  next = 0,
  last = 0,
  step = 0,
  prev = 0,
  held = false;
let pick = 0,
  origin = null;
const letter = "ASDFGHJKLZXC";
const pitches = [
  "A3",
  "E4",
  "G4",
  "B4",
  "C5",
  "E5",
  "A5",
  "G5",
  "E5",
  "C5",
  "B4",
  "E4",
];
const notes = [57, 64, 67, 71, 72, 76, 81, 79, 76, 72, 71, 64],
  keys = [];
const active = (el, v) => el.setAttribute("aria-pressed", String(v));
function resetLabel() {
  go.textContent = playing
    ? "Pause"
    : jam
      ? "Start"
      : track.currentTime > 0.02 && track.currentTime < 31.98
        ? "Resume"
        : track.ended
          ? "Replay"
          : "Play film";
}
function repaint() {
  if (jam) {
    pose(11.375, 0, 1, live);
    keys.forEach((el, i) =>
      el.classList.toggle(
        "hit",
        (playing || heard[i]) && i === Math.floor(live.phase) % 12,
      ),
    );
    $("tempo").value = live.rate * 30 + " BPM";
  } else {
    const t = track.currentTime;
    pose(Math.min(t, 31.99999));
    $("cursor").value = t;
    $("cursor").style.setProperty("--v", (100 * t) / 32 + "%");
    $("position").value =
      "0:" + String(Math.floor(t)).padStart(2, "0") + " / 0:32";
    $("power").value =
      t < 1
        ? "Cold start"
        : t < 9
          ? "Assembly"
          : t < 10
            ? "Cutaway"
            : t < 13
              ? "Ignition"
              : t < 28
                ? String(Math.round(motor(t)[1] * 10)).padStart(4, "0") + " RPM"
                : "Coast";
  }
}
function initAudio() {
  if (!ac) {
    ac = new AudioContext();
    bus = ac.createGain();
    bus.connect(ac.destination);
  }
}
function sound(i, at, manual = false) {
  if (muted || (!mask[i] && !manual)) return;
  const f = 440 * 2 ** ((notes[i] - 69) / 12),
    pan = ac.createStereoPanner();
  pan.pan.value = i % 2 ? 0.39 : -0.39;
  pan.connect(bus);
  let left = 4;
  for (const [freq, v, decay] of [
    [f, 0.154, 0.51],
    [f * 2.008, 0.066, 0.242],
    [f * 2.74, 0.033, 0.085],
    [67, 0.267, 0.182],
  ]) {
    const a = ac.createOscillator(),
      g = ac.createGain();
    a.frequency.value = freq;
    if (freq === 67) {
      a.frequency.setValueAtTime(209, at);
      a.frequency.exponentialRampToValueAtTime(63, at + 0.048);
    }
    a.connect(g);
    g.connect(pan);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v, at + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    a.start(at);
    a.stop(at + decay + 0.002);
    a.onended = () => {
      g.disconnect();
      a.disconnect();
      if (!--left) pan.disconnect();
    };
  }
}
function loop() {
  if (!playing) return;
  if (jam) {
    const now = ac.currentTime;
    if (next < now - 0.18) next = now;
    if (next <= now + 0.015) {
      prev = step;
      last = next;
      heard[step] = mask[step];
      sound(step, Math.max(next, now));
      step = (step + 1) % 12;
      next += 1 / live.rate;
    }
    live.phase = (prev + Math.min(0.9999, clip((now - last) * live.rate))) % 12;
  }
  repaint();
  raf = requestAnimationFrame(loop);
}
function stop() {
  pick++;
  playing = false;
  cancelAnimationFrame(raf);
  track.pause();
  if (bus) bus.gain.setTargetAtTime(0, ac.currentTime, 0.008);
  resetLabel();
}
async function play() {
  if (playing) {
    stop();
    return;
  }
  pick++;
  try {
    $("error").hidden = true;
    playing = true;
    resetLabel();
    if (jam) {
      initAudio();
      await ac.resume();
      if (!playing || !jam) return;
      bus.gain.setTargetAtTime(muted ? 0 : 0.93, ac.currentTime, 0.004);
      heard.fill(false);
      next = ac.currentTime + 0.013;
      last = next;
      prev = step;
    } else {
      if (track.ended || track.currentTime > 31.98) track.currentTime = 0;
      await track.play();
      if (!playing || jam) return;
    }
    loop();
  } catch (e) {
    stop();
    $("error").hidden = false;
    $("error").textContent =
      "Try Play again, or choose Play the V12 for live sound.";
  }
}
function mode(value) {
  if (jam === value) return;
  stop();
  jam = value;
  $("error").hidden = true;
  for (let id of ["cursor", "position", "power"]) $(id).hidden = jam;
  for (let id of ["panel", "pads", "tip"]) $(id).hidden = !jam;
  active($("film"), !jam);
  active($("jam"), jam);
  C.parentElement.classList.toggle("live", jam);
  resetLabel();
  repaint();
}
order.forEach((c, i) => {
  const b = document.createElement("button");
  b.innerHTML =
    "<b>" + String(c).padStart(2, "0") + "</b><span>" + pitches[i] + "</span>";
  b.setAttribute("aria-label", "Cylinder " + c + " · " + pitches[i]);
  active(b, true);
  b.setAttribute("aria-keyshortcuts", letter[i]);
  b.title =
    "Cylinder " +
    c +
    " · " +
    pitches[i] +
    " · " +
    letter[i] +
    " · Shift-click to solo";
  b.onclick = (e) => {
    if (playing || e.shiftKey) toggle(i, e.shiftKey);
    else playOne(i);
  };
  keys.push(b);
  $("pads").append(b);
});
$("film").onclick = () => mode(false);
$("jam").onclick = () => mode(true);
$("view").onclick = () => {
  live.xray = !live.xray;
  active($("view"), live.xray);
  repaint();
};
$("reset").onclick = () => {
  stop();
  step = 0;
  mask.fill(true);
  heard.fill(false);
  keys.forEach((el) => active(el, true));
  Object.assign(live, {
    az: 59,
    el: 43,
    dist: 11.9,
    xray: true,
    rate: 4,
    phase: 0,
  });
  $("rate").value = 4;
  active($("view"), true);
  repaint();
};
$("rate").oninput = (e) => {
  live.rate = Number(e.target.value);
  repaint();
};
go.onclick = play;
track.onended = () => {
  stop();
  repaint();
};
$("sound").onclick = () => {
  muted = !muted;
  track.muted = muted;
  if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.93, ac.currentTime, 0.008);
  $("sound").textContent = muted ? "Unmute" : "Mute";
  $("sound").setAttribute("aria-label", $("sound").textContent + " sound");
};
$("cursor").oninput = (e) => {
  track.currentTime = Number(e.target.value);
  repaint();
  resetLabel();
};
function toggle(i, solo) {
  if (solo) {
    let alone = mask[i] && mask.filter(Boolean).length === 1;
    mask.fill(alone);
    mask[i] = true;
  } else mask[i] = !mask[i];
  keys.forEach((el, j) => {
    active(el, mask[j]);
    if (!mask[j]) heard[j] = false;
  });
  repaint();
}
function closest(x, y) {
  const rect = C.getBoundingClientRect();
  let result = -1,
    best = 1e4;
  for (let i = 0; i < 12; i++) {
    let c = order[i],
      k = c > 6 ? 1 : -1,
      z = (2.5 - ((c - 1) % 6)) * 0.92 - k * 0.112;
    let a = ((live.phase - i) * Math.PI) / 3;
    const rise =
      0.335 * Math.cos(a) +
      Math.sqrt(1.23 ** 2 - (0.335 * Math.sin(a)) ** 2) +
      0.33;
    const pt = new T.Vector3(k * 0.5 * rise, 0.8660254 * rise, z).project(cam);
    const dist = Math.hypot(
      ((pt.x + 1) * rect.width) / 2 + rect.left - x,
      ((1 - pt.y) * rect.height) / 2 + rect.top - y,
    );
    if (dist < Math.max(12, (rect.height * 0.644) / live.dist) && dist < best) {
      best = dist;
      result = i;
    }
  }
  return result;
}
async function playOne(i) {
  const thisPick = ++pick;
  live.xray = true;
  active($("view"), true);
  if (!mask[i]) toggle(i, false);
  initAudio();
  await ac.resume();
  if (thisPick !== pick || playing || !jam) return;
  bus.gain.setTargetAtTime(muted ? 0 : 0.93, ac.currentTime, 0.003);
  heard.fill(false);
  heard[i] = true;
  step = (i + 1) % 12;
  live.phase = i;
  repaint();
  sound(i, ac.currentTime + 0.005, true);
  const start = performance.now();
  function decay(t) {
    if (thisPick !== pick || playing || !jam) return;
    const dt = clip((t - start) / 490);
    live.phase = i + 0.999 * (1 - (1 - dt) ** 2);
    repaint();
    if (dt < 1) requestAnimationFrame(decay);
    else {
      heard.fill(false);
      repaint();
    }
  }
  requestAnimationFrame(decay);
}
C.onpointerdown = (e) => {
  if (!jam) return;
  held = [e.clientX, e.clientY];
  origin = held;
  C.setPointerCapture(e.pointerId);
};
C.onpointermove = (e) => {
  if (!held || !jam) return;
  live.az -= (e.clientX - held[0]) * 0.39;
  live.el = Math.max(-28, Math.min(84, live.el + (e.clientY - held[1]) * 0.31));
  held = [e.clientX, e.clientY];
  repaint();
};
C.onpointerup = (e) => {
  if (
    jam &&
    held &&
    origin &&
    live.xray &&
    Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) < 5
  ) {
    const i = closest(e.clientX, e.clientY);
    if (i >= 0) {
      if (playing) toggle(i, e.shiftKey);
      else playOne(i);
    }
  }
  held = origin = null;
};
C.onlostpointercapture = C.onpointercancel = () => (held = origin = null);
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" && e.key.length !== 1) return;
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    if (!e.repeat) play();
    return;
  }
  if (!jam) return;
  const key = e.key;
  const ix = letter.indexOf(key.toUpperCase());
  if (!e.ctrlKey && !e.metaKey && !e.altKey && ix >= 0 && key.length === 1) {
    if (!e.repeat) {
      if (playing) toggle(ix, e.shiftKey);
      else playOne(ix);
    }
    e.preventDefault();
    return;
  }
  if (key === "ArrowRight" || key === "ArrowLeft")
    live.az += key === "ArrowRight" ? 5 : -5;
  else if (key === "+" || key === "-" || key === "=")
    live.dist = Math.max(
      7,
      Math.min(19, live.dist + (key === "-" ? 0.5 : -0.5)),
    );
  else return;
  e.preventDefault();
  repaint();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", stop);
// Start on the playable cutaway. A separate deep link cues the film.
if (location.hash === "#film") pose(27.52);
else mode(true);
$("loading").hidden = true;
window.ready = true;
