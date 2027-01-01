// The hero seen from behind, small, as a jointed figure. 100 units are its height without the hat. Feet stand on (0, 0), y goes up as minus.
import { INK, CREAM, RED, TAU, limb, knee } from "./ink.js";

/** Standing, pen upright at the right side. Everything that moves is a number here, so poses can be mixed. */
export const STAND = { hip: 30, lean: 0, footL: [-8, 0, 0.6, 0], footR: [8, 0, 0.6, 0], handR: [19, -45], handL: [-17, -33], pen: 0, grip: 0.42, head: 0, headY: 0, hatX: 0, hatY: 0, hat: 0, spread: 0, swing: 0, lift: 0, wind: 0.25, wave: 0, tall: 1, sway: 0 };
export const pose = (more, from = STAND) => { const p = { ...from, ...more }; for (const f of ["footL", "footR"]) p[f] = [0, 0, 0.6, 0].map((v, i) => p[f][i] ?? v); return p; };

const HAT = (g) => { // straw: a wide, flat cone
  const p = new Path2D("M-31,1.5 C-24,-3 -10,-12.5 -1.5,-16.5 Q0,-17.4 1.5,-16.5 C10,-12.5 24,-3 31,1.5 C20,5.4 -20,5.4 -31,1.5Z"); return p;
};
function straw(g) {
  g.strokeStyle = INK; g.lineCap = "round"; g.lineWidth = 0.55;
  for (let row = 0; row < 4; row++) { const y = -11.2 + row * 3.7, w = 7.6 + row * 6.3, n = 4 + row * 3; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, x = u * w; g.beginPath(); g.moveTo(x, y + (1 - u * u) * 1.3); g.lineTo(x + u * 1.7, y + 2.1 + (1 - u * u) * 1.3); g.stroke(); } }
  g.fillStyle = INK; g.beginPath(); g.moveTo(-9.6, -11.6); g.quadraticCurveTo(0, -8.4, 9.6, -11.6); g.lineTo(13, -9.7); g.quadraticCurveTo(0, -5.8, -13, -9.7); g.fill();
}

/** Trousers tucked into boots, with a real knee. */
function leg(a, k, b) {
  const side = (p, q, w) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w]; }, u = side(a, k, 1), v = side(k, b, 1), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], p = new Path2D();
  p.moveTo(a[0] + u[0] * 5.2, a[1] + u[1] * 5.2); p.lineTo(k[0] + m[0] * 4.6, k[1] + m[1] * 4.6); p.lineTo(b[0] + v[0] * 3.6, b[1] + v[1] * 3.6); p.lineTo(b[0] - v[0] * 3.6, b[1] - v[1] * 3.6); p.lineTo(k[0] - m[0] * 4.6, k[1] - m[1] * 4.6); p.lineTo(a[0] - u[0] * 5.2, a[1] - u[1] * 5.2); p.closePath(); return p;
}
/** Where the nib's tip and the lantern are in a pose, without drawing it. */
export function reach(p) {
  const c = Math.cos(p.lean), n = Math.sin(p.lean), x = p.handR[0], y = p.handR[1] + 30, hand = [n * 3 + x * c - y * n, -p.hip + x * n + y * c], X = Math.sin(p.pen), Y = -Math.cos(p.pen), d = 104 * (1 - p.grip);
  return { tip: [hand[0] + X * (d + 2), hand[1] + Y * (d + 2)], lamp: [hand[0] + X * (d - 20), hand[1] + Y * (d - 20) + 9] };
}

