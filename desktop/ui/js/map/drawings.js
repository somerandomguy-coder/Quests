// What each finished quest draws. One kind of place per roadmap, three sizes, and never the same drawing twice.
// The engraver shaded the right side of everything, as on every old map. y goes down; the foot is at y = 0.
import { Plate, lerp, clamp, mix, noise2, curve } from "./ink.js";

// ---------- Mountains and hills ----------

/** Where a line that only goes down is, at a given height. */
function xAt(pts, y) {
  if (y <= pts[0][1]) return pts[0][0];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][1]) return lerp(pts[i - 1][0], pts[i][0], (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1] || 1));
  return pts[pts.length - 1][0];
}

/** A slope from the peak to the foot, made of uneven drops and ledges. */
function flank(r, peak, foot, rough, knots) {
  const n = r.int(6, 9) + knots, dx = [], dy = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), ledge = t > 0.2 && r() < 0.34 * rough;
    dx.push((0.78 + 0.6 * t) * r.in(1 - 0.5 * rough, 1 + 0.6 * rough) * (ledge ? 1.7 : 1));
    dy.push((1.25 - 0.62 * t) * r.in(1 - 0.5 * rough, 1 + 0.5 * rough) * (ledge ? 0.25 : 1));
  }
  const sx = dx.reduce((a, b) => a + b), sy = dy.reduce((a, b) => a + b), pts = [peak];
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) pts.push([lerp(peak[0], foot[0], (x += dx[i]) / sx), lerp(peak[1], foot[1], (y += dy[i]) / sy)]);
  return pts;
}

function mountain(p, cx, base, w, h, { rough = 0.7, dense = 1, knots = 0 } = {}) {
  const r = p.r, peak = [cx + w * r.in(-0.13, 0.1), base - h];
  const left = flank(r, peak, [cx - w / 2, base], rough, knots), right = flank(r, peak, [cx + w / 2, base + r.in(-2, 2)], rough, knots);
  // The ridge comes down towards us and turns a few times. It splits the lit side from the shaded side.
  const n = r.int(4, 6) + Math.round(knots * 0.7), ridge = [peak], drift = w * r.in(0.0, 0.14);
  let side = r() < 0.5 ? -1 : 1;
  for (let i = 1; i <= n; i++) {
    const t = i / n, y = lerp(peak[1], base - h * r.in(0.02, 0.12), Math.pow(t, 0.95));
    ridge.push([peak[0] + drift * t + side * Math.min(13, w * r.in(0.02, 0.06)) * (1 - 0.4 * t), y]);
    side = r() < 0.8 ? -side : side;
  }
  for (const q of ridge.slice(1)) q[0] = clamp(q[0], lerp(xAt(left, q[1]), xAt(right, q[1]), 0.3), lerp(xAt(left, q[1]), xAt(right, q[1]), 0.68));
  const foot = [[cx + w * 0.3, base + 3], [cx, base + 5], [cx - w * 0.3, base + 3]];
  p.paper([...[...left].reverse(), ...right, ...foot]);
  p.paper([...ridge, [lerp(ridge[n][0], cx + w / 2, 0.45), base], ...[...right].reverse()], 0.5);
  p.line([...left].reverse(), 1.9, { from: 0.25, to: 0.9, wobble: 0.5 });
  p.line(right, 2.3, { from: 0.95, to: 0.2, wobble: 0.5 });
  p.line(ridge.slice(0, r.int(Math.max(3, n - 1), n + 1)), 1.4, { from: 0.9, to: 0.12, wobble: 0.6 });
  // Shade: strokes that leave the ridge and run downhill side by side, longer and shorter in waves.
  const low = ridge[n][1], lean = ((w / 2) / h) * r.in(0.34, 0.5), wave = r() * 9, tall = Math.min(1, 90 / h);
  const run = (x0, y0, len, width, dark = 1) => {
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const dy = (len * k) / 6, y = y0 + dy, x = x0 + lean * dy * (0.72 + 0.4 * (dy / h) + 0.28 * (k / 6));
      if (y > base - 1 || x > xAt(right, y) - 1.2) break;
      pts.push([x, y]);
    }
    if (pts.length > 1) p.line(pts, width, { from: 0.8, to: 0.08, wobble: 0.35, dark });
  };
  for (let y = peak[1] + h * 0.03; y < low; ) {
    const t = (y - peak[1]) / h, room = xAt(right, y) - xAt(ridge, y), long = 0.62 + 0.38 * Math.sin(wave + (y / 26) * (0.6 + tall)) + r.in(-0.14, 0.14);
    run(xAt(ridge, y) + 0.8, y, Math.max(6, (h * 0.42 * tall + room * 0.7) * long * (1.12 - 0.5 * t)), r.in(1.15, 1.75) * (1.05 - 0.3 * t));
    y += (r.in(1.9, 3.2) + 1.6 * t) / dense;
  }
  // A second layer further out, so the shade thins towards the light.
  for (let i = Math.round((h / 4.2) * dense); i > 0; i--) {
    const t = Math.pow(r.in(0.02, 0.86), 0.8), y = peak[1] + h * t, x0 = xAt(ridge, y), x1 = xAt(right, y), u = Math.pow(r(), 1.5) * 0.85 + 0.08;
    run(lerp(x0, x1, u), y, Math.min(60, h * 0.3) * r.in(0.35, 1), r.in(0.9, 1.35), 0.92);
  }
  // Side spurs in the shade, each with its own few strokes.
  for (let i = h > 260 ? 5 : h > 46 && r() < 0.75 ? 1 : 0; i > 0; i--) {
    const t = r.in(0.24, 0.62), y0 = peak[1] + h * t, x0 = lerp(xAt(ridge, y0), xAt(right, y0), r.in(0.3, 0.6)), step = Math.min(18, h * 0.085), pts = [[x0, y0]];
    for (let k = 1; k <= 4; k++) pts.push([x0 + step * 0.42 * k + r.in(-2, 2), y0 + step * k]);
    p.line(pts, 1.8, { from: 0.7, to: 0.1 });
    for (let k = 0; k < 4; k++) p.line([mix(pts[k], pts[k + 1], 0.3), [pts[k][0] + r.in(5, 9), pts[k][1] + r.in(9, 15)]], 1.4, { from: 0.8, to: 0.05 });
  }
  // The lit side only gets a few quiet marks, in small groups.
  for (let i = r.int(2, 4) + Math.round(h / 60); i > 0; i--) {
    const y0 = base - h * r.in(0.12, h > 260 ? 0.8 : 0.5), x0 = lerp(xAt(left, y0), xAt(ridge, y0), r.in(0.3, 0.8)), len = Math.min(26, h * r.in(0.1, 0.17)), way = ((w / 2) / h) * 0.75;
    for (let k = h > 260 ? r.int(2, 4) : 1; k > 0; k--) p.line([[x0 + k * 5, y0 + k * 3], [x0 + k * 5 - way * len * 0.45, y0 + k * 3 + len * 0.5], [x0 + k * 5 - way * len, y0 + k * 3 + len]], 1.2, { from: 0.5, to: 0.08, dark: 0.85 });
  }
}

