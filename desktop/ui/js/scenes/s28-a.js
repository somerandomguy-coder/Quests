// Level 28: the one who comes. Its body is a flat drawing. Neck, head and what grows on it have a real depth, so it can turn.
// Units: the height at the shoulder is 57. Feet stand on y = 0, up is minus, z comes towards you.
import { INK, CREAM, TAU, stroke } from "./ink.js";
import { lerp, clamp } from "./film.js";

/** A smooth curve through points. A third number makes a corner. */
export function smooth(pts, closed = true) {
  const p = new Path2D(), n = pts.length, at = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)], way = (i) => { if (at(i)[2]) return [0, 0]; const a = at(i - 1), b = at(i + 1); return [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6]; };
  p.moveTo(pts[0][0], pts[0][1]); for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i), b = at(i + 1), d = way(i), e = way(i + 1); p.bezierCurveTo(a[0] + d[0], a[1] + d[1], b[0] - e[0], b[1] - e[1], b[0], b[1]); } if (closed) p.closePath(); return p;
}
const BODY = smooth([[-13, -58], [-6, -56.6], [3, -55], [12, -55.4], [19.5, -57], [25.6, -55.6], [29.6, -51], [30.4, -44.6], [29, -38], [27.8, -32], [28.4, -28.6], [30.6, -25.2], [29.8, -19.6], [28.3, -11.4], [28.5, -7.4], [26.8, -3.8], [27.1, 0, 1], [22.2, 0, 1], [24, -4.4], [25.7, -8.6], [26.3, -15.6], [26, -22.6], [23.4, -28.4], [18, -34], [13.4, -38.6], [6, -37.6], [-3, -35.6], [-11, -34.6], [-15.6, -33], [-17.8, -28.4], [-18.9, -22.4], [-18.8, -19.2], [-19.5, -11.4], [-18.9, -7.4], [-19.9, -3.8], [-19.5, 0, 1], [-24.4, 0, 1], [-22.7, -4.4], [-21.7, -8.4], [-22, -15.6], [-22.9, -20.6], [-22.6, -26], [-23.8, -33], [-26.4, -39.4], [-27.2, -45.6], [-23, -53]]);
const FORE = smooth([[-17, -38], [-20.6, -31], [-25, -23.4], [-25.8, -19.6], [-27.9, -11.6], [-28, -7.8], [-29.6, -4.2], [-29.2, -1, 1], [-33.9, -1, 1], [-31.8, -5.4], [-30.4, -9.2], [-29, -16.4], [-29.3, -20.8], [-27.6, -27], [-26.6, -38]]), HIND = smooth([[26, -42], [23, -34], [20.6, -28.6], [22, -24.6], [20.6, -18.6], [18.5, -11], [18.6, -7.4], [16.6, -3.8], [16.8, -0.9, 1], [12, -0.9, 1], [13.8, -5.2], [15.7, -8.8], [16.9, -15.6], [16.8, -22], [14, -28], [9.6, -35], [13, -46]]);
const HOOVES = ["M22 .4 L23.5 -3.4 C24.8 -2.6 26 -2.5 27.2 -2.9 L27.4 .4Z", "M-24.6 .4 L-23.1 -3.4 C-21.8 -2.6 -20.8 -2.5 -19.6 -2.9 L-19.3 .4Z"].map((d) => new Path2D(d)), FAR = ["M-34.1 -.6 L-32.5 -4.4 C-31.2 -3.5 -30.2 -3.4 -29.1 -3.8 L-28.9 -.6Z", "M11.8 -.5 L13.3 -4.2 C14.6 -3.3 15.8 -3.2 16.8 -3.6 L17 -.5Z"].map((d) => new Path2D(d));
const TAIL = smooth([[25.6, -56, 1], [29.4, -55], [32.2, -51], [32.4, -46, 1], [30, -47.6], [28, -50.6]]);

