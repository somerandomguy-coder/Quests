// The scene of level 10. One unit is a hundredth of the card's width; (0, 0) is the card's middle.
import { Place, at, clamp, lerp, part, ease, rng, track, ring, TAU } from "./film.js";
import { INK, CREAM, sheet, path, high, ridge, groove, nail, rim, stroke } from "./ink.js";
import { walker, reach, STAND, pose } from "./walker.js";

/** How far the still picture reaches beyond the card. */
export const STILL = { left: 2, top: 10, right: 2, bottom: 2 };
export const TIMES = { turn: 0.28, hit: 1.5, blow: 3.02, seam: 3.92, open: 4.14, shut: 5.72, words: 6.15, end: 7.7, still: 4.56 };
const T = TIMES, R = 62, CY = -18, N = 14, FLOOR = 44;
export const sounds = [[T.turn * 0.3, "card"], [0.98, "cloth"], [T.hit, "drum", 0.5], [2.58, "cloth"], [T.blow, "drum", 1], [T.blow + 0.28, "wings"], [T.blow + 0.72, "drum", 0.62, 0.667], [T.open, "doors"], [T.shut, "shut"]];

// ---------- What it's made of ----------
const nib = (r0, r1, w) => path(`M0,${-r1} C${w * 0.9},${-(r0 + (r1 - r0) * 0.62)} ${w},${-(r0 + (r1 - r0) * 0.3)} ${w * 0.42},${-r0} L${-w * 0.42},${-r0} C${-w},${-(r0 + (r1 - r0) * 0.3)} ${-w * 0.9},${-(r0 + (r1 - r0) * 0.62)} 0,${-r1}Z`);
function envelope(g, s) { // a letter with wings, flying to the left, about 9 wide
  g.save(); g.scale(s, s); const wing = path("M0.6,-1.4 C2.4,-5.6 6.4,-6.6 9,-5.9 C7.9,-4.9 7.6,-4.5 7.8,-4.1 C6.7,-3.9 6.3,-3.5 6.4,-3 C5,-2.9 4.2,-2.3 3.6,-1.2Z"), body = path("M-4,-2 H4 V3 H-4Z");
  for (const p of [wing, body]) { groove(g, p, 0.9, 30); g.fillStyle = high(212); g.fill(p); }
  groove(g, path("M-4,-2 L0,1 L4,-2"), 0.5, 60); groove(g, path("M2.2,-2.2 C4,-4.6 6,-5.4 7.4,-5.3 M3,-2 C4.4,-3.6 5.4,-4 6.4,-3.9"), 0.35, 80); g.restore();
}
function disc(g) {
  const around = (n, r, draw, turn = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(((i + turn) / n) * TAU); g.translate(0, -r); draw(i); g.restore(); } }, circle = (r) => { const p = new Path2D(); p.arc(0, 0, r, 0, TAU); return p; };
  g.translate(R, R); g.fillStyle = high(128); g.fill(circle(R));
  // The sun: a dome, and fourteen rays shaped like nibs.
  for (let i = 0; i < N; i++) { g.save(); g.rotate(((i + 0.5) / N) * TAU); for (const [a, b] of [[19.5, 1.9], [16.6, 2.6], [13.9, 3]]) groove(g, path(`M${-b},${-a - 2.6} L0,${-a} L${b},${-a - 2.6}`), 0.6, 54); nail(g, 0, -24.2, 0.9); g.restore(); }
  for (let i = 0; i < N; i++) { g.save(); g.rotate((i / N) * TAU); const p = nib(8.6, 25.4, 3.3); groove(g, p, 1.3, 26); const s = g.createLinearGradient(-3, 0, 3, 0); for (const [o, v] of [[0, 168], [0.47, 244], [0.53, 244], [1, 168]]) s.addColorStop(o, high(v)); g.fillStyle = s; g.fill(p); groove(g, path("M0,-24 V-16"), 0.5, 40); nail(g, 0, -15, 0.85); g.restore(); }
  rim(g, 0, 0, 0, 8.4, [[0, 252], [0.45, 238], [0.74, 196], [0.86, 120], [0.93, 34], [1, 128]]); around(14, 5.3, () => nail(g, 0, 0, 0.62), 0.5);
  // Rings: dots, a ladder, flying letters, dots, and the raised edge.
  ridge(g, circle(27.6), 1.7); around(66, 29.9, () => nail(g, 0, 0, 1)); ridge(g, circle(32.2), 1.7);
  around(92, 35.1, () => ridge(g, path("M0,-1.5 V1.5"), 1.05, 226, 70)); ridge(g, circle(38), 1.9);
  around(16, 43.6, () => envelope(g, 1.08)); ridge(g, circle(48.9), 1.9); around(104, 51.1, () => nail(g, 0, 0, 1)); ridge(g, circle(53.4), 1.7);
  rim(g, 0, 0, 54.4, R, [[0, 40], [0.1, 120], [0.3, 218], [0.5, 236], [0.74, 210], [0.92, 110], [1, 30]]); around(30, 58.1, () => nail(g, 0, 0, 1.75));
}
/** The wall the gate sits in, and the steps in front of it. Box: -52 to 52, -86 to 86. */
function wall(g) {
  g.translate(52, 86); g.save(); g.beginPath(); g.rect(-52, -86, 104, 172); g.arc(0, CY, R + 0.4, 0, TAU, true); g.clip("evenodd"); g.fillStyle = "#15120f"; g.fillRect(-52, -86, 104, 172);
  const r = rng(5); g.strokeStyle = "#8d8470"; g.lineWidth = 0.34; for (let i = 0, a = 0; i < 46; i++) { a = (i / 46) * TAU; const c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(c * (R + 2), CY + s * (R + 2)); g.lineTo(c * (R + 9 + r()), CY + s * (R + 9 + r())); g.stroke(); }
  for (const q of [R + 2, R + 9.4]) { g.beginPath(); g.arc(0, CY, q, 0, TAU); g.stroke(); } g.restore();
  // Steps.
  const y = [FLOOR, 50, 58, 68.5]; g.fillStyle = "#171411"; g.fillRect(-52, FLOOR, 104, 44);
  y.forEach((Y, i) => { const g2 = g.createLinearGradient(0, Y, 0, Y + 5 + i); g2.addColorStop(0, "#3a332a"); g2.addColorStop(1, "#171411"); g.fillStyle = g2; g.fillRect(-52, Y, 104, 5 + i); stroke(g, -52, Y, 52, Y + 0.1, 0.34 + i * 0.1, "#d9cfb6"); for (let j = 0; j < 6; j++) { const x = (r() - 0.5) * 100; stroke(g, x, Y + 2 + r() * 5, x + 5 + r() * 9, Y + 2 + r() * 5, 0.18, "#4d453a"); } });
}
/** Noon over the valley, from -56 to 56 and -92 to 60. */
function valley(g) {
  g.translate(56, 92); const s = g.createRadialGradient(0, -30, 2, 0, -24, 100); for (const [o, c] of [[0, "#fff6d8"], [0.2, "#ffe9b0"], [0.5, "#ffcf7c"], [1, "#f0a04c"]]) s.addColorStop(o, c); g.fillStyle = s; g.fillRect(-56, -92, 112, 152);
  g.fillStyle = "#fff3cf"; const r = rng(12); g.globalAlpha = 0.75; for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + r() * 0.06, q = 24 + r() * 8, w = 0.006 + r() * 0.016; g.beginPath(); g.moveTo(Math.cos(a) * q, -30 + Math.sin(a) * q); g.lineTo(Math.cos(a - w) * 140, -30 + Math.sin(a - w) * 140); g.lineTo(Math.cos(a + w) * 140, -30 + Math.sin(a + w) * 140); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = "#fffbe9"; g.beginPath(); g.arc(0, -30, 17, 0, TAU); g.fill();
  const hill = (y, pts, fill, line) => { const p = new Path2D(); p.moveTo(-58, y + pts[0]); for (let i = 1; i < pts.length; i++) { const x0 = -58 + ((i - 1) * 116) / (pts.length - 1), x1 = -58 + (i * 116) / (pts.length - 1); p.bezierCurveTo((x0 + x1) / 2, y + pts[i - 1], (x0 + x1) / 2, y + pts[i], x1, y + pts[i]); } g.strokeStyle = line; g.lineWidth = 0.6; g.stroke(p); p.lineTo(58, 62); p.lineTo(-58, 62); g.fillStyle = fill; g.fill(p); };
  hill(-4, [-9, -17, -5, 1, -3, -15, -8], "#f4c276", "#fff0c4"); hill(4, [-6, 1, -10, -1, -6, 2, -9], "#e2a055", "#ffe3a6"); hill(13, [-8, -3, 2, 0, -5, -10, -2], "#c67e3d", "#ffd892");
  // The road, from the gate to the sun.
  g.fillStyle = "#ffedbd"; g.fill(path("M-13,60 C-10,44 14,40 11,30 C9,23 -7,23 -6,15 C-5,10 1,8 1.2,4 L2,4 C2.6,9 -1.6,11 -1.4,15 C-1,20 21,21 21,31 C21,42 8,46 13,60Z"));
  const house = (x, y, k) => { g.fillStyle = "#6e3d1d"; g.fill(path(`M${x - 3 * k},${y} V${y - 3.4 * k} L${x},${y - 6.4 * k} L${x + 3 * k},${y - 3.4 * k} V${y}Z`)); g.fillStyle = "#fff0c4"; g.fillRect(x - 0.7 * k, y - 3 * k, 1.4 * k, 1.6 * k); };
  for (const q of [[-27, 20, 1.1], [-34, 22, 0.9], [-20, 23, 0.8], [33, 15, 0.9], [39, 17, 1.1], [-15, 9, 0.55], [16, 7, 0.5]]) house(...q);
  g.fillStyle = "#8a4e22"; for (const [x, y, k] of [[-46, 34, 1.5], [-41, 38, 1.1], [44, 33, 1.5], [38, 40, 1], [-31, 41, 0.9]]) { g.beginPath(); g.ellipse(x, y - 5 * k, 2.2 * k, 5.4 * k, 0, 0, TAU); g.fill(); g.fillRect(x - 0.3 * k, y - 1, 0.6 * k, 3 * k); }
}
/** The metal edge of the card while the scene plays. */
export function edge(g) { const b = (i) => { const p = new Path2D(); p.roundRect(i, i, 100 - 2 * i, 168 - 2 * i, Math.max(0.5, 3.4 - i)); return p; }; const all = new Path2D(); all.addPath(b(0)); all.addPath(b(3.1)); g.fillStyle = high(128); g.fill(all, "evenodd"); g.save(); g.clip(all, "evenodd"); ridge(g, b(1.5), 3); g.restore(); }