function hill(p, cx, base, w, h) {
  const r = p.r, top = r.in(-0.1, 0.08) * w, pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, a = t * 2 - 1, lift = Math.pow(Math.cos((a * Math.PI) / 2), 0.85);
    pts.push([cx + (a * w) / 2 + top * lift, base - h * lift + noise2(t * 4, cx, 3) * h * 0.09 * lift]);
  }
  p.paper([...pts, [cx, base + 4]]);
  p.paper([...pts.slice(7), [cx + w * 0.2, base]], 0.4);
  p.line(pts, 1.8, { from: 0.15, to: 0.35, wobble: 0.5, soft: true });
  // Curved strokes that hug the round shape on its shaded side.
  for (let i = 0; i < Math.round(w / 4.2); i++) {
    const t = 0.52 + (0.44 * i) / Math.round(w / 4.2), k = t * 14, a = mix(pts[Math.floor(k)], pts[Math.min(14, Math.floor(k) + 1)], k % 1), len = (base - a[1]) * r.in(0.35, 0.7);
    p.line([[a[0] - 0.5, a[1] + 1.5], [a[0] + 1 + (t - 0.5) * 6, a[1] + len * 0.5], [a[0] + 1 + (t - 0.5) * 7, a[1] + len]], r.in(0.95, 1.35), { from: 0.8, to: 0.06, wobble: 0.3 });
  }
  if (r() < 0.6) p.line([[cx - w * 0.22, base - h * 0.35], [cx - w * 0.27, base - h * 0.12]], 1.1, { to: 0.1, dark: 0.8 });
}

function ridges(p, size) {
  const r = p.r, list = [];
  if (size === 1) for (let i = 0, n = r.int(3, 4), x = -34; i < n; i++, x += r.in(20, 30)) list.push({ x, y: r.in(-14, 0), w: r.in(38, 58), h: r.in(15, 25), round: true });
  else {
    const big = size === 3, n = big ? r.int(5, 6) : r.int(3, 4), spread = big ? 76 : 50, main = r.int(1, n - 2);
    for (let i = 0; i < n; i++) {
      const lead = i === main;
      list.push({ x: lerp(-spread, spread, i / (n - 1)) + r.in(-7, 7), y: lead ? r.in(-14, -8) : r.in(-24, 0), w: (big ? r.in(48, 72) : r.in(42, 62)) * (lead ? 1.3 : 1), h: (big ? r.in(38, 60) : r.in(28, 44)) * (lead ? 1.5 : 1) });
    }
    for (let i = r.int(1, big ? 3 : 2); i > 0; i--) list.push({ x: r.in(-spread, spread), y: r.in(2, 9), w: r.in(26, 40), h: r.in(9, 15), round: true });
  }
  for (const m of list.sort((a, b) => a.y - b.y)) m.round ? hill(p, m.x, m.y, m.w, m.h) : mountain(p, m.x, m.y, m.w, m.h, { rough: r.in(0.5, 1), dense: size === 3 ? 0.95 : 0.8 });
}

// ---------- Trees ----------

function leafy(p, x, y, s) {
  const r = p.r, n = r.int(6, 8), rx = s * r.in(0.42, 0.5), ry = s * r.in(0.4, 0.5), cy = y - s * 0.28 - ry, rim = [], start = r() * 6;
  for (let i = 0; i < n; i++) {
    const a = start + (i / n) * 6.283, b = start + ((i + 1) / n) * 6.283;
    for (let k = 0; k < 5; k++) {
      const t = k / 5, q = lerp(a, b, t), out = 1 + 0.17 * Math.sin(t * Math.PI);
      rim.push([x + Math.cos(q) * rx * out, cy + Math.sin(q) * ry * out * (Math.sin(q) > 0 ? 0.85 : 1)]);
    }
  }
  p.line([[x - s * 0.05, cy + ry * 0.6], [x - s * 0.06, y]], 1.4, { from: 0.8, to: 0.6, wobble: 0.2 });
  p.line([[x + s * 0.06, cy + ry * 0.6], [x + s * 0.08, y]], 1.7, { from: 0.8, to: 0.6, wobble: 0.2 });
  p.paper(rim, 0.3);
  const shade = Array.from({ length: 13 }, (_, i) => -0.95 + (i / 12) * 3.1), at2 = (a, d) => [x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d];
  p.paper([...shade.map((a) => at2(a, 1.04)), ...shade.reverse().map((a) => { const q = at2(a, 0.98); return [q[0] - rx * 0.36, q[1] - ry * 0.42]; })], 0.8);
  const at = rim.findIndex(([px, py], i) => i > 3 && px < x && py > cy);
  p.line([...rim.slice(at), ...rim.slice(0, at)], 1.35, { from: 0.6, to: 0.4, wobble: 0.15 });
  for (let i = 0; i < 3; i++) {
    const a = r.in(-0.5, 1.5), d = r.in(0.35, 0.8);
    const c = [x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d], q = s * 0.09;
    p.line([[c[0] - q, c[1] + q * 0.2], [c[0], c[1] + q], [c[0] + q, c[1]]], 1.3, { soft: true, wobble: 0.1, dark: 0.9 });
  }
}