// ---------- Turning in space ----------
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** Where the head looks: forward, up and to the side. `yaw` 0 looks at you, a quarter turn looks to the left. `pitch` is how far the nose points down. */
function axes(yaw, pitch, roll = 0) {
  const s = Math.sin(yaw), c = Math.cos(yaw), P = Math.sin(pitch), Q = Math.cos(pitch), F = [-s * Q, P, c * Q], U0 = [-s * P, -Q, c * P], S0 = [c, 0, s], r = Math.sin(roll), q = Math.cos(roll);
  return { F, U: add(mul(U0, q), S0, r), S: add(mul(S0, q), U0, -r) };
}
/** Half as wide and half as tall, and how far above its axis, from the back of the head to the nose. */
export const GAZE = 0.98;
const SKULL = [[0, 3.2, 3.6, -0.4], [0.08, 4.6, 5.1, 0], [0.2, 5.1, 5.7, 0.3], [0.34, 4.95, 5.5, 0.2], [0.48, 4.1, 4.7, -0.1], [0.62, 3.1, 3.7, -0.5], [0.76, 2.55, 3.05, -0.8], [0.88, 2.5, 2.9, -1], [0.96, 2.2, 2.45, -1.1], [1, 1.5, 1.7, -1.1]], LONG = 21;
const skull = (s) => { let i = 0; while (i < SKULL.length - 2 && s > SKULL[i + 1][0]) i++; const a = SKULL[i], b = SKULL[i + 1], q = clamp((s - a[0]) / (b[0] - a[0])), v = q * q * (3 - 2 * q) * 0.5 + q * 0.5; return [lerp(a[1], b[1], v), lerp(a[2], b[2], v), lerp(a[3], b[3], v)]; };

// The right antler seen from the front, as on the hero's own head: the beam, and four points that grow from it. Same numbers as in hero/gear-e.js, so that one can become the other.
const BEAM = [70, -22, 84, -128, 206, -168, 154, -298], TINES = [[0.26, [22, -14, 58, -14, 78, -62], 9], [0.46, [-8, -36, -34, -66, -28, -108], 9.5], [0.62, [30, -10, 56, -32, 58, -80], 9.5], [0.8, [-14, -20, -38, -40, -40, -78], 8]], DEPTH = [58, 40, 52, 22];
const cubic = ([a, b, c, d, e, f, g, h]) => (u) => { const v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u; return [a * A + c * B + e * C + g * D, b * A + d * B + f * C + h * D]; };
const back = (u) => -74 * Math.sin(u * 2.5) + 46 * u * u; // it sweeps to the back first, then forward
/** Both of them as lists of points [x, y, z] with their widths. `m` 0: close together, as they grow on its head. 1: as wide apart as on the hero's. */
export function antlers(m = 0) {
  const beam = cubic(BEAM), N = 16, out = [], near = (x) => x - 46 * (1 - m) * (1 - clamp((x - 60) / 190) * 0.2);
  for (const side of [1, -1]) {
    const pts = (f, w, z, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, [x, y] = f(u); return [near(x) * side, y + 22, z(u), (w * (1 - u) ** 0.55 + 0.8) * lerp(0.8, 1, m)]; });
    const branches = [pts(beam, 14, back, N)]; TINES.forEach(([u, [a, b, c, d, e, f], w], i) => { const [x, y] = beam(u); branches.push(pts(cubic([x, y, x + a, y + b, x + c, y + d, x + e, y + f]), w, (v) => back(u) + DEPTH[i] * v * (1.6 - v * 0.6), 9)); });
    out.push({ side, branches });
  }
  return out;
}

/** How it stands at the beginning, and when it looks at you. */
export const LOW = { base: [-20, -49, 0], head: [-45, -64, 1], yaw: 1.5, pitch: 0.62, roll: 0, ears: 0.1, m: 0, grow: 0.165, tilt: 0.2 };
export const HIGH = { base: [-19, -49, 0], head: [-27, -80, 8], yaw: 0, pitch: GAZE, roll: 0, ears: 0, m: 0, grow: 0.165, tilt: 0 };