export function* make(film, { u, k }) {
  const q = clamp(k * 1.25, 6, 13), a = {};
  a.disc = film.picture(sheet(2 * R, 2 * R, q, disc, "#000")); yield;
  a.wall = film.picture(sheet(104, 172, k, wall)); yield; a.valley = film.picture(sheet(112, 152, k, valley)); yield;
  a.edge = film.picture(sheet(100, 168, k, edge, "#000")); yield;
  const paper = (draw) => film.picture(sheet(24, 18, 14, (g) => { g.translate(12, 9); g.lineJoin = "round"; draw(g); })), line = (g, p, w) => { g.strokeStyle = INK; g.lineWidth = w; g.stroke(p); };
  a.letter = paper((g) => { const b = path("M-7,-4.6 H7 V4.6 H-7Z"); line(g, b, 2.2); g.fillStyle = CREAM; g.fill(b); line(g, path("M-7,4.6 L-1.6,-.2 M7,4.6 L1.6,-.2"), 0.45); line(g, path("M-7,-4.6 L0,1.2 L7,-4.6"), 0.9); g.fillStyle = "#b0662f"; g.beginPath(); g.arc(0, 0.9, 1.7, 0, TAU); g.fill(); line(g, path("M-1.7,.9 a1.7,1.7 0 1 0 3.4,0 a1.7,1.7 0 1 0 -3.4,0"), 0.5); });
  a.wing = paper((g) => { const p = path("M-2.4,7.6 C-4.6,1 -3,-6 8.6,-8 C7.8,-6.2 7.4,-5.4 7.9,-4.6 C6.4,-4.2 5.6,-3.2 6,-1.8 C4.4,-1.4 3.6,-.4 3.9,1 C2.6,1.8 2.2,4.4 2.4,7.6Z"); line(g, p, 2.2); g.fillStyle = CREAM; g.fill(p); line(g, path("M-.6,6.6 C-2,1 .4,-4.4 7,-6.6 M.8,6.6 C.4,2 2,-2 6,-3.8 M1.8,6.6 C1.8,4 2.4,1.6 4,0"), 0.55); }); yield;
  Object.assign(a, actor(film)); warmUp(film, a.wall, a.disc); yield;
  return a;
}
/** A canvas for the small hero, who is drawn anew for every picture. */
export function actor(film) { const hero = document.createElement("canvas"); hero.width = 660; hero.height = 560; const a = { hero, g: hero.getContext("2d"), s: 2.9 }; act(a, STAND, 0); a.sprite = film.picture(hero, { mip: false }); return a; }
export function act(a, p, time, hat = true) { const g = a.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.hero.width, a.hero.height); g.translate(330, 440); a.spots = walker(g, p, { s: a.s, time, hat, edge: 1.5 }); }
/** Nothing is drawn for the first time while the scene plays. */
export function warmUp(film, ink, plate) { film.size(64, 64); film.begin(); film.print(at(0, 0), [-50, -50, 100, 100], { ink, plate }); film.cloth(plate); film.beam(at(0, 0), [0, 0, 9, 9], { tint: [1, 1, 1] }); film.dot(0, 0, 0, 5, [1, 1, 1]); film.flush(); film.rays.on = 1; film.end(); film.rays.on = 0; }

