// Drawings for the scene of level 40, first half. Units as in s40.js.
import { INK, CREAM, TAU, path, stroke, limb } from "./ink.js";
import { rng } from "./film.js";

const press = (v, kind = 4) => `rgb(255,${Math.round(v)},${kind * 40})`;
/** Its eye is (0, 0) here. */
export const HEAD = [-130, -78, 184, 222];
export function* drawBeast(film, k) {
  const [x0, y0, w, h] = HEAD, desk = () => { const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.translate(-x0, -y0); g.lineJoin = g.lineCap = "round"; return g; }, I = desk(), M = desk(), r = rng(9);
  const iron = (d, deep) => { const p = typeof d === "string" ? path(d) : d; M.fillStyle = press(128); M.fill(p); M.save(); M.clip(p); deep?.(M); M.restore(); I.save(); I.globalCompositeOperation = "destination-out"; I.fill(p); I.restore(); I.strokeStyle = "#050404"; I.lineWidth = 1.1; I.stroke(p); return p; };
  const rim = (p, t = 0.7, v = 214) => { M.strokeStyle = press(v, 3); M.lineWidth = t; M.stroke(typeof p === "string" ? path(p) : p); };
  /** Small scales in rows, each over the one before. `at(u, v)` says where and how they turn. */
  const coat = (p, rows, cols, at) => { M.save(); M.clip(p); for (let j = rows - 1; j >= 0; j--) for (let i = 0; i <= cols; i++) { const [x, y, a, s] = at((i + (j % 2) / 2) / cols, j / rows); M.save(); M.translate(x, y); M.rotate(a); M.scale(s, s); const q = path("M-.56,-.5 C-.6,.1 -.3,.5 0,.78 C.3,.5 .6,.1 .56,-.5Z"), c = M.createRadialGradient(0, -0.1, 0, 0, -0.1, 0.8); c.addColorStop(0, press(206)); c.addColorStop(0.6, press(160)); c.addColorStop(1, press(74)); M.fillStyle = c; M.fill(q); M.strokeStyle = press(60); M.lineWidth = 0.16; M.stroke(q); M.strokeStyle = press(206, 3); M.lineWidth = 0.075; M.stroke(q); M.restore(); } M.restore(); };
  const horn = (points, widths, rings) => {
    const p = iron(limb(points, widths), (g) => { for (const [q, v] of [[1, 92], [0.72, 128], [0.5, 170], [0.25, 214]]) { g.fillStyle = press(v); g.fill(limb(points.map(([x, y]) => [x, y - (1 - q) * 1.6]), widths.map((t) => t * q))); } });
    M.save(); M.clip(p); for (let i = 1; i < rings; i++) { const t = (i / rings) * (points.length - 1), n = Math.floor(t), f = t - n, a = points[n], b = points[n + 1], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, t2 = widths[n] + (widths[n + 1] - widths[n]) * f + 0.6; for (const [o, v, c, k2] of [[0, 44, 0.9, 4], [0.7, 226, 0.5, i % 3 ? 4 : 3]]) { M.strokeStyle = press(v, k2); M.lineWidth = c; M.beginPath(); M.moveTo(x + dx * o - dy * t2, y + dy * o + dx * t2); M.quadraticCurveTo(x + dx * (o + 2), y + dy * (o + 2), x + dx * o + dy * t2, y + dy * o - dx * t2); M.stroke(); } } M.restore();
  };
  // Far side first.
  horn([[-3, -10], [-13, -24], [-27, -32], [-40, -44], [-45, -60]], [5.2, 4.5, 3.5, 2.2, 0.3], 15);
  const spine = [[-16, 4], [-36, 16], [-54, 40], [-68, 78], [-76, 146]], width = [16, 20, 25, 31, 38];
  const along = (t) => { const n = Math.min(3, Math.floor(t)), f = t - n, a = spine[n], b = spine[n + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, q: width[n] + (width[n + 1] - width[n]) * f }; };
  // Fins along the back of the neck.
  for (let i = 0; i < 9; i++) { const { x, y, dx, dy, q } = along(0.35 + i * 0.4), nx = -dy, ny = dx, out = nx < 0 ? 1 : -1, s = 9 + i * 1.5, X = x + nx * out * (q - 2), Y = y + ny * out * (q - 2), p = [[X, Y], [X + nx * out * s * 0.5 + dx * s * 0.3, Y + ny * out * s * 0.5 + dy * s * 0.3], [X + nx * out * s + dx * s * 0.9, Y + ny * out * s + dy * s * 0.9]]; iron(limb(p, [4.4, 3, 0.2]), (g) => { g.fillStyle = press(168); g.fillRect(X - 20, Y - 20, 40, 40); }); }
  yield;
  const neck = iron(limb(spine, width)); coat(neck, 19, 13, (u, v) => { const { x, y, dx, dy, q } = along(v * 4), o = q * (u * 2 - 1) * 1.06; return [x - dy * o, y + dx * o, Math.atan2(dy, dx) - Math.PI / 2, 5.4 + v * 7]; }); yield;
  for (const [a, b, c, t] of [[[-12, 2], [-24, -3], [-37, -2], 3], [[-15, 10], [-29, 11], [-43, 17], 3.6], [[-17, 19], [-29, 26], [-39, 37], 3.4], [[-15, 27], [-22, 37], [-27, 50], 2.8]]) iron(limb([a, b, c], [t, t * 0.66, 0.2]), (g) => { g.strokeStyle = press(224); g.lineWidth = 1; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); });
  // The mouth: dark, and deep inside a little red.
  const mouth = path("M-4,22 C6,15 26,12 41,13 L33,42 C20,40 6,34 -4,22Z"); M.save(); M.globalCompositeOperation = "destination-out"; M.fill(mouth); M.restore(); const deep = I.createRadialGradient(2, 24, 0, 2, 24, 30); deep.addColorStop(0, "#8c2a12"); deep.addColorStop(0.4, "#43120a"); deep.addColorStop(1, "#120606"); I.fillStyle = deep; I.fill(mouth);
  const tooth = (x, y, l, t, lean) => { const p = path(`M${x - t},${y} Q${x - t * 0.2 + lean * 0.4},${y + l * 0.6} ${x + lean},${y + l} Q${x + t * 0.7 + lean * 0.3},${y + l * 0.5} ${x + t},${y}Z`); I.strokeStyle = "#0a0605"; I.lineWidth = 0.9; I.stroke(p); I.fillStyle = CREAM; I.fill(p); };
  for (const [x, y, l, t] of [[11, 33, -4.5, 1.1], [17, 36, -6.5, 1.3], [23, 38.5, -5, 1.1], [29, 40, -7.5, 1.3]]) tooth(x, y, l, t, 0.6);
  const jaw = iron("M-17,15 C-11,24 -1,25 6,29.5 C14,34.5 22,38 30,39 C36,40 38,45 33,48 C26,52 12,49 2,45 C-9,41 -21,35 -23,24Z", (g) => { for (const [y, v] of [[0, 90], [-2, 128], [-4, 180], [-6, 214]]) { g.strokeStyle = press(v); g.lineWidth = 5; g.beginPath(); g.moveTo(-22, 32 + y); g.bezierCurveTo(-6, 42 + y, 16, 50 + y, 36, 46 + y); g.stroke(); } });
  coat(path("M-17,15 C-11,24 -1,25 6,29.5 L2,45 C-9,41 -21,35 -23,24Z"), 5, 6, (u, v) => [-20 + u * 26 + v * 2, 22 + v * 20 + u * 12, 0.5, 5.2]); rim(jaw, 0.6, 190);
  for (const [x, y, l, t] of [[9, 18.5, 5, 1.2], [15, 16.5, 7.5, 1.5], [21, 15, 5, 1.2], [27, 14.5, 6, 1.3], [33, 14.6, 9, 1.6], [39, 13.6, 5.5, 1.2]]) tooth(x, y, l, t, -0.8);
  const skull = iron("M-19,14 C-23,2 -19,-9 -8,-12 C-1,-14 6,-11.5 12,-8 C20,-4.5 27,-5 33,-3.5 C38,-6 44,-3.5 46,3 C47.5,9 44,13.5 40,15 C34,17 28,14.8 22,16.4 C14,18.5 8,19.5 2,23.5 C-6,28 -16,25 -19,14Z", (g) => {
    const s = g.createLinearGradient(0, -14, 0, 24); s.addColorStop(0, press(214)); s.addColorStop(0.4, press(160)); s.addColorStop(0.75, press(112)); s.addColorStop(1, press(64)); g.fillStyle = s; g.fillRect(-30, -20, 80, 50);
    for (const [d, t, v] of [["M9,-4 C18,0 26,1 34,1", 2.4, 226], ["M7,8 C16,11 26,9.5 40,11.5", 1.8, 218], ["M9,2 C18,6 26,6 33,6.4", 1.2, 62], ["M-14,10 C-6,17 4,17 12,13", 1.6, 60]]) { g.strokeStyle = press(v); g.lineWidth = t; g.stroke(path(d)); }
    for (let i = 0; i < 26; i++) { const x = 12 + r() * 30, y = -3 + r() * 15; g.fillStyle = press(188 + r() * 40); g.beginPath(); g.ellipse(x, y, 1 + r() * 0.8, 0.6 + r() * 0.4, 0.15, 0, TAU); g.fill(); }
  });
  coat(path("M-19,14 C-23,2 -19,-9 -8,-12 L-6,-5 C-8,0 -8,6 2,14 L2,23.5 C-6,28 -16,25 -19,14Z"), 5, 6, (u, v) => [-5 - v * 17, -12 + u * 38 + v * 2, 1.35, 5.6]); rim(skull, 0.6, 186); yield;
  // The eye between two thick brows, and the nose.
  I.fillStyle = "#070404"; I.fill(path("M-7,0 C-3,-5.5 4,-5.5 8,1.6 C3,4.6 -4,4.4 -7,0Z")); I.fillStyle = "#e9a63a"; I.fill(path("M-4.6,0 C-2,-3.3 2.6,-3.2 5.6,1 C2.4,2.9 -2.4,2.8 -4.6,0Z")); I.fillStyle = "#fbe0a0"; I.fill(path("M-2.6,-.4 C-1,-2.4 1,-2.5 2,-1.8 C.6,-1.4 -1,-.6 -2.6,-.4Z")); I.fillStyle = "#0a0504"; I.fill(path("M1,-2.9 C1.9,-1 1.9,1 1.1,2.6 C.2,1 .2,-1 1,-2.9Z"));
  iron("M-12,-5 C-6,-11 4,-10 13,-1 C7,-3.6 1,-5 -4,-3.4 C-7,-2.4 -10,-2 -12,-5Z", (g) => { g.fillStyle = press(190); g.fillRect(-20, -20, 40, 40); g.strokeStyle = press(240, 3); g.lineWidth = 0.9; g.stroke(path("M-11,-6 C-5,-11 4,-10 12.4,-1.6")); });
  iron("M-7,3.4 C-2,7 5,6.4 10,3 C6,9 -3,9.4 -7,3.4Z", (g) => { g.fillStyle = press(176); g.fillRect(-20, -5, 40, 20); });
  I.fillStyle = "#0a0504"; I.fill(path("M36,3.2 C38,.4 42,.6 42.6,2.8 C41,2.4 39,3 38.4,5 C37.6,5 36.4,4.4 36,3.2Z")); I.fillStyle = "#a33a16"; I.fill(path("M38.2,3 C39.4,1.8 41,1.8 41.8,2.4 C40.4,2.2 39.2,2.6 38.8,3.8Z"));
  horn([[-10, -8], [-24, -16], [-41, -18], [-58, -27], [-66, -45]], [6.4, 5.8, 4.7, 3.1, 0.3], 19);
  yield; M.setTransform(1, 0, 0, 1, 0, 0); M.globalCompositeOperation = "destination-over"; M.fillStyle = "#000"; M.fillRect(0, 0, M.canvas.width, M.canvas.height);
  const out = { beast: film.picture(I.canvas) }; yield; out.beastPlate = film.picture(M.canvas); yield; return out;
}