/** Everything that turns, as outlines on the paper. */
export function shapes(p) {
  const H = axes(p.yaw, p.pitch, p.roll), A = axes(p.yaw, p.pitch - GAZE + p.tilt, p.roll), L = LONG, at = (s) => { const [a, b, c] = skull(s); return { a, b, o: add(add(p.head, H.F, L * (s - 0.16)), H.U, c) }; };
  const on = (s, phi, k = 1) => { const { a, b, o } = at(s); return add(add(o, H.S, a * k * Math.cos(phi)), H.U, b * k * Math.sin(phi)); };
  /** How much this spot of the head looks at you. */
  const faces = (s, phi) => { const { a, b } = at(s), x = Math.cos(phi) / a, y = Math.sin(phi) / b, l = Math.hypot(x, y), slant = s > 0.3 ? 0.1 : -0.1; return (H.S[2] * x + H.U[2] * y) / l + H.F[2] * slant; };
  const head = new Path2D(), ring = new Path2D(); ring.arc(0, 0, 1, 0, TAU);
  // Sections, and what lies between them: seen from the side each of them is only a line.
  { const fx = H.F[0], fy = H.F[1], l = Math.hypot(fx, fy) || 1, nx = -fy / l, ny = fx / l; let was = null;
    for (let i = 0; i <= 30; i++) { const { a, b, o } = at(i / 30), e = Math.hypot((H.S[0] * nx + H.S[1] * ny) * a, (H.U[0] * nx + H.U[1] * ny) * b), L = [o[0] + nx * e, o[1] + ny * e], R = [o[0] - nx * e, o[1] - ny * e]; head.addPath(ring, new DOMMatrix([H.S[0] * a, H.S[1] * a, H.U[0] * b, H.U[1] * b, o[0], o[1]])); if (was) { const c = [was[0], L, R, was[1]]; let area = 0; for (let j = 0; j < 4; j++) area += c[j][0] * c[(j + 1) % 4][1] - c[(j + 1) % 4][0] * c[j][1]; const turn = (H.S[0] * H.U[1] - H.S[1] * H.U[0]) > 0 ? 1 : -1; if (area * turn < 0) c.reverse(); head.moveTo(...c[0]); for (const q of c.slice(1)) head.lineTo(...q); head.closePath(); } was = [L, R]; } }
  // The neck: a soft tube from the shoulders to the back of the head.
  const to = add(add(p.head, H.F, -1.2), H.U, -2.6), B = p.base, C1 = [B[0] - 7, B[1] - 12, B[2] + 1], C2 = add(add(to, H.F, -5), [3, 8, -1]), neck = [], round = (v) => 10.2 * (1 - v) ** 1.5 + 4.7 + Math.sin(v * Math.PI) * 0.6;
  for (let i = 0; i <= 22; i++) { const v = i / 22, q = 1 - v; neck.push([0, 1, 2].map((j) => q ** 3 * B[j] + 3 * q * q * v * C1[j] + 3 * q * v * v * C2[j] + v ** 3 * to[j])); }
  const tube = (pts, r) => {
    const path = new Path2D(), L = [], R = []; let nx = 0, ny = 1;
    pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 0.02) { nx = -dy / l; ny = dx / l; } const w = r(i); L.push([q[0] + nx * w, q[1] + ny * w]); R.push([q[0] - nx * w, q[1] - ny * w]); });
    // One piece after another, all turning the same way, so that nothing cuts a hole where it bends over itself.
    for (let i = 0; i < pts.length; i++) { const w = r(i); path.moveTo(pts[i][0] + w, pts[i][1]); path.arc(pts[i][0], pts[i][1], w, 0, TAU); if (!i) continue; const c = [L[i - 1], L[i], R[i], R[i - 1]]; let area = 0; for (let j = 0; j < 4; j++) { const a = c[j], b = c[(j + 1) % 4]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) c.reverse(); path.moveTo(...c[0]); for (const q of c.slice(1)) path.lineTo(...q); path.closePath(); }
    return { path, L, R };
  };
  const throat = tube(neck, (i) => round(i / 22));
  for (const [side, all] of [[throat.L, 1], [throat.R, 0.55]]) for (let i = 3; i < 19; i += 2) { const a = side[i], b = side[i + 2], c = neck[i], out = [a[0] - c[0], a[1] - c[1]], l = Math.hypot(...out) || 1, k = all * (1 + 0.5 * Math.sin(i * 2.3)) * 1.5, tip = [a[0] + (a[0] - b[0]) * 0.5 + (out[0] / l) * k, a[1] + (a[1] - b[1]) * 0.5 + (out[1] / l) * k], t = [b, tip, c]; let area = 0; for (let j = 0; j < 3; j++) area += t[j][0] * t[(j + 1) % 3][1] - t[(j + 1) % 3][0] * t[j][1]; if (area < 0) t.reverse(); throat.path.moveTo(...t[0]); throat.path.lineTo(...t[1]); throat.path.lineTo(...t[2]); throat.path.closePath(); }
  // Ears: a leaf each, and the dark inside of it.
  const ears = [1, -1].map((side) => {
    const o = on(0.1, side > 0 ? 0.5 : Math.PI - 0.5, 0.86), E = add(add(mul(H.S, side * (0.93 - p.ears * 0.5)), H.U, 0.34 + p.ears * 0.5), H.F, -0.24 + p.ears * 0.2), W = add(mul(H.F, 0.55), H.U, -0.72), n = 12, leaf = (k0, k1, w) => { const a = [], b = []; for (let i = 0; i <= n; i++) { const v = i / n, c = add(o, E, 13.2 * lerp(k0, k1, v)), q = w * 3 * Math.sin(Math.PI * (0.13 + 0.87 * v ** 0.85)); a.push(add(c, W, q * 0.75)); b.unshift(add(c, W, -q)); } const all = [...a, ...b.slice(1)].map(([x, y]) => [x, y]); all[n][2] = 1; return smooth(all); };
    return { z: o[2] + E[2] * 6, path: leaf(0, 1, 1), inside: leaf(0.16, 0.86, 0.5), faces: E[2] + 0.3 };
  });
  // Antlers stand on the top of the head.
  const burr = (h) => { const [c, d] = [h.lines[0].q[0], h.lines[0].q[2]], l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, ux = (d[0] - c[0]) / l, uy = (d[1] - c[1]) / l, p = new Path2D(); for (let i = -2; i <= 2; i++) { const x = c[0] + ux * (0.7 - Math.abs(i) * 0.12) - uy * i * 0.92, y = c[1] + uy * (0.7 - Math.abs(i) * 0.12) + ux * i * 0.92; p.moveTo(x + 0.66, y); p.arc(x, y, 0.66, 0, TAU); } return p; };
  const foot = add(add(at(0.13).o, H.U, 4.2), H.F, 0), k = p.grow, horns = antlers(p.m).map(({ side, branches }) => { const lines = branches.map((b) => { const q = b.map(([x, y, z]) => add(add(add(foot, A.S, x * k), A.U, -y * k), A.F, z * k)); return { q, w: b.map((v) => v[3] * k), ...tube(q, (i) => b[i][3] * k) }; }), path = new Path2D(); for (const l of lines) path.addPath(l.path); return { side, lines, path, z: foot[2] + A.S[2] * side * 10 }; }); for (const h of horns) h.burr = burr(h);
  return { H, A, on, at, faces, head, neck, throat, round, ears, horns, foot };
}