// ---------- How it moves ----------
export const POSES = {
  stand: STAND,
  wind: pose({ hip: 26, lean: 0.24, footL: [-13, 0], footR: [14, 0], handR: [25, -47], handL: [-21, -52], pen: 1.95, grip: 0.3, head: -0.1, swing: 0.5, wind: 0.15, hat: -0.05 }),
  wound: pose({ hip: 24, lean: 0.3, footL: [-13, 0], footR: [15, 0], handR: [26, -46], handL: [-22, -55], pen: 2.15, grip: 0.3, head: -0.12, swing: 0.62, wind: 0.1, hat: -0.07 }),
  hit: pose({ hip: 27, lean: -0.2, footL: [-15, 0], footR: [12, 0], handR: [9, -66], handL: [-19, -36], pen: -0.3, grip: 0.3, head: 0.06, swing: -0.9, wind: 0.5, spread: 0.3, hat: 0.05 }),
  recoil: pose({ hip: 23, lean: 0.2, footL: [-15, 0], footR: [17, 0], handR: [26, -58], handL: [-27, -50], pen: 0.95, grip: 0.3, head: -0.16, swing: 0.9, wind: 0.9, spread: 0.7, hatX: 1.5, hatY: -1.5, hat: -0.22, wave: 1 }),
  look: pose({ hip: 29, lean: 0.03, handR: [20, -46], pen: 0.25, grip: 0.38, headY: 1.4, hatY: 2, hat: 0.02, wind: 0.35, spread: 0.1 }),
  crouch: pose({ hip: 15, lean: 0.26, footL: [-13, 0], footR: [14, 0], handR: [24, -35], handL: [-25, -45], pen: 2, grip: 0.28, head: -0.16, headY: 1.5, hatY: 1.5, swing: 0.5, spread: 0.15, wind: 0.2 }),
  launch: pose({ hip: 33, lean: -0.05, footL: [-5, 2], footR: [7, 4], handR: [20, -58], handL: [-15, -64], pen: 2.35, grip: 0.28, headY: -1, hatY: 1.5, swing: 0, spread: -0.25, lift: -0.15, wind: 0, tall: 1.06 }),
  apex: pose({ hip: 31, lean: 0.24, footL: [-15, -15, -0.6, -0.5], footR: [13, -5, 0.6, 0.6], handR: [20, -75], handL: [-29, -64], pen: 2.5, grip: 0.28, head: -0.14, hatY: -2.5, hat: -0.1, swing: 0.3, spread: 1.05, lift: 0.85, wind: 0.7, wave: 1.2 }),
  smash: pose({ hip: 31, lean: -0.24, footL: [-10, -7, -0.6, -0.5], footR: [14, -15, 0.6, 0.7], handR: [3, -77], handL: [-20, -42], pen: -0.22, grip: 0.28, head: 0.08, hatY: -1, hat: 0.08, swing: -0.8, spread: 0.7, lift: 0.6, wind: 0.8, wave: 1.8 }),
  fall: pose({ hip: 29, lean: 0.16, footL: [-14, -8, -0.6, 0.2], footR: [13, -3, 0.6, -0.1], handR: [26, -68], handL: [-29, -62], pen: 0.8, grip: 0.34, head: -0.1, hatY: -4.5, hatX: 1, hat: -0.16, spread: 1.15, lift: 1.1, wind: 1, wave: 2.4 }),
  land: pose({ hip: 13, lean: 0.34, footL: [-17, 0], footR: [18, 0], handR: [30, -32], handL: [-16, -16], pen: 0.5, grip: 0.4, head: -0.3, headY: 2, hatY: 2.5, hat: 0.04, spread: 0.35, swing: 0.3, lift: 0.1, wind: 0.6, wave: 3 }),
  rise: pose({ hip: 29, lean: 0, wind: 0.5, spread: 0.12, wave: 3.4 }),
  hatoff: pose({ hip: 30, handL: [-27, -60], hatX: -19, hatY: 12, hat: -0.75, wind: 0.6, spread: 0.15, wave: 5 }),
};
const P = POSES, S = 0.315, key = (t, p, x, y, how, k = S) => [t, { p, x, y, k }, how], GROUND = 68, even = (v) => v;
const HIT = [-3, 25.4], feet = (p, [x, y]) => { const { tip } = reach(p); return [x - tip[0] * S, y - tip[1] * S]; }, F1 = feet(P.hit, HIT), F2 = feet(P.smash, [0, CY]); // so the nib meets its point exactly
const HERO = [
  key(0, P.stand, 4, GROUND), key(0.92, P.stand, 4, GROUND), key(1.26, P.wind, 5.5, GROUND, ease.both), key(1.42, P.wound, 5.8, GROUND, ease.out), key(T.hit, P.hit, ...F1, ease.in), key(T.hit + 0.13, P.hit, ...F1),
  key(1.8, P.recoil, 5, GROUND + 2, ease.out), key(1.9, P.recoil, 5.2, GROUND + 2), key(2.16, P.look, 3.5, GROUND + 1, ease.both), key(2.3, P.look, 3.5, GROUND + 1), key(2.52, P.crouch, 3.5, GROUND + 1, ease.both), key(2.6, P.crouch, 3.5, GROUND + 1.6),
  key(2.68, P.launch, 3, GROUND - 14, ease.in2), key(2.88, P.apex, F2[0] + 2, F2[1] + 0.6, ease.out), key(2.97, P.apex, F2[0] + 2, F2[1] - 0.8, ease.out), key(T.blow, P.smash, ...F2, ease.in), key(T.blow + 0.2, P.smash, ...F2),
  key(3.36, P.fall, 4, 36, ease.in2), key(3.5, P.fall, 4.6, GROUND - 3, even), key(3.56, P.land, 4.8, GROUND + 2, ease.out), key(3.86, P.land, 4.8, GROUND + 2), key(T.open + 0.12, P.rise, 2, GROUND, ease.both),
  key(4.42, P.rise, 1, GROUND - 3, ease.soft, 0.305), key(4.72, P.hatoff, 0.6, GROUND - 11, ease.both, 0.275), key(5.05, P.hatoff, 7, 46.5, even, 0.235), key(5.45, P.hatoff, 13, 38.5, even, 0.19),
];
const warm = [2.1, 1.16, 0.4], times = (c, k) => c.map((v) => v * k);
const LETTERS = (() => { const r = rng(31); return Array.from({ length: 12 }, (_, i) => ({ a: (-0.42 + i / 12) * TAU, wait: 0.36 + (1 - Math.cos((-0.42 + i / 12) * TAU)) * 0.11 + r() * 0.06, up: (r() - 0.6) * 84, far: 30 + r() ** 1.6 * 150, size: 0.8 + r() * 0.3, flap: 5.2 + r() * 2, lag: r() })); })();
const SPARKS = (() => { const r = rng(8); return Array.from({ length: 120 }, () => ({ a: r() * TAU, v: 34 + r() ** 2 * 150, z: r() * 130, d: 0.35 + r() * 0.75, s: 0.16 + r() ** 3 * 0.5, w: r() })); })();
const DUST = (() => { const r = rng(77); return Array.from({ length: 80 }, () => ({ x: (r() - 0.5) * 96, y: (r() - 0.5) * 150, z: r() * 30, v: 0.5 + r(), s: 0.1 + r() ** 3 * 0.34, w: r() * 9 })); })();