/** Night, and its back: as long as a ridge of hills. On top lies what it took. 360 by 210, the middle is (0, 0). */
export function drawRidge(g) {
  g.translate(180, 105); const s = g.createLinearGradient(0, -105, 0, 60); for (const [o, c] of [[0, "#0c0808"], [0.35, "#1c0c0a"], [0.62, "#4a160d"], [0.82, "#8f3213"], [1, "#c05a1c"]]) s.addColorStop(o, c); g.fillStyle = s; g.fillRect(-180, -105, 360, 210); const r = rng(17);
  // Smoke in long flat curls.
  for (let i = 0; i < 26; i++) { const x = -180 + r() * 360, y = -98 + r() * 84, l = 26 + r() * 60; g.strokeStyle = `rgba(8,5,5,${0.35 + r() * 0.4})`; g.lineWidth = 1 + r() * 4; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y - 5, x + l * 0.6, y + 5, x + l, y - 1 - r() * 4); g.stroke(); }
  const top = (x) => 6 - 42 * Math.exp(-(((x - 58) / 62) ** 2)) - 16 * Math.exp(-(((x + 20) / 40) ** 2)) - 24 * Math.exp(-(((x - 150) / 40) ** 2)) + Math.sin(x * 0.19) * 1.1, back = new Path2D(); back.moveTo(-182, 110); for (let x = -182; x <= 182; x += 2) back.lineTo(x, top(x)); back.lineTo(182, 110); back.closePath();
  // Fins along it, like rocks.
  g.fillStyle = "#0a0707"; for (let x = -176; x < 180; x += 9 + r() * 5) { if (x > 8 && x < 106) continue; const y = top(x) + 2, l = 7 + r() * 8; g.fill(path(`M${x - 5},${y} Q${x - 1},${y - l * 0.5} ${x - 5 - l * 0.35},${y - l} Q${x + 4},${y - l * 0.55} ${x + 6},${y}Z`)); }
  g.fill(back); g.save(); g.clip(back); for (let j = 0; j < 9; j++) for (let x = -180; x < 184; x += 9 + j * 1.4) { const a = x + (j % 2) * 5, y = top(a) + 5 + j * (7 + j * 0.8), q = 4.6 + j * 0.7; g.strokeStyle = `rgba(196,96,40,${0.5 - j * 0.05})`; g.lineWidth = 0.4; g.beginPath(); g.moveTo(a - q, y - 2); g.quadraticCurveTo(a - q * 0.6, y + q * 0.7, a, y + q); g.quadraticCurveTo(a + q * 0.6, y + q * 0.7, a + q, y - 2); g.stroke(); } g.restore();
  g.strokeStyle = "#e08a3c"; g.lineWidth = 0.8; g.beginPath(); for (let x = -182; x <= 182; x += 2) g.lineTo(x, top(x)); g.stroke();
  // Half a bridge, a ladder without its top, an open book, a bell.
  g.strokeStyle = CREAM; g.lineWidth = 0.85; const draw = (d) => g.stroke(path(d)), y = (x) => top(x);
  draw(`M14,${y(14) + 1} L14,${y(14) - 10} M14,${y(14) - 9} H33 M47,${y(14) - 9} H62 M62,${y(62) + 1} V${y(14) - 9} M16,${y(16) + 1} C17,${y(14) - 5} 27,${y(14) - 5} 28,${y(28) + 1} M50,${y(50) + 1} C51,${y(14) - 5} 58,${y(14) - 5} 60,${y(60) + 1}`); for (const x of [18, 23, 28, 51, 56]) draw(`M${x},${y(14) - 9} v-2.4`);
  draw(`M69,${y(69) + 1} l2.4,-20 M74,${y(74) + 1} l2.4,-20`); for (let i = 1; i < 5; i++) draw(`M${69 + i * 0.5},${y(70) - i * 3.4} h5`);
  draw(`M82,${y(84) - 1} q4,-3 7,0 q3,-3 7,0 v-5.4 q-4,-3 -7,0 q-3,-3 -7,0 Z M89,${y(84) - 1} v-5.4 M91,${y(84) - 3.6} h3`);
  draw(`M101,${y(104) + 1} v-15 h12 v15 M107,${y(104) - 14} v2 m-3.4,8.4 c1.2,-2 .6,-8.4 3.4,-8.4 c2.8,0 2.2,6.4 3.4,8.4 Z`);
}