/** All of it in one piece, for the line that runs around it. */
export function whole(g, p) { const S = shapes(p); g.fillStyle = "#000"; for (const path of [HIND, FORE, TAIL, BODY, S.throat.path, ...S.ears.map((e) => e.path), ...S.horns.map((h) => h.path), S.head]) g.fill(path); return S; }

/** Draws it. `ink` is how much of the inner drawing is there, `far` the colour of what stands in its own shade. */
export function hart(g, p, { ink = 1, edge = 0.85, paper = CREAM, far = "#d5d3cb", time = 0, body = true, lids = 0, head = true } = {}) {
  const S = shapes(p), { H } = S; g.lineJoin = g.lineCap = "round";
  const solid = (path, fill = paper, w = edge) => { g.strokeStyle = INK; g.lineWidth = w * 2; g.stroke(path); g.fillStyle = fill; g.fill(path); }, within = (path, draw) => { g.save(); g.clip(path); draw(); g.restore(); };
  if (body) {
    for (const [leg, hoof] of [[HIND, FAR[1]], [FORE, FAR[0]]]) { solid(leg, far); if (ink > 0) { g.globalAlpha = ink; within(leg, () => { g.fillStyle = INK; g.fill(hoof); }); g.globalAlpha = 1; } }
    solid(TAIL); g.strokeStyle = INK; g.lineWidth = edge * 2; g.stroke(S.throat.path); g.stroke(BODY); g.fillStyle = paper; g.fill(BODY);
    if (ink > 0) { g.globalAlpha = ink; within(BODY, () => coat(g, HOOVES)); g.globalAlpha = 1; }
  }
  if (!head) return S;
  if (!body) solid(S.throat.path); else { g.fillStyle = paper; g.fill(S.throat.path); }
  if (ink > 0) { g.globalAlpha = ink; fur(g, S); g.globalAlpha = 1; }
  const ear = (e) => { solid(e.path); if (ink > 0 && e.faces > 0) { g.globalAlpha = ink * clamp(e.faces * 3); g.fillStyle = INK; g.fill(e.inside); g.globalAlpha = 1; } }, horn = (h) => { solid(h.path); if (ink > 0) { g.globalAlpha = ink; bark(g, h); g.globalAlpha = 1; } solid(h.burr, paper, edge * 0.8); }, mid = S.foot[2] + 2.5;
  const all = [...S.ears.map((e) => [e.z, () => ear(e)]), ...S.horns.map((h) => [h.z, () => horn(h)])].sort((a, b) => a[0] - b[0]);
  for (const [z, draw] of all) if (z <= mid) draw();
  solid(S.head); if (ink > 0) { g.globalAlpha = ink; within(S.head, () => face(g, S, { lids, time })); g.globalAlpha = 1; }
  for (const [z, draw] of all) if (z > mid) draw();
  return S;
}