// ---------- One picture ----------
export function frame(film, t, s) {
  const a = s.art, u = s.u, px = (x, y, z) => [s.card.x + x * u, s.card.y + y * u, z * u], hit = t - T.hit - 0.13, blow = t - T.blow - 0.2, shut = t - T.shut, open = part(t, T.open, T.open + 0.95) * (1 - ease.in2(part(t, T.shut - 0.5, T.shut)));
  // Camera: to the middle, closer while the hero gathers strength, and back to the card's own place at the end.
  const v = s.alone || s.rest ? 0 : ease.both(part(t, 0.1, 1.05)) - ease.both(part(t, T.shut + 0.2, T.shut + 0.72)), push = 1 + 0.05 * ease.soft(part(t, 0.9, 1.5)) * (1 - ease.out(part(t, T.hit, 1.9))) + 0.07 * ease.soft(part(t, 2.2, T.blow)) * (1 - ease.out(part(t, T.blow + 0.2, 3.5))) + 0.06 * ease.soft(part(t, T.open, T.shut - 0.1)) * (1 - ease.out(part(t, T.shut, T.shut + 0.2)));
  const jolt = ring(hit, 9, 9) * 1.4 + ring(blow, 8, 6) * 4.5 + ring(shut, 9, 9) * 3; film.cam = s.camera(v, { y: s.rest ? 0 : -jolt, zoom: s.alone || s.rest ? 1 : push });
  // Light.
  const glide = ease.soft(part(t, 0.3, 1.5)), low = 1 - part(t, T.blow + 0.2, T.blow + 0.5) * 0.5, first = hit > 0 ? Math.exp(-hit * 2.2) : 0, full = blow > 0 ? 0.42 + 0.58 * Math.exp(-blow * 1.6) : 0;
  const back_ = ease.both(part(t, 1.9, 2.85)), lamp = px(lerp(lerp(-44, 30, glide), 7, back_), lerp(lerp(-66, -2, glide), CY - 9, back_), lerp(27, 24, back_)), end = ease.soft(part(t, T.shut + 0.05, T.shut + 0.55)), dark = [0.17, 0.19, 0.22];
  film.light = { lamp, key: times([1.62, 1.5, 1.24], low), room: dark, reach: 54 * u };
  // The table.
  const cx = (s.card.x - film.cam[0]) * film.cam[2], cy = (s.card.y - film.cam[1]) * film.cam[2], big = film.cam[2] * u, wide = Math.hypot(s.W, s.H) * 0.62, wave = (from, long, much) => { const q = part(t, from, from + long); return q > 0 && q < 1 ? [cx, cy + CY * big, 40 * big + wide * (1 - (1 - q) ** 1.7), much * (1 - q) ** 0.8] : [0, 0, 0, 0]; };
  const turn = new Place(s.place(0, 0, s.alone ? 0 : 7 * Math.sin(part(t, 0, 0.9) * Math.PI)).ry(s.spin).m), outside = s.alone ? [-50, -84, 50, 84] : [-48.6, -82.4, 48.6, 82.4], spill = open, glow = full * (1 - spill) * (1 - end);
  if (s.turning) film.frame(s.place().ry(s.turn ** 2 * Math.PI / 2), [-50, -84, 50, 84], 3.4);
  film.cloth(a.cloth, { cover: s.cover, room: lerp(lerp(1, 0.3, ease.soft(part(t, 0, 0.7))), 0.5, end), rings: [wave(T.hit + 0.13, 0.95, 0.5), wave(T.blow + 0.2, 1.25, 1.5), wave(T.shut, 1, 0.75)], shadow: [cx, cy + 3 * big, 50 * big, 84 * big], shade: [11 * big, 0.75], hole: s.turning ? 1 : 0, slide: s.slide,
    glint: times([1.5, 0.95, 0.45], 0.5 * first + 1.2 * full + 0.7 * (shut > 0 ? 1 : 0)), spill: [1.2 * spill + 0.39 * glow + 0.035 * end, 0.8 * spill + 0.17 * glow + 0.025 * end, 0.33 * spill + 0.05 * glow + 0.012 * end], spillAt: [cx, cy - 10 * big, lerp(96 * big, Math.max(96 * big, s.W * 0.4), spill), 128 * big], light: { key: [0, 0, 0] } });
  if (s.turning) return;
  film.frame(turn, outside, s.alone ? 3.4 : 1.2);
  const card = [-50, -84, 100, 168], whole = { clip: false, round: [-50, -84, 50, 84, 3.4] };
  film.print(turn, card, { ...whole, ink: a.wall, flat: [0.035, 0.03, 0.027] });

  // The gate: one disc, and from the seam on two halves.
  const early = t < T.blow + 0.2, beat = ring(hit, 7, 6) * 0.006 + ring(blow, 6, 4.5) * 0.02;
  const look = { plate: a.disc, kind: 1, detail: 2.3, fine: 1.5, seed: 3, grain: 4.6, wave: hit <= 0 ? null : early ? [HIT[0], HIT[1] - CY, ease.out(part(hit, 0, 0.75)) * 92, 7] : [0, 0, ease.out(part(blow, 0, 0.8)) * 96, 9], heat: times(warm, early ? 0.55 * (1 - part(hit, 0.3, 0.9)) : 1.25 * (1 - 0.6 * part(blow, 0.5, 1.2))), after: early ? [1, 1 + 0.5 * first] : [0.75, 1.25], glow: early ? first * 0.32 : full * 0.95 };
  if (shut < 0.75) {
    if (t > T.seam && t < T.shut) valleyLight();
    const g = turn.move(0, CY, -2).size(1 + beat + ring(shut, 8, 9) * 0.012), close = ease.in2(part(t, T.shut - 0.5, T.shut)), swing = (ease.both(part(t, T.open, 5)) - close) * 1.4, later = t > 5.05, cooled = { ...look, wave: [0, 0, 200, 9], heat: [0, 0, 0], after: [1, 1], glow: 0 };
    if (t < T.open) film.print(g, [-R, -R, 2 * R, 2 * R], look);
    else for (const d of [-1, 1]) film.print(g.move(d * R, 0).ry(d * swing).move(-d * R, 0), d < 0 ? [-R, -R, R, 2 * R] : [0, -R, R, 2 * R], { ...(later ? cooled : look), cut: d < 0 ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1], tint: times([1, 1, 1], 1 - 0.5 * part(t, T.open, 4.9) * (1 - close)) });
    const seam = ease.both(part(t, T.seam, T.open - 0.04)), b = t < T.open + 0.4 ? 7 * seam * (1 - part(t, T.open, T.open + 0.4)) : 7 * part(t, T.shut - 0.06, T.shut) * (1 - part(shut, 0, 0.35)); // a line of light between the two halves
    if (b > 0 && t > T.seam) film.print(g, [-0.17, -R * seam, 0.34, 2 * R * seam], { ink: film.plain, flat: [b, b * 0.72, b * 0.36] });
  }
  function valleyLight() { // much brighter than the card
    const b = 1.5 - 0.5 * ease.soft(part(t, T.open + 0.1, 4.75));
    film.print(turn.move(0, 0, -34), [-70, -113, 140, 190], { ink: a.valley, tint: [b * 1.04, b * 0.97, b * 0.84], light: { room: [1, 1, 1], key: [0, 0, 0] } });
    film.rays = { on: 0.55 * ease.soft(part(t, T.open + 0.05, T.open + 0.55)) * (1 - 0.4 * open) * (1 - ease.soft(part(t, T.shut - 0.2, T.shut))), x: cx, y: cy - 30 * big, long: 0.72 };
  }
  if (shut < 0.75) film.print(turn, [-52, -86, 104, 172], { ink: a.wall, light: { room: dark.map((c, i) => c * 2.2 + [0.9, 0.44, 0.16][i] * (0.35 * first + 0.55 * full) * (1 - open) + [1.2, 0.85, 0.45][i] * open) } });
  if (open > 0) film.beam(turn.move(0, FLOOR), [-30 * open - 1, 0, 60 * open + 2, 44], { tint: [0.9, 0.62, 0.27], alpha: open * 0.9 * (1 - part(t, 5.1, 5.4)), soft: [0.45, 0.7], time: t }); // light on the steps
  if (full > 0) film.beam(turn.move(0, FLOOR), [-52, 0, 104, 42], { tint: [0.62, 0.3, 0.1], alpha: 0.8 * full * (1 - open) * (1 - part(t, T.open, 4.9)), soft: [0.5, 0.9], time: t });
  // The hero.
  const gone = part(t, 5.34, 5.46);
  if (gone < 1) {
    const { p, x, y, k } = track(HERO, t), walk = part(t, 4.28, 5.5), step = Math.sin(walk * TAU * 3), q = walk > 0 ? { ...p, footL: [-6, -Math.max(0, step) * 7, 0.6, 0], footR: [6, -Math.max(0, -step) * 7, 0.6, 0], hip: p.hip - Math.abs(step) * 1.2 + 1, lean: p.lean + step * 0.04, sway: step * 0.2 } : { ...p, sway: ring(t - T.hit - 0.13, 2, 2.2) * 0.5 + ring(t - 3.56, 2, 2.4) * 0.5 };
    act(a, q, t); film.picture(a.hero, { old: a.sprite, mip: false });
    const K = k / a.s, place = turn.move(x, y, 3 + 5 * part(t, 2.7, 2.9) * (1 - part(t, 3.3, 3.5))), back = Math.min(1.6, 0.25 * first + full * 0.95) * (1 - open);
    film.print(place, [-330 * K, -440 * K, 660 * K, 560 * K], { ink: a.sprite, light: { room: [0.3, 0.29, 0.29].map((c, i) => c * (1 - 0.35 * full) + [0.3, 0.16, 0.06][i] * open), key: times([0.95, 0.8, 0.62], low * (1 - open)), reach: 50 * u }, rim: { x: 0.004, y: -0.011, color: [1.7 * back + 1.9 * open, 0.72 * back + 1.35 * open, 0.24 * back + 0.6 * open] }, alpha: 1 - gone });
    const K1 = k, spot = ([X, Y], from = { x, y, k: K1 }) => turn.point(from.x + X * from.k, from.y + Y * from.k, 4), lantern = ease.over(part(t, 0.66, 0.9), 3) * (1 - gone), c = place.point(a.spots.lamp[0] * K, a.spots.lamp[1] * K, 0.5); film.dot(...c, 5.6 * u, times([0.36, 0.22, 0.09], lantern)); film.dot(...c, 1.3 * u, times([0.8, 0.55, 0.28], lantern));
    // What moves fast leaves a line of light: the lantern in the jump, the nib in the blow.
    let old = null; for (let i = 0; i < 22 && t < 3.7; i++) { const e = track(HERO, t - i * 0.006), r = reach(e.p), n = spot(r.lamp, e), m = spot(r.tip, e), v = 1 - i / 22; if (old) { const d = Math.hypot(n[0] - old[0][0], n[1] - old[0][1]) / u, D = Math.hypot(m[0] - old[1][0], m[1] - old[1][1]) / u; if (d > 0.5) film.dot((n[0] + old[0][0]) / 2, (n[1] + old[0][1]) / 2, 3 * u, 0.62 * u * v, times([1.5, 0.9, 0.38], v * v * clamp(d * 0.5)), { long: Math.max(1, d * 1.5), turn: Math.atan2(n[1] - old[0][1], n[0] - old[0][0]) }); if (D > 2.2) film.dot((m[0] + old[1][0]) / 2, (m[1] + old[1][1]) / 2, 3 * u, 1.25 * u * v, times([0.8, 0.72, 0.6], v * clamp(D * 0.2)), { long: Math.max(1, D * 0.62), turn: Math.atan2(m[1] - old[1][1], m[0] - old[1][0]) }); } old = [n, m]; }
  }
  for (const [d, x, y, much] of [[hit, ...HIT, 0.7], [blow, 0, CY, 1.25]]) { const f = (d > -0.2 && d < 0.22 && t >= (much < 1 ? T.hit : T.blow) ? 1 - ease.in2(part(d, 0, 0.22)) : 0) * much; if (!f) continue; const c = turn.point(x, y, 5), grow = ease.out(part(d, much < 1 ? -0.13 : -0.2, 0)); film.dot(...c, 6.5 * u * f, times(warm, 0.75 * f)); for (let i = 0; i < 5; i++) film.dot(...c, 0.5 * u, times(warm, 1.5 * f), { long: (12 + 9 * (i % 2)) * f * (0.5 + 0.5 * grow), turn: 0.35 + grow * 0.12 + (i / 5) * Math.PI }); }
  // Sparks from the blow, and flakes in the light.
  for (const [time, n, x, y, much] of [[hit, 26, ...HIT, 0.5], [blow, 120, 0, CY, 1]]) if (time > 0 && time < 1.1) for (let i = 0; i < n; i++) { const q = SPARKS[i], l = part(time, 0, q.d * much); if (l >= 1) continue; const d = q.v * much * (1 - Math.exp(-time * 3.4)) * 0.47, c = Math.cos(q.a), w = Math.sin(q.a), f = (1 - l) ** 1.5 * (q.w > 0.8 ? 1.6 : 1), speed = Math.exp(-time * 3.4); film.dot(...turn.point(x + c * d, y + w * d + 34 * time * time, 3 + q.z * time * 0.5), (q.s + 0.14) * u, [2.6 * f, 1.15 * f, 0.36 * f], { long: 1 + q.v * 0.07 * speed, turn: Math.atan2(w * q.v * speed + 20 * time, c * q.v * speed) }); }
  if (open > 0 && t < T.shut) for (const d of DUST) { const f = open * (1 - part(t, T.shut - 0.3, T.shut)) * (0.5 + 0.5 * Math.sin(d.w + t * 1.7)) * 0.9; film.dot(...turn.point(d.x + Math.sin(d.w + t) * 2, d.y - (t - T.open) * 5 * d.v, d.z), d.s * u * 1.6, [1.1 * f, 0.75 * f, 0.34 * f]); }
  film.flush();
  // The new portrait comes up against the light, and the gate closes behind it.
  const rim_ = (alpha = 1) => film.print(turn, card, { plate: a.edge, kind: 1, detail: 1.6, grain: u, clip: false, alpha, light: { room: [0.5, 0.52, 0.55], key: [1.2 + full, 1.1 + 0.6 * full, 0.9] } });
  if (shut < 0.75) rim_();
  if (t > T.shut - 0.62) finish(film, shut, s, turn, { come: part(t, T.shut - 0.62, T.shut - 0.1), gap: clamp(open * 1.2) });
  letters(film, t, s, a, turn);
}