function conifer(p, x, y, s) {
  const r = p.r, h = s * r.in(1.15, 1.45), w = s * r.in(0.42, 0.54), n = r.int(4, 5), left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, yy = y - h + h * 0.88 * t, ww = (w / 2) * (0.12 + 0.88 * t);
    if (i) left.push([x - ww * r.in(0.95, 1.15), yy + s * 0.03]), right.push([x + ww * r.in(0.95, 1.15), yy + s * 0.03]);
    if (i < n) left.push([x - ww * 0.55, yy - s * 0.01]), right.push([x + ww * 0.55, yy - s * 0.01]);
  }
  p.line([[x, y - h * 0.15], [x, y]], 2, { from: 1, to: 0.7, wobble: 0.1 });
  p.paper([[x, y - h - s * 0.08], ...right, ...[...left].reverse()], 0.3);
  p.paper([[x, y - h], ...right, [x + w * 0.05, y - h * 0.12]], 0.85);
  p.line([[x, y - h - s * 0.08], ...left], 1.4, { from: 0.5, to: 0.5, wobble: 0.15 });
  p.line([[x, y - h - s * 0.08], ...right], 1.8, { from: 0.5, to: 0.6, wobble: 0.15 });
  for (let i = 1; i < n * 2; i++) {
    const t = i / (n * 2), yy = y - h + h * 0.85 * t;
    p.line([[x + w * 0.03, yy], [x + (w / 2) * t * 0.85, yy + s * 0.08]], 1.4, { from: 0.8, to: 0.3, wobble: 0.1 });
  }
}

function forest(p, size) {
  const r = p.r, n = [9, 19, 34][size - 1], rx = [32, 48, 68][size - 1], ry = [13, 20, 28][size - 1], sharp = r() < 0.4, trees = [];
  for (let tries = 0; trees.length < n && tries < 400; tries++) {
    const a = r() * 6.283, d = Math.sqrt(r()), t = [Math.cos(a) * d * rx, Math.sin(a) * d * ry - ry];
    if (trees.every((o) => Math.hypot((o[0] - t[0]) / 1.4, o[1] - t[1]) > 7.2)) trees.push(t);
  }
  for (const [x, y] of trees.sort((a, b) => a[1] - b[1])) {
    const s = r.in(14.5, 19.5);
    (sharp ? r() < 0.88 : r() < 0.08) ? conifer(p, x, y, s) : leafy(p, x, y, s);
  }
  // Loose ground marks to the south-east tie the trees to the land.
  for (let i = 0; i < 2 + size * 2; i++) {
    const x = r.in(-rx * 0.6, rx * 1.1), y = r.in(1, 7);
    p.line([[x, y], [x + r.in(6, 13), y + r.in(-0.6, 0.6)]], 1.1, { to: 0.1, dark: 0.75 });
  }
}

// ---------- Buildings ----------

/** A small house seen from a little above: a gable end on the left, the long roof on the right. */
function house(p, x, y, s, { roof = 1, chimney = p.r() < 0.35 } = {}) {
  const r = p.r, g = s * r.in(0.5, 0.62), l = s * r.in(0.7, 1.05), h = s * r.in(0.36, 0.46), t = s * r.in(0.42, 0.54) * roof, k = s * 0.13;
  const a = [x, y], b = [x + g, y + k * 0.5], c = [x + g + l, y - k], A = [a[0], y - h], B = [b[0], b[1] - h], C = [c[0], c[1] - h], P = [x + g * 0.5, y - h - t + k * 0.25], Q = [P[0] + l, P[1] - k * 1.4];
  if (chimney) {
    const m = mix(P, Q, r.in(0.35, 0.8)), q = s * 0.07;
    p.paper([[m[0] - q, m[1] + 3], [m[0] - q, m[1] - s * 0.17], [m[0] + q, m[1] - s * 0.17], [m[0] + q, m[1] + 3]]);
    p.line([[m[0] - q, m[1] + 2], [m[0] - q, m[1] - s * 0.17], [m[0] + q, m[1] - s * 0.17], [m[0] + q, m[1] + 2]], 1.3, { wobble: 0.1 });
  }
  p.paper([a, A, P, Q, C, c, b]);
  p.paper([B, P, Q, C], 1);
  p.line([A, a, b, c, C], 1.5, { from: 0.8, to: 0.8, wobble: 0.15 });
  p.line([b, B], 1.4, { wobble: 0.1 });
  p.line([[A[0] - 1.2, A[1] + 1], P, [B[0] + 0.8, B[1] + 1]], 1.9, { from: 0.8, to: 0.8, wobble: 0.15 });
  p.line([P, Q, [C[0] + 1, C[1] + 1], [B[0], B[1] + 0.6]], 1.8, { from: 0.8, to: 0.7, wobble: 0.15 });
  for (let i = 1; i < 5; i++) p.line([mix(P, Q, i / 5 + r.in(-0.04, 0.04)), mix(mix(P, Q, i / 5), mix(B, C, i / 5), r.in(0.5, 0.95))], 1, { to: 0.2, wobble: 0.1, dark: 0.85 });
  // The long wall is in shade.
  for (let i = 1; i < 7; i++) p.line([mix(B, C, i / 7), mix(mix(B, C, i / 7), mix(b, c, i / 7), r.in(0.6, 0.95))], 1.1, { from: 0.7, to: 0.3, wobble: 0.1 });
  p.solid([[x + g * 0.4, y + k * 0.2], [x + g * 0.4, y - h * 0.55], [x + g * 0.65, y - h * 0.52], [x + g * 0.65, y + k * 0.35]], 0.9);
}