/** Draws it with its feet at the canvas origin. `s` is how many pixels one unit has. */
export function walker(g, p, { s = 2, edge = 1.5, hat = true, time = 0 } = {}) {
  const parts = [], hip = [Math.sin(p.lean) * 3, -p.hip], top = 29 * p.tall, c = Math.cos(p.lean), n = Math.sin(p.lean);
  const body = (x, y) => [hip[0] + x * c - y * n, hip[1] + x * n + y * c]; // from the hips, turned with the back
  const add = (path, fill, more) => parts.push([path, fill, more]), at = (x, y, a) => new DOMMatrix([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y]), moved = (path, m) => { const q = new Path2D(); q.addPath(path, m); return q; };
  const sh = body(0, -top), neck = body(0, -top - 4);
  // Scarf ends, in the wind.
  for (const k of [0, 1]) { const pts = [], w = [], dir = -1; for (let i = 0; i <= 7; i++) { const u = i / 7, wave = Math.sin(time * 9 - u * 5 + k * 1.3 + p.wave) * (1.2 + 4 * p.wind) * u; pts.push([neck[0] + dir * (5 + u * (20 + k * 7) * (0.35 + p.wind)), neck[1] + 1 + k * 2 + u * 22 * (1 - p.wind) + wave - u * p.lift * 14]); w.push(2.1 * (1 - u * 0.25) + (i === 7 ? 0.5 : 0)); } add(limb(pts, w), RED); }
  // Legs and boots.
  for (const [f, side] of [[p.footL, -1], [p.footR, 1]]) { const from = [hip[0] + side * 5, hip[1] - 2], k = knee(from, [f[0], f[1] - 9], 11.2, 11.2, side * (f[2] ?? 0.6) > 0 ? -1 : 1); add(leg(from, k, [f[0], f[1] - 8]), CREAM, 0.9); const toe = f[3] ?? 0, b = new Path2D("M-4.3,-11 L4.3,-11 L4.6,-4 C6.8,-3 7,0 6.6,0 L-5.4,0 C-5.8,-3 -4.6,-6 -4.3,-11Z"); add(moved(b, at(f[0], f[1], toe)), INK); }
  // The quilted coat, down to the thighs.
  const coat = new Path2D(), cp = [[-8.5, -top], [-12.5 - p.spread * 2, 7], [-5, 9.4], [0, 8], [5, 9.4], [12.5 + p.spread * 2, 7], [8.5, -top]].map(([x, y]) => body(x + (y > 0 ? p.swing * 3 : 0), y)); coat.moveTo(...cp[0]); for (const q of cp.slice(1)) coat.lineTo(...q); coat.closePath(); add(coat, CREAM, { coat: [body(-4, -6), body(-5 + p.swing * 2, 7.5), body(4, -6), body(5 + p.swing * 2, 7.5), body(-11, 2), body(11, 2)] });
  // The cloak: a bell with a torn hem. It lags behind the body.
  const sp = p.spread, sw = p.swing, hem = [], N = 11; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, j = i % 2 ? 3.6 : 0; hem.push(body(u * (21 + sp * 17) + sw * 9 * (1 - u * u * 0.3) + Math.sin(time * 7 + i * 1.9) * sp * 1.6, 2 - Math.abs(u) ** 2 * 5 - p.lift * (5 + 30 * Math.abs(u) ** 1.3) + j)); }
  const cloak = new Path2D(), L = body(-9.5, -top - 2), R = body(9.5, -top - 2); cloak.moveTo(...L); cloak.quadraticCurveTo(...body(-18 - sp * 5, -top + 6), ...hem[0]); for (let i = 1; i <= N; i++) cloak.lineTo(...hem[i]); cloak.quadraticCurveTo(...body(18 + sp * 5, -top + 6), ...R); cloak.quadraticCurveTo(...body(0, -top - 7), ...L); cloak.closePath(); add(cloak, INK, { shine: [body(-13 - sp * 5, -top + 9), body(-16 - sp * 10, -top + 21), body(12 + sp * 4, -top + 10), body(15 + sp * 9, -top + 22)] });
  // The bag with three rolled maps.
  const bag = new Path2D(); for (const [a, b] of [[-9, -4], [-2, -6.4], [5, -4.4]]) bag.addPath(new Path2D(`M${a},${b} h4.2 v9 h-4.2z`)); add(moved(bag, at(...body(0, -top + 4), p.lean)), CREAM, 0.8);
  add(moved(new Path2D("M-10.5,0 h21 v17 q0,2 -2,2 h-17 q-2,0 -2,-2z"), at(...body(0, -top + 4), p.lean)), INK, { flap: at(...body(0, -top + 4), p.lean) });
  // Head, scarf, hat.
  const head = [neck[0] + Math.sin(p.lean + p.head) * 12, neck[1] - 11 + p.headY]; const ball = new Path2D(); ball.ellipse(head[0], head[1], 12.6, 13.2, p.lean + p.head, 0, TAU); add(ball, INK);
  const wrap = new Path2D(); wrap.ellipse(neck[0], neck[1] + 1.4, 12, 5, p.lean, 0, TAU); add(wrap, RED, 0.9);
  // Arms, the pen in the right hand.
  const hand = body(p.handR[0], p.handR[1] + 30), other = body(p.handL[0], p.handL[1] + 30), S = [body(11, -top + 2), body(-11, -top + 2)];
  const ang = p.pen, len = 104, px = Math.sin(ang), py = -Math.cos(ang), foot = [hand[0] - px * len * p.grip, hand[1] - py * len * p.grip], M = at(foot[0], foot[1], ang);
  add(moved(new Path2D("M-1.5,0 V-84 H1.5 V0Z"), M), CREAM, 0.7); add(moved(new Path2D("M-2.3,-82 h4.6 v-5 h-4.6z"), M), INK); add(moved(new Path2D("M-2.4,-87 C-5.4,-93 -4.4,-98 0,-106 C4.4,-98 5.4,-93 2.4,-87Z"), M), CREAM, { nib: M });
  add(limb([S[1], knee(S[1], other, 11, 11, 1), other], [4.6, 4, 2.8]), INK); add(limb([S[0], knee(S[0], hand, 11, 11, -1), hand], [4.6, 4, 2.8]), INK);
  for (const h of [hand, other]) { const f = new Path2D(); f.ellipse(h[0], h[1], 3.3, 3.1, 0, 0, TAU); add(f, CREAM, 0.8); }
  const lid = at(head[0] + p.hatX, head[1] - 4.5 + p.hatY, p.lean * 0.8 + p.head + p.hat); if (hat) add(moved(HAT(), lid), CREAM, { straw: lid });
  // The lantern hangs straight down from under the nib, and swings.
  const hook = [foot[0] + px * 84, foot[1] + py * 84], sway = (p.sway ?? 0), lamp = at(hook[0] + Math.cos(ang) * 4, hook[1], sway); add(moved(new Path2D("M-.3,0 h.6 v5 h-.6z M-3,5 h6 l1.4,4.6 l-1.4,4.6 h-6 l-1.4,-4.6z"), lamp), "#ffd9a0", 0.8);

  g.save(); g.scale(s, s); g.lineJoin = "round";
  g.strokeStyle = CREAM; g.lineWidth = edge * 2; for (const [path] of parts) g.stroke(path);
  for (const [path, fill, more] of parts) {
    g.fillStyle = fill; g.fill(path); if (typeof more === "number" || more?.straw || more?.nib) { g.strokeStyle = INK; g.lineWidth = typeof more === "number" ? more : 0.9; g.stroke(path); }
    if (more?.straw) { g.save(); g.transform(more.straw.a, more.straw.b, more.straw.c, more.straw.d, more.straw.e, more.straw.f); g.save(); g.clip(HAT()); straw(g); g.restore(); g.restore(); }
    if (more?.coat) { const c = more.coat; g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke(path); g.lineWidth = 0.55; for (let i = 0; i < 6; i += 2) { g.beginPath(); g.moveTo(...c[i]); g.lineTo(...c[i + 1]); g.stroke(); } }
    if (more?.nib) { g.save(); const m = more.nib; g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.strokeStyle = INK; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -105); g.lineTo(0, -95); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(0, -94, 1, 0, TAU); g.fill(); g.restore(); }
    if (more?.flap) { g.save(); const m = more.flap; g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.strokeStyle = CREAM; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-10, 2); g.lineTo(0, 10); g.lineTo(10, 2); g.stroke(); g.fillStyle = "#c07a45"; g.beginPath(); g.arc(0, 10, 2, 0, TAU); g.fill(); g.restore(); }
    if (more?.shine) { g.strokeStyle = CREAM; g.lineWidth = 0.75; const [a, b, c2, d] = more.shine; for (const [q, r] of [[a, b], [c2, d]]) { g.beginPath(); g.moveTo(...q); g.lineTo(...r); g.stroke(); } }
  }
  g.restore();
  return { tip: [(foot[0] + px * 106) * s, (foot[1] + py * 106) * s], foot: [foot[0] * s, foot[1] * s], lamp: [(hook[0]) * s, (hook[1] + 9) * s], head: [head[0] * s, head[1] * s] };
}