// ---------- Ink ----------
/** The body: a few long strokes that say where the light ends. */
function coat(g, hooves) {
  g.fillStyle = INK; for (const h of hooves) g.fill(h);
  const s = (...v) => stroke(g, ...v);
  // Belly, flank and thigh, the shoulder, and short hair along the back.
  for (let i = 0; i < 15; i++) { const u = i / 14, x = lerp(-13, 12, u), y = -33 - Math.sin(u * 3.1) * 0.2 - (u > 0.8 ? (u - 0.8) * 12 : 0); s(x, y + 1.4, x + 2.6, y - 3.4 - Math.sin(u * 9) * 1.1, 0.62, INK, 0.4); }
  for (const [x0, y0, x1, y1, w, b] of [[12.6, -37, 19, -49, 0.7, -2.4], [14.8, -36, 21, -46, 0.6, -2], [17.4, -34.4, 23, -42.6, 0.55, -1.6], [30.8, -46, 27.2, -33, 0.6, 1.6], [31.2, -40, 28.6, -31, 0.55, 1], [29.4, -50, 26.6, -41, 0.45, 1.4]]) s(x0, y0, x1, y1, w, INK, b);
  for (const [x0, y0, x1, y1, w, b] of [[-15, -33, -10.6, -46, 0.7, 2.4], [-17, -33, -13.6, -43, 0.55, 1.8], [-27.6, -45, -24.6, -34, 0.6, -1.4], [-26, -40, -23.6, -31, 0.5, -0.8]]) s(x0, y0, x1, y1, w, INK, b);
  for (let i = 0; i < 9; i++) { const x = lerp(-9, 25, i / 8); s(x, -56.6 + Math.sin(i * 0.9) * 0.4, x + 3.6, -53.6 + Math.sin(i * 1.7) * 0.5, 0.4, INK, 0.5); }
  // Legs: a shade along the back of each, and the joints.
  for (const [x0, y0, x1, y1, w, b] of [[31.6, -21, 30, -7, 0.5, 0.2], [28.9, -22, 31.6, -24, 0.45, 0.3], [-19.7, -18, -19.9, -7, 0.45, 0.1], [-23, -19.4, -20.4, -18.6, 0.4, 0.4]]) s(x0, y0, x1, y1, w, INK, b);
}
/** Long hair on the neck, only where it turns away from you. */
function fur(g, S) {
  const { neck, throat, round } = S, n = neck.length - 1;
  g.save(); g.clip(throat.path);
  for (const [side, rows] of [[1, 3], [-1, 2]]) for (let r = 0; r < rows; r++) for (let i = 1 + r; i < n - 2; i += 2) {
    const v = i / n, a = neck[i], b = neck[Math.min(n, i + 3)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * side, ny = (dx / l) * side, w = round(v), e = w * (0.98 - r * 0.27 - (i % 4 ? 0.06 : 0)), f = w * (0.8 - r * 0.27);
    stroke(g, b[0] + nx * f, b[1] + ny * f, a[0] + nx * e, a[1] + ny * e, 0.62 - r * 0.13, INK, side * 0.7);
  }
  g.restore();
}
/** Shade along one edge, as on the hero's own. */
function bark(g, h) {
  g.save(); g.clip(h.path);
  for (const [j, l] of h.lines.entries()) { const n = l.q.length - 1, count = j ? 4 : 11; for (let i = 0; i < count; i++) { const u = (0.06 + (i / count) * 0.74) * n, a = Math.floor(u), q = l.q[a], r = l.q[Math.min(n, a + 1)], e = l.q[Math.min(n, a + (j ? 1 : 1))], dx = r[0] - q[0], dy = r[1] - q[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, side = nx * 0.5 + ny > 0 ? 1 : -1, w = l.w[a]; stroke(g, q[0] + nx * w * side * 1.1, q[1] + ny * w * side * 1.1, e[0] + nx * w * side * 0.05, e[1] + ny * w * side * 0.05, Math.min(0.5, w * 0.42), INK, 0); } }
  g.restore();
}
function face(g, S, { lids, time }) {
  const { on, faces, H } = S, patch = (pts) => { const p = new Path2D(); pts.forEach(([s, f], i) => { const q = on(s, f, 1); i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]); }); p.closePath(); return p; }, seen = (s, f, a = 0, b = 0.3) => clamp((faces(s, f) - a) / (b - a)), base = g.globalAlpha;
  const line = (s0, f0, s1, f1, w, bend = 0) => { const v = seen((s0 + s1) / 2, (f0 + f1) / 2); if (v <= 0) return; const a = on(s0, f0), b = on(s1, f1); stroke(g, a[0], a[1], b[0], b[1], w * v, INK, bend); };
  // Hair between the antlers, and down the forehead.
  for (let i = 0; i < 7; i++) { const f = Math.PI / 2 + (i - 3) * 0.3; line(0.06, f, 0.25 - Math.abs(i - 3) * 0.022, Math.PI / 2 + (i - 3) * 0.2, 0.6); }
  // Both sides of the nose, and the cheeks.
  for (const m of [1, -1]) { const f = (v) => (m > 0 ? v : Math.PI - v);
    line(0.4, f(0.95), 0.84, f(1.08), 0.42, m * 0.3); for (let i = 0; i < 5; i++) line(0.42 + i * 0.075, f(0.12), 0.5 + i * 0.075, f(0.62 - i * 0.03), 0.5 - i * 0.03); for (let i = 0; i < 4; i++) line(0.12 + i * 0.07, f(-0.5), 0.2 + i * 0.07, f(0.02), 0.5);
    line(0.995, f(-0.15), 0.8, f(-0.22), 0.5, m * 0.3); }
  // Nose.
  const nose = [], N = 12; for (let i = 0; i <= N; i++) { const q = i / N; nose.push([0.925 - Math.sin(q * Math.PI) * 0.035, lerp(0.25, Math.PI - 0.25, q)]); } for (let i = 0; i <= N; i++) { const q = 1 - i / N; nose.push([1, lerp(-0.5, Math.PI + 0.5, q)]); } g.globalAlpha = base; g.fillStyle = INK; g.fill(patch(nose));
  { const tip = new Path2D(), { o, a, b } = S.at(1); tip.ellipse(0, 0, 1, 1, 0, 0, TAU); const q = new Path2D(); q.addPath(tip, new DOMMatrix([H.S[0] * a, H.S[1] * a, H.U[0] * b, H.U[1] * b, o[0], o[1]])); g.fill(q); }
  for (const m of [1, -1]) { const q = on(0.965, m > 0 ? 1.0 : Math.PI - 1.0); g.globalAlpha = base * seen(0.965, m > 0 ? 1 : Math.PI - 1); g.fillStyle = "#8d939a"; g.beginPath(); g.ellipse(q[0], q[1], 0.42, 0.26, -m * 0.5, 0, TAU); g.fill(); }
  // Eyes: dark almonds with one light in each.
  for (const m of [1, -1]) {
    const f = (v) => (m > 0 ? v : Math.PI - v), v = seen(0.34, f(0.5), -0.05, 0.25); if (v <= 0) continue; const top = [], low = [], open = 1 - lids;
    for (let i = 0; i <= 10; i++) { const q = i / 10, s = lerp(0.225, 0.43, q), a = Math.sin(q * Math.PI) ** 0.8; top.push([s, f(0.7 + a * 0.36 * open - q * 0.16)]); low.unshift([s, f(0.7 - a * 0.4 * open - q * 0.16)]); }
    g.globalAlpha = base * v; const eye = patch([...top, ...low]); g.strokeStyle = INK; g.lineWidth = 0.55; g.stroke(eye); g.fillStyle = INK; g.fill(eye); if (open > 0.4) { const q = on(0.285, f(0.8)); g.fillStyle = "#fffdf6"; g.beginPath(); g.arc(q[0], q[1], 0.62, 0, TAU); g.fill(); const r = on(0.375, f(0.5)); g.globalAlpha = base * v * 0.55; g.beginPath(); g.arc(r[0], r[1], 0.34, 0, TAU); g.fill(); g.globalAlpha = base * v; }
    line(0.17, f(0.86), 0.36, f(1.18), 0.55, -m * 0.6); line(0.45, f(0.42), 0.53, f(0.62), 0.42);
  }
  g.globalAlpha = base;
}
/** From one way of standing to another. */
export const between = (a, b, v) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((x, i) => lerp(x, b[n][i], v)) : lerp(a[n], b[n], v)]));