/** A round or square tower. `top`: "cone", "teeth" or "spire". */
function tower(p, x, y, w, h, top = "teeth", wash = 0) {
  const r = p.r, L = x - w / 2, R = x + w / 2, T = y - h, bow = w * 0.13;
  const arc = (yy, n = 6) => Array.from({ length: n + 1 }, (_, i) => [lerp(L, R, i / n), yy + Math.sin((i / n) * Math.PI) * bow]);
  p.paper([[L, T], ...arc(y), [R, T]]);
  p.paper([[x + w * 0.12, T], [x + w * 0.12, y + bow], [R, y], [R, T]], 0.35);
  p.line([[L, T], [L, y]], 1.6, { from: 0.8, to: 0.6, wobble: 0.2 });
  p.line([[R, T], [R, y]], 2.1, { from: 0.9, to: 0.7, wobble: 0.2 });
  p.line(arc(y), 1.4, { wobble: 0.1 });
  for (let i = 0; i < h / 3.4; i++) p.line([[R - 0.5, T + 3 + i * 3.4], [R - w * r.in(0.25, 0.5), T + 4 + i * 3.4]], 1.05, { to: 0.1, wobble: 0.1 });
  if (h > w * 1.3) p.solid([[x - w * 0.14, T + h * 0.3], [x - w * 0.02, T + h * 0.3], [x - w * 0.02, T + h * 0.3 + w * 0.34], [x - w * 0.14, T + h * 0.3 + w * 0.34]]);
  if (top === "teeth") {
    const o = w * 0.13, n = 4, q = (R - L + 2 * o) / (n * 2 - 1), rim = [[L - o, T + 1]];
    for (let i = 0; i < n * 2 - 1; i++) rim.push([L - o + q * i, T - (i % 2 ? w * 0.2 : w * 0.44)], [L - o + q * (i + 1), T - (i % 2 ? w * 0.2 : w * 0.44)]);
    rim.push([R + o, T + 1]);
    p.paper([...rim, [R, T + 3], [L, T + 3]]);
    p.line(rim, 1.5, { from: 0.8, to: 0.8, wobble: 0.1 });
    p.line([[L - o, T + 1], [x, T + bow + 1], [R + o, T + 1]], 1.6, { wobble: 0.1, soft: true });
  } else {
    const o = w * (top === "spire" ? 0.08 : 0.2), e = w * (top === "spire" ? r.in(1.7, 2.3) : r.in(0.9, 1.25)), tip = [x, T - e];
    p.paper([[L - o, T + 1], tip, [R + o, T + 1], [x, T + bow + 2]], 1);
    p.line([[L - o, T + 1], tip, [R + o, T + 1]], 1.8, { from: 0.8, to: 0.8, wobble: 0.15 });
    p.line([[L - o, T + 1], [x, T + bow + 2], [R + o, T + 1]], 1.4, { soft: true, wobble: 0.1 });
    for (let i = 0; i < 5; i++) p.line([mix(tip, [lerp(x, R + o, 0.25 + i * 0.17), T + 1], 0.12), mix(tip, [lerp(x, R + o, 0.25 + i * 0.17), T + 1], r.in(0.7, 0.95))], 1.05, { to: 0.4, wobble: 0.1 });
    if (r() < 0.6) p.line([tip, [x, tip[1] - w * 0.3]], 1.2, { wobble: 0.1 });
  }
  if (wash) p.paper([], wash);
}

function town(p, size) {
  const r = p.r, homes = [];
  if (size === 1) {
    house(p, -16, 0, 27, { chimney: true });
    for (let i = 0; i < 4; i++) p.line([[-30 + i * 4 - 4, 6 - i * 0.3], [-30 + i * 4 - 4, 0 - i * 0.3]], 1.4, { wobble: 0.1 });
    p.line([[-37, 3], [-20, 2]], 1.1, { wobble: 0.2 });
    leafy(p, 30, 4, 21);
    if (r() < 0.6) leafy(p, -33, -5, 18);
    return;
  }
  const n = size === 2 ? r.int(7, 9) : r.int(13, 16), rx = size === 2 ? 38 : 56, ry = size === 2 ? 17 : 25;
  for (let tries = 0; homes.length < n && tries < 500; tries++) {
    const a = r() * 6.283, d = Math.sqrt(r()), h = [Math.cos(a) * d * rx, Math.sin(a) * d * ry - ry * 0.9];
    if (homes.every((o) => Math.hypot((o[0] - h[0]) / 1.75, o[1] - h[1]) > 9.2)) homes.push(h);
  }
  const all = homes.map(([x, y]) => ({ y, draw: () => house(p, x - 10, y, r.in(16, 20.5)) }));
  const cx = r.in(-10, 8);
  all.push({ y: -ry * 0.9, draw: () => { house(p, cx + 5, -ry * 0.9, 25, { roof: 1.2, chimney: false }); tower(p, cx, -ry * 0.9 + 1, 10.5, size === 3 ? 44 : 34, "spire"); } });
  if (size === 3) {
    const wall = (from, to, back) => {
      const top = [], foot = [];
      for (let i = 0; i <= 26; i++) {
        const a = lerp(from, to, i / 26), x = Math.cos(a) * (rx + 17), y = Math.sin(a) * (ry + 13) - ry * 0.75;
        foot.push([x, y]);
        top.push([x, y - 9 - (i % 2 ? 0 : 2.6)], [x + 0.1, y - 9 - (i % 2 ? 2.6 : 0)]);
      }
      p.paper([...top, ...[...foot].reverse()], back ? 0 : 0.15);
      p.line(top, 1.5, { from: 0.8, to: 0.8, wobble: 0.1 });
      p.line(foot, 1.7, { from: 0.8, to: 0.8, wobble: 0.2 });
      if (!back) for (let i = 2; i < 25; i += 1) if (r() < 0.62) p.line([[foot[i][0], foot[i][1] - 6], [foot[i][0], foot[i][1] - 1]], 1, { wobble: 0.1, dark: 0.8 });
    };
    wall(Math.PI, Math.PI * 2, true);
    all.push({ y: 60, draw: () => { wall(Math.PI, 0, false); for (const a of [Math.PI, Math.PI * 0.72, Math.PI * 0.28, 0]) tower(p, Math.cos(a) * (rx + 17), Math.sin(a) * (ry + 13) - ry * 0.75 + 1, 11, 19, r() < 0.4 ? "cone" : "teeth");
      const gy = ry * 0.25 + 13; tower(p, -8, gy + 1, 9, 21, "teeth"); tower(p, 8, gy + 1, 9, 21, "teeth"); p.solid([[-3.4, gy + 1], [-3.4, gy - 8], [0, gy - 11], [3.4, gy - 8], [3.4, gy + 1]]); } });
  }
  all.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
  if (size === 2) for (let i = 0; i < 3; i++) leafy(p, r.pick([-1, 1]) * r.in(46, 58), r.in(-14, 4), r.in(15, 19));
}

