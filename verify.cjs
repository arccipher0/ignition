const assert = require("node:assert/strict"),
  { motor, order } = require("./time.cjs");
for (let k = 0; k < 12; k++) {
  const t = 10 + k / 4;
  const [p, v] = motor(t);
  assert.equal(p, k);
  assert.equal(v, 4);
  let n = order[k],
    side = n > 6 ? 1 : -1;
  const throwAngle =
    -Math.PI / 6 - (order.indexOf(((n - 1) % 6) + 1) * Math.PI) / 3;
  const angle = throwAngle + (p * Math.PI) / 3 - (side * Math.PI) / 6;
  assert(Math.abs(Math.cos(angle) - 1) < 1e-8);
}
assert.equal(motor(14)[0], 26);
console.log("12 sequential top dead centers and timebase verified");