/** To the card as it is on the page: gold runs out from its sun, and the hero, black against the light, is lit from the front. `shut` counts from there. */
export function finish(film, shut, s, turn, { come, gap = 0, free = false, far = 74, light = [1.9, 1.3, 0.55], hot = [2.4, 1.3, 0.4] }) {
  const card = [-50, -84, 100, 168], whole = { clip: false, round: [-50, -84, 50, 84, 3.4] }, f = s.art.face, sh = f.shape, r = ease.out(part(shut, 0.08, 0.72)) * 150, plain = ease.soft(part(shut, 0.05, 0.5)), on = shut > 0.08, day = { room: [1, 1, 1], key: [0, 0, 0] }, wave = shut < 0.72 ? [(sh.cx / f.w) * 100 - 50, (sh.cy / f.w) * 100 - 84, r, 9] : null, uncover = Boolean(wave), heat = times(hot, 1 - part(shut, 0.4, 0.72));
  if (shut < 0.72 && come > 0) film.print(turn.move(0, (1 - ease.out5(come)) * far), [-50, (sh.foot / f.w) * 100 - 84.5, 100, 120], { ink: film.plain, flat: [0.012, 0.011, 0.01] });
  if (on) {
    film.print(turn, card, { ...whole, ink: f.paper, wave, uncover, light: day });
    film.print(turn, card, { ...whole, ink: f.over, plate: f.gold, kind: 3, worn: true, detail: 1.5, grain: s.u, soak: 0, seed: 9, wave, uncover, heat, light: { lamp: [s.card.x - 15 * s.u, s.card.y - 40 * s.u, 90 * s.u], key: [0.9, 0.9, 0.9], room: [1, 1, 1], reach: 130 * s.u } });
    film.print(turn, card, { ...whole, ink: f.text, wave, uncover, light: day });
  }
  const up = ease.out5(come), b = f.box, k = 100 / f.w, l = lerp(0.045, 1, plain), edge = (1 - plain) * part(come, 0, 0.3) * (0.3 + 0.7 * gap);
  film.print(turn.move(0, (1 - up) * far, 2 * (1 - plain)), [b[0] * k - 50, b[1] * k - 84, b[2] * k, b[3] * k], { ink: f.figure, plate: f.metal, kind: 1, worn: true, detail: 1.5, grain: s.u, soak: 0, clip: !on && !free, light: { lamp: [s.card.x - 15 * s.u, s.card.y - 40 * s.u, 90 * s.u], room: [l, l, l], key: times([0.9, 0.9, 0.9], plain), reach: 130 * s.u }, rim: edge > 0 ? { x: 0, y: -0.007, color: times(light, edge) } : null });
}