// ---------- Gates, bridges and signposts ----------

function gate(p, size) {
  const r = p.r;
  if (size === 1) {
    p.paper([[-3, 1], [-3, -44], [3, -44], [3, 1]]);
    p.line([[-2.6, 1], [-2, -44]], 1.7, { wobble: 0.3 });
    p.line([[2.6, 1], [2.2, -44], [-2, -45]], 2.1, { wobble: 0.3 });
    const board = (y, dir, len) => {
      const pts = [[0, y - 6], [dir * len, y - 6.6], [dir * (len + 7), y - 1], [dir * len, y + 5], [0, y + 5]];
      p.paper(pts, 0.4);
      p.line([...pts, pts[0]], 1.7, { from: 0.8, to: 0.8, wobble: 0.25 });
      p.line([[dir * 6, y - 0.6], [dir * (len - 5), y - 1]], 1.1, { wobble: 0.5, dark: 0.8 });
    };
    board(-35, 1, 24);
    board(-22, -1, 20);
    for (let i = 0; i < 5; i++) { const x = r.in(-13, 11); p.line([[x, 3], [x + r.in(-3, 3), -4 - r() * 3]], 1.2, { to: 0.1, wobble: 0.1 }); }
    const s = [[-17, 4], [-18, -3], [-13, -7], [-7, -4], [-6, 4]];
    p.paper(s, 0.3); p.line(s, 1.6, { wobble: 0.3 });
    return;
  }
  if (size === 2) {
    // A stone bridge over a small river.
    const deck = (x) => -21 - 12 * Math.cos((x / 62) * 1.5), arch = (cx, w, h) => Array.from({ length: 11 }, (_, i) => [cx - Math.cos((i / 10) * Math.PI) * w, 3 - Math.sin((i / 10) * Math.PI) * h]);
    const top = Array.from({ length: 17 }, (_, i) => [-62 + i * 7.75, deck(-62 + i * 7.75)]), arches = [arch(-30, 11, 15), arch(0, 15, 22), arch(30, 11, 15)];
    p.paper([...top, [62, 3], ...arches.flatMap((a) => [...a].reverse()).reverse().map((q) => q), [-62, 3]].filter(Boolean));
    p.line(top, 2.3, { from: 0.5, to: 0.5, wobble: 0.3 });
    p.line(top.map(([x, y]) => [x, y + 5]), 1.3, { from: 0.4, to: 0.4, wobble: 0.3 });
    for (const a of arches) {
      p.solid(a.map(([x, y]) => [x, y]).concat([[a[10][0] - 3.5, 3], ...[...a].reverse().map(([x, y]) => [x - 3.4, y + 1.8]).filter(([x]) => x > a[0][0] + 1)]), 0.9);
      p.line(a, 1.9, { from: 0.8, to: 0.8, wobble: 0.15 });
      p.line(a.map(([x, y], i) => [x + (x - (a[0][0] + a[10][0]) / 2) * 0.17, y - 2.6 * Math.sin((i / 10) * Math.PI)]), 1, { wobble: 0.1, dark: 0.8 });
    }
    for (let i = 0; i < 20; i++) { const x = r.in(-54, 54), y = r.in(deck(x) + 7, -2); if (arches.every((a) => Math.hypot((x - (a[0][0] + a[10][0]) / 2) / ((a[10][0] - a[0][0]) / 2 + 3), (y - 3) / 26) > 1)) p.line([[x, y], [x + r.in(3, 6), y]], 1, { wobble: 0.1, dark: 0.75 }); }
    for (let i = 0; i < 9; i++) { const y = 7 + i * 2.7, x = r.in(-34, 6) - i * 1.4; p.line([[x, y], [x + r.in(12, 34), y + r.in(-0.7, 0.7)]], 1.2, { from: 0.2, to: 0.1, wobble: 0.5, dark: 0.8 }); }
    return;
  }
  // A gatehouse across the road, with a wall that fades away on both sides.
  const wall = (dir) => {
    const top = [];
    for (let i = 0; i <= 12; i++) { const x = dir * (20 + i * 5), y = -19 + i * 0.35; top.push([x, y - (i % 2 ? 0 : 4)], [dir * (25 + i * 5), y - (i % 2 ? 0 : 4)]); }
    p.paper([...top, [dir * 84, -2], [dir * 20, 3]], dir > 0 ? 0.2 : 0);
    p.line(top, 1.7, { from: 0.9, to: 0.15, wobble: 0.2 });
    p.line([[dir * 20, 3], [dir * 50, 2], [dir * 82, -1]], 1.7, { from: 0.9, to: 0.1 });
    for (let i = 0; i < 13; i++) { const x = dir * r.in(27, 72), y = r.in(-13, -1); p.line([[x, y], [x + r.in(4, 7), y]], 1.05, { wobble: 0.1, dark: 0.75 }); }
  };
  wall(-1); wall(1);
  p.paper([[-15, 5], [-15, -46], [15, -46], [15, 5]]);
  const rim = []; for (let i = 0; i < 9; i++) rim.push([-15 + i * 3.4, i % 2 ? -46 : -50], [-15 + (i + 1) * 3.4, i % 2 ? -46 : -50]);
  p.line(rim, 1.6, { from: 0.8, to: 0.8, wobble: 0.1 });
  p.line([[-13, -40], [14, -40]], 1.2, { wobble: 0.2 });
  const arch = [[-10, 5], [-10, -17], [-7, -24], [0, -28.5], [7, -24], [10, -17], [10, 5]];
  p.solid(arch, 0.93);
  p.line(arch, 2, { from: 0.8, to: 0.8, wobble: 0.15 });
  for (let i = -1; i <= 1; i++) p.solid([[i * 6 - 0.8, -31], [i * 6 - 0.8, -37], [i * 6 + 0.8, -37], [i * 6 + 0.8, -31]]);
  tower(p, -24, 5, 21, 60, "teeth");
  tower(p, 24, 5, 21, 60, r() < 0.5 ? "teeth" : "cone");
  const flag = [[-24, -72], [-24, -92], [-8, -88], [-24, -83]];
  p.line([[-24, -68], [-24, -93]], 1.4, { wobble: 0.1 });
  p.paper(flag, 1); p.line([[-24, -92], [-15, -91.5], [-8, -87.5], [-16, -86], [-24, -83]], 1.4, { wobble: 0.3 });
  for (const s of [-1, 1]) p.line([[s * 11, 7], [s * 15, 14], [s * 24, 22]], 1.5, { from: 0.7, to: 0.05 });
}