/** A rock, and on it somebody small behind something large. Their feet are at (110, 66) of 300 by 150. */
export function drawStand(g) {
  g.translate(110, 66); const r = rng(5), rock = path("M-62,86 C-66,50 -58,26 -44,16 -32,9 C-24,4 -18,1 -9,.6 C4,-.8 14,.4 24,2 C44,5 60,12 84,14 C124,20 160,30 192,44 V86Z"); g.fillStyle = "#070505"; g.fill(rock); g.strokeStyle = "#d98a48"; g.lineWidth = 0.55; g.stroke(path("M-50,26 C-44,16 -36,11 -30,8 C-22,3.4 -17,1 -9,.6 C4,-.8 14,.4 24,2 C40,4.4 56,10 76,13"));
  for (let i = 0; i < 40; i++) { const x = -40 + r() * 150, y = 8 + Math.abs(x) * 0.14 + r() * 22; stroke(g, x, y, x + 5 + r() * 12, y + 2 + r() * 3, 0.4 + r() * 0.5, "#8a4220", 1); }
  const as = (d) => (typeof d === "string" ? path(d) : d), edge = (d) => { g.strokeStyle = CREAM; g.lineWidth = 1.15; g.lineJoin = "round"; g.stroke(as(d)); }, black = (d) => { g.fillStyle = "#080606"; g.fill(as(d)); };
  const body = [limb([[3, -14], [13, -13], [24, -8.5], [34, -9.5], [41, -6]], [4.6, 5.4, 4.4, 2.4, 0.2]), limb([[4, -15.6], [14, -18], [24, -17], [31, -19.5]], [2, 1.8, 1.2, 0.2]), limb([[3, -8], [-1, -4.4], [0.4, 0]], [2.6, 2, 1.7]), limb([[5, -8], [10, -4.6], [13, 0]], [2.8, 2.1, 1.7]), limb([[4, -14], [-2.4, -12.4], [-4.2, -14]], [2.2, 1.7, 1.5]), "M-1.4,-9 C-2,-15 1,-18.4 4.6,-18.4 C8.6,-18 10.4,-13 9.6,-7.6Z", "M-3.2,-19 C-3.6,-24 -.4,-26.6 3.4,-26.2 C7.4,-25.8 9.2,-22.6 8.4,-19 C7.6,-16.4 5,-15.6 2,-15.8 C-.8,-16 -2.8,-16.8 -3.2,-19Z", limb([[5.4, -25], [9.6, -28.4], [10.4, -33]], [1.3, 1, 0.15]), limb([[1.4, -25.8], [3.6, -30.6], [2.2, -35]], [1.3, 1, 0.15])];
  const staff = limb([[-7.6, -19], [1, -33], [9, -46]], [0.9, 0.85, 0.8]), blade = "M-6.2,-21.4 C-10.4,-17 -14.4,-10.4 -13.6,-6 C-13,-2 -11.8,.4 -10.4,3.4 C-8,.8 -4,-3 -2.8,-7 C-1.6,-11.4 -3.4,-17.4 -6.2,-21.4Z", cuff = "M-7.6,-24.4 l4.6,2.8 l-1.8,3.2 l-4.6,-2.8Z";
  for (const p of [...body, staff]) edge(p); for (const p of [...body, staff]) black(p);
  edge(cuff); black(cuff); edge(blade); black(blade); g.fillStyle = "#1c1613"; g.fill(path("M-6.2,-21.4 C-10.4,-17 -14.4,-10.4 -13.6,-6 C-13,-2 -11.8,.4 -10.4,3.4 C-10,-4 -8.4,-14 -6.2,-21.4Z")); g.strokeStyle = CREAM; g.lineWidth = 0.5; g.stroke(path("M-10.2,2.4 L-8,-9")); g.beginPath(); g.arc(-7.8, -10.4, 1.1, 0, TAU); g.stroke(); g.strokeStyle = "#e2a53a"; g.lineWidth = 0.9; g.stroke(path("M-7,-20 C-10.4,-16 -13.6,-10.4 -13,-6 C-12.6,-3 -11.6,-.4 -10.6,1.8"));
  g.strokeStyle = "#a3261d"; g.lineWidth = 1; g.stroke(path("M0,-16.6 C4,-15.4 7,-16.4 8.6,-17.6")); for (let i = 0; i < 5; i++) stroke(g, 8 + i * 5.4, -14.4 + i * 1.2, 15 + i * 5.4, -11.6 + i * 1, 0.5, CREAM, 0.6);
  g.fillStyle = CREAM; g.beginPath(); g.ellipse(-1.4, -20.8, 0.55, 0.85, 0, 0, TAU); g.fill();
}