/** Twelve letters leave the ring, and the frame. Hot metal first, then paper. */
function letters(film, t, s, a, turn) {
  const u = s.u, left = s.W / 2 / film.cam[2] / u + 30;
  for (const l of LETTERS) {
    const age = t - T.blow - l.wait, q = part(age, 0, 0.84 + l.lag * 0.2); if (q <= 0 || q >= 1) continue;
    const r = 43.6, x0 = Math.cos(l.a) * r, y0 = CY + Math.sin(l.a) * r, pop = ease.out(part(q, 0, 0.42)), go = ease.in2(part(q, 0.1, 1)), x = x0 * (1 + pop * 0.2) - go * (left + 10 + x0), y = y0 * (1 + pop * 0.12) + l.up * go - Math.sin(q * Math.PI) * 9, z = 2 + pop * l.far * 0.45 + go * l.far * 0.55;
    const beat = age * l.flap * TAU * 0.5 + l.lag * 6, flap = Math.sin(beat), lean = -0.08 + Math.cos(beat) * 0.1 - 0.25 * go, size = l.size * (0.5 + 0.5 * pop), cool = ease.soft(part(q, 0.05, 0.45)), tint = warm.map((c) => lerp(c * 1.1, 1, cool)), look = { clip: false, light: { room: [1, 0.93, 0.82], key: [0, 0, 0] } };
    const p = turn.move(x, y + Math.cos(beat) * 1.2, z).rz(lean).ry(-0.3 * go).size(size * 0.62), wing = (far) => p.move(far ? 3 : 0.6, -3.6, far ? -0.5 : 0.5).rz(0.1 + flap * 0.5 + (far ? 0.28 : 0)).size(far ? 0.86 : 1, (0.72 + 0.38 * flap) * (far ? 0.86 : 1)), box = [-10, -16.4, 24, 18];
    film.print(wing(true), box, { ...look, ink: a.wing, tint: times(tint, 0.66) }); film.print(p, [-12, -9, 24, 18], { ...look, ink: a.letter, tint }); film.print(wing(false), box, { ...look, ink: a.wing, tint });
  }
}