// ---------- Coast: lighthouses, harbours, ships ----------

function rock(p, x, y, w, h) {
  const r = p.r, pts = [[x - w / 2, y]];
  for (let i = 1; i < 7; i++) pts.push([x - w / 2 + (w * i) / 7 + r.in(-2, 2), y - h * Math.sin((i / 7) * Math.PI) * r.in(0.75, 1.1)]);
  pts.push([x + w / 2, y]);
  p.paper(pts);
  p.paper(pts.slice(3), 0.45);
  p.line(pts, 2, { from: 0.4, to: 0.5, wobble: 0.3 });
  for (let i = 3; i < 7; i++) for (let k = 0; k < 2; k++) p.line([[pts[i][0] + k * 3, pts[i][1] + 2], [pts[i][0] + r.in(2, 5) + k * 3, pts[i][1] + h * r.in(0.3, 0.65)]], 1.4, { from: 0.8, to: 0.1, wobble: 0.2 });
}

function lighthouse(p, size) {
  const r = p.r, h = [40, 62, 88][size - 1], w = [13, 17, 22][size - 1], base = -[5, 9, 13][size - 1], T = base - h;
  rock(p, 2, 3, w * 3.4, -base + 7);
  if (size > 1) house(p, w * 0.45, base + 2, w * 1.05, { chimney: true });
  const L = (t) => -w / 2 + w * 0.17 * t, body = [[L(0), base], [L(1), T], [-L(1), T], [-L(0), base], [0, base + 2]];
  p.paper(body);
  p.paper([[w * 0.1, T], [-L(1), T], [-L(0), base], [w * 0.14, base + 1]], 0.4);
  p.line([[L(0), base], [L(1), T]], 1.8, { from: 0.8, to: 0.8, wobble: 0.2 });
  p.line([[-L(1), T], [-L(0), base]], 2.4, { from: 0.9, to: 0.9, wobble: 0.2 });
  for (let i = 0; i < h / 3.1; i++) { const t = (i * 3.1 + 2) / h, x = -L(t); p.line([[x, base - h * t], [x - w * r.in(0.2, 0.46), base - h * t + 1]], 1.1, { to: 0.1, wobble: 0.1 }); }
  for (const t of size === 3 ? [0.3, 0.6] : [0.45]) p.line([[L(t), base - h * t], [0, base - h * t + 2.4], [-L(t), base - h * t]], 1.5, { soft: true, wobble: 0.1 });
  p.solid([[-1.3, base - h * 0.75], [1.2, base - h * 0.75], [1.2, base - h * 0.75 + 5], [-1.3, base - h * 0.75 + 5]]);
  const g = w * 0.52, lamp = w * 0.62;
  p.paper([[-g, T + 1], [g, T + 1], [g, T - 3], [-g, T - 3]]);
  p.line([[-g, T], [g, T]], 2.4, { from: 0.9, to: 0.9, wobble: 0.1 });
  p.line([[-g, T - 3.6], [g, T - 3.6]], 1.1, { from: 0.9, to: 0.9, wobble: 0.1 });
  p.paper([[-w * 0.26, T - 3], [-w * 0.26, T - 3 - lamp], [w * 0.26, T - 3 - lamp], [w * 0.26, T - 3]]);
  for (const x of [-0.26, 0, 0.26]) p.line([[w * x, T - 3], [w * x, T - 3 - lamp]], 1.3, { from: 0.9, to: 0.9, wobble: 0.05 });
  const cap = [[-w * 0.38, T - 3 - lamp], [-w * 0.2, T - 6 - lamp - w * 0.2], [0, T - 6 - lamp - w * 0.36], [w * 0.2, T - 6 - lamp - w * 0.2], [w * 0.38, T - 3 - lamp]];
  p.paper(cap, 1); p.line([...cap, cap[0]], 1.8, { from: 0.8, to: 0.8, wobble: 0.1 });
  const c = [0, T - 3 - lamp / 2], n = size === 1 ? 6 : 10;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI + (i / (n - 1)) * Math.PI, from = w * 0.85, to = from + w * r.in(0.5, 0.75) * (i % 2 ? 0.65 : 1.15);
    if (Math.abs(Math.cos(a)) > 0.25 || size === 3) p.line([[c[0] + Math.cos(a) * from, c[1] + Math.sin(a) * from], [c[0] + Math.cos(a) * to, c[1] + Math.sin(a) * to]], 1.5, { from: 0.7, to: 0.1, wobble: 0.1 });
  }
  for (let i = 0; i < 3 + size; i++) { const x = r.in(-w * 2.2, w * 1.4), y = r.in(6, 13); p.line([[x, y], [x + 4, y - 1.8], [x + 9, y], [x + 13, y - 1.4]], 1.2, { soft: true, to: 0.1, dark: 0.8 }); }
}

/** A trading ship with ribbed sails. */
function ship(p, x, y, s) {
  const r = p.r, hull = [[-0.62, -0.2], [-0.46, 0.06], [0.42, 0.08], [0.7, -0.27], [0.36, -0.14], [-0.4, -0.12]].map(([a, b]) => [x + a * s, y + b * s]);
  const sail = (mx, w, h) => {
    const b = y - s * 0.24, L = [], R = [];
    p.line([[x + mx * s, y - s * 0.12], [x + mx * s, b - h * s - s * 0.08]], 1.6, { wobble: 0.1 });
    for (let i = 0; i <= 5; i++) { const t = i / 5; L.push([x + (mx - w * (0.42 - 0.14 * t)) * s, b - h * s * t]); R.push([x + (mx + w * (0.62 - 0.26 * t + 0.1 * Math.sin(t * 3.1))) * s, b - h * s * t * 1.04 - s * 0.03]); }
    p.paper([...L, ...[...R].reverse()], 0.55);
    p.line(L, 1.5, { from: 0.8, to: 0.8, wobble: 0.15 });
    p.line(R, 1.8, { from: 0.8, to: 0.8, wobble: 0.15 });
    for (let i = 0; i <= 5; i++) p.line([L[i], [(L[i][0] + R[i][0]) / 2, (L[i][1] + R[i][1]) / 2 + 1.2], R[i]], 1.15, { from: 0.8, to: 0.8, wobble: 0.1, soft: true });
  };
  sail(-0.3, 0.42, 0.62); sail(0.12, 0.56, 0.92);
  p.paper(hull, 0.35);
  p.line([hull[5], hull[0], hull[1], hull[2], hull[3], hull[4], hull[5]], 1.9, { from: 0.8, to: 0.8, wobble: 0.2 });
  for (let i = 0; i < 6; i++) p.line([[x + (-0.38 + i * 0.13) * s, y - 0.06 * s], [x + (-0.36 + i * 0.13) * s, y + 0.04 * s]], 1.1, { wobble: 0.05 });
  for (let i = 0; i < 5; i++) { const a = x + r.in(-0.8, 0.5) * s, b = y + s * r.in(0.14, 0.3); p.line([[a, b], [a + s * 0.12, b - 1.6], [a + s * 0.3, b]], 1.2, { soft: true, to: 0.1, dark: 0.8 }); }
}

function harbour(p, size) {
  const r = p.r;
  if (size === 1) { ship(p, 0, -4, 40); return; }
  const n = size === 2 ? 4 : 7, w = size === 2 ? 46 : 74, homes = [];
  for (let i = 0; i < n; i++) homes.push([lerp(-w * 0.8, w * 0.42, i / (n - 1)) + r.in(-3, 3), -15 - (i % 2 ? r.in(9, 14) : 0)]);
  if (size === 3) homes.push([-20, -40], [8, -42], [30, -38]);
  const all = homes.map(([x, y]) => ({ y, draw: () => house(p, x - 9, y, r.in(17, 21)) }));
  const tx = w * r.in(-0.5, 0.1);
  all.push({ y: -21, draw: () => tower(p, tx, -20, 11, size === 3 ? 42 : 30, "cone") });
  all.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
  // The quay: a stone edge, posts, and a pier with a ship.
  const quay = [[-w * 0.95, -10], [-w * 0.3, -8], [w * 0.3, -9], [w * 0.92, -12]];
  p.paper([...quay, [w * 0.88, -5], [w * 0.3, -2], [-w * 0.3, -1], [-w * 0.92, -4]], 0.15);
  p.line(quay, 1.7, { from: 0.4, to: 0.4, wobble: 0.3 });
  p.line([[-w * 0.92, -4], [-w * 0.3, -1], [w * 0.3, -2], [w * 0.88, -5]], 2, { from: 0.4, to: 0.4, wobble: 0.3 });
  for (let i = 0; i < w / 5; i++) { const x = -w * 0.86 + i * 10 * 0.95; if (x < w * 0.85) p.line([[x, -8], [x, -3]], 1.1, { wobble: 0.1, dark: 0.85 }); }
  const flip = r() < 0.5 ? 1 : -1, px = w * r.in(0.25, 0.5) * flip, pier = [[px, -3], [px + 9, -4], [px + 20, 20], [px + 11, 21]];
  p.paper(pier); p.line([pier[0], pier[3], pier[2], pier[1]], 1.7, { from: 0.8, to: 0.8, wobble: 0.15 });
  for (let i = 1; i < 6; i++) p.line([mix(pier[0], pier[3], i / 6), mix(pier[1], pier[2], i / 6)], 1, { wobble: 0.05, dark: 0.85 });
  ship(p, -w * r.in(0.15, 0.42) * flip, r.in(20, 28), size === 3 ? r.in(35, 41) : r.in(29, 34));
  if (size === 3) ship(p, w * r.in(0.8, 0.95) * flip, r.in(30, 40), r.in(25, 31));
}

// ---------- Farmland, for everything else ----------

function fields(p, size) {
  const r = p.r, cols = [2, 3, 4][size - 1], rows = [1, 2, 2][size - 1], w = 36, d = 21, grid = [];
  for (let j = 0; j <= rows; j++) {
    grid.push([]);
    for (let i = 0; i <= cols; i++) grid[j].push([(i - cols / 2) * w + (j - rows) * -9 + r.in(-5, 5), (j - rows) * d + r.in(-3.5, 3.5) + (i - cols / 2) * -2]);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], e = grid[j + 1][i], kind = r.int(0, 3), q = [a, b, c, e].map((pt) => mix(pt, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], 0.09));
    p.paper(q, [0.75, 0.3, 0.55, 0.15][kind]);
    p.line([...q, q[0]], 1.5, { from: 0.7, to: 0.7, wobble: 0.7 });
    if (kind === 3) for (let k = 0; k < 9; k++) { const s = mix(mix(q[0], q[1], r.in(0.1, 0.9)), mix(q[3], q[2], r.in(0.1, 0.9)), r.in(0.15, 0.85)); p.line([[s[0] - 1.4, s[1] - 2], [s[0], s[1]], [s[0] + 1.6, s[1] - 2.2]], 1.1, { wobble: 0.05, dark: 0.85 }); }
    else for (let k = 1, n = kind === 0 ? 8 : 6; k < n; k++) kind === 1 ? p.line([mix(q[0], q[3], k / n), mix(q[1], q[2], k / n)], 1.1, { from: 0.4, to: 0.4, wobble: 0.4, dark: 0.85 }) : p.line([mix(q[0], q[1], k / n), mix(q[3], q[2], k / n)], 1.2, { from: 0.4, to: 0.4, wobble: 0.4, dark: 0.9 });
  }
  const back = grid[0], end = back[back.length - 1];
  if (size === 3) windmill(p, back[1][0], back[1][1] + 1);
  else if (size === 2) house(p, back[1][0] - 14, back[1][1] - 1, 23);
  for (let i = 0; i < 1 + size; i++) leafy(p, end[0] + r.in(-6, 12), end[1] + r.in(-6, 14), r.in(14, 19));
}

function windmill(p, x, y) {
  p.paper([[x - 10, y], [x - 6.5, y - 34], [x + 6.5, y - 34], [x + 10, y]]);
  p.paper([[x + 1, y], [x + 1, y - 34], [x + 6.5, y - 34], [x + 10, y]], 0.45);
  p.line([[x - 10, y], [x - 6.5, y - 34]], 1.7, { from: 0.8, to: 0.8, wobble: 0.2 });
  p.line([[x + 6.5, y - 34], [x + 10, y], [x - 10, y]], 2.1, { from: 0.8, to: 0.5, wobble: 0.2 });
  for (let i = 0; i < 9; i++) p.line([[x + 7 + i * 0.35, y - 31 + i * 3.4], [x + 2, y - 30 + i * 3.4]], 1.1, { to: 0.1, wobble: 0.1 });
  const cap = [[x - 8, y - 33], [x - 5, y - 41], [x, y - 44], [x + 5, y - 41], [x + 8, y - 33]];
  p.paper(cap, 1); p.line([...cap, cap[0]], 1.8, { from: 0.8, to: 0.8, wobble: 0.1 });
  const c = [x - 1, y - 37], turn = p.r.in(0.2, 1.2);
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], at = (d, o) => [c[0] + u[0] * d + v[0] * o, c[1] + u[1] * d + v[1] * o];
    p.paper([at(7, 0), at(29, 0), at(29, 6.5), at(8, 5)]);
    p.line([c, at(30, 0)], 1.7, { from: 0.9, to: 0.7, wobble: 0.1 });
    p.line([at(7, 0), at(8, 5), at(29, 6.5), at(29, 0)], 1.2, { wobble: 0.1 });
    for (let k = 1; k < 6; k++) p.line([at(7 + k * 3.8, 0), at(7 + k * 3.8, 5.6)], 0.95, { wobble: 0.05, dark: 0.85 });
  }
  p.dot(c[0], c[1], 2);
}

// ---------- Small things ----------

/** Where the traveller first came ashore. Every map has it. */
function landing(p) {
  const r = p.r, tent = [[-20, 0], [-4, -30], [16, -1]];
  p.paper([[-20, 0], [-4, -30], [18, -28], [32, -5], [16, -1]]);
  p.paper([[-4, -30], [18, -28], [32, -5], [16, -1]], 0.5);
  p.line([[-21, 1], [-4, -31], [16, 0]], 2, { from: 0.8, to: 0.8, wobble: 0.2 });
  p.line([[-4, -30], [18, -28], [33, -5], [16, -1]], 1.8, { from: 0.8, to: 0.8, wobble: 0.2 });
  p.solid([[-9, 0], [-4, -21], [3, 0]], 0.92);
  for (let i = 1; i < 7; i++) p.line([mix(tent[1], [18, -28], i / 7), mix(tent[2], [32, -5], i / 7)], 1.1, { to: 0.2, wobble: 0.2 });
  p.line([[-4, -29], [-4, -46]], 1.5, { wobble: 0.1 });
  p.paper([[-4, -46], [12, -42], [-4, -37]], 1);
  p.line([[-4, -46], [5, -45], [12, -41.5], [3, -40], [-4, -37]], 1.4, { wobble: 0.3 });
  for (let i = 0; i < 6; i++) { const x = r.in(-34, 38), y = r.in(2, 8); p.line([[x, y], [x + r.in(5, 11), y]], 1.1, { to: 0.1, dark: 0.8 }); }
}

/** Grass and stones, so that open land isn't dead. */
function tuft(p) {
  const r = p.r;
  if (r() < 0.65) for (let i = 0; i < 4; i++) p.line([[i * 3 - 5, 0], [i * 3.6 - 6 + r.in(-1, 1), -r.in(4, 8)]], 1.2, { from: 0.9, to: 0.1, wobble: 0.1, dark: 0.85 });
  else for (let i = 0; i < 3; i++) p.dot(r.in(-9, 9), r.in(-4, 2), r.in(0.7, 1.3));
}

export const KINDS = { ridges, forest, harbour, gate, town, lighthouse, fields, landing, tuft };
export const kindOf = (group) => ({ leetcode: "ridges", "read-code": "forest", chinese: "harbour", job: "gate", build: "town", ai: "lighthouse" })[group] ?? "fields";
/** The colour of the thin wash: the red, green and gold of the cards. */
export const TINT = { ridges: [0.5, 0.5, 0.47], forest: [0.3, 0.45, 0.33], harbour: [0.62, 0.17, 0.13], gate: [0.6, 0.18, 0.14], town: [0.62, 0.17, 0.13], lighthouse: [0.62, 0.17, 0.13], fields: [0.84, 0.6, 0.22], landing: [0.62, 0.17, 0.13], tuft: [1, 1, 1] };

const SCALE = { gate: 0.82, harbour: 0.95, ridges: 1.06 };
export function draw(kind, size, seed) {
  const p = new Plate(seed);
  KINDS[kind](p, size);
  p.scale(SCALE[kind] ?? 1);
  return p;
}
