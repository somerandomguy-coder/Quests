// The scene of level 40. Everything in it is made of thin plates, and they come off.
// Units: 1 is a hundredth of the card's width, (0, 0) is the middle of the card, y goes down.
import { at, lerp, part, ease, rng, clamp, ring, TAU } from "./film.js";
import { INK, CREAM, sheet, path, limb } from "./ink.js";
import { warmUp, finish, edge } from "./s10.js";
import { HEAD, drawBeast, drawRidge, drawStand } from "./s40-a.js";
import { drawValley, drawSpan, drawLadder, drawRungs, drawBook, drawBell, drawClapper, drawFrame } from "./s40-b.js";

export const needs = ["leaf", "fire"];
export const TIMES = { turn: 0.28, run: 0.66, look: 1.2, back: 1.66, wide: 2.14, fire: 2.36, black: 3.08, gold: 3.42, loose: 3.82, mend: 5.0, gather: 5.56, shut: 6.14, words: 6.4, end: 7.95, still: 4.24 };
const T = TIMES;
/** Its still picture fills the whole window. */
export const WIDE = true;
export const sounds = [
  [0.02, "card"], [0.3, "breath", 1.1, 0.8], [0.66, "scales", 0.75], [1.2, "breath", 0.95, 1], [1.68, "sweep", 0.48], [2.08, "breath", 0.34, 1.3], [2.36, "fire", 0.74],
  // Then silence, as long as the picture is black.
  [3.08, "hush"], [3.11, "stroke"], [3.42, "split"], [3.82, "coins", 1.1], [5.18, "stone", 0.35], [5.2, "wood", 4], [5.36, "pen"], [5.5, "bell"], [5.66, "scales", 0.5], [6.14, "stone", 0.7], [6.18, "ring", 0.5, 0.75],
];

// ---------- The plates ----------
const N = 26, ROWS = 14, STEP = 0.158, A0 = 33, EYE = [0, -6], LEAF = [-65, -85, 130, 170], SHAPE = "M0,62 C-12,47 -45,31 -50,-6 C-52,-40 -34,-60 0,-62 C34,-60 52,-40 50,-6 C45,31 12,47 0,62Z";
const press = (v, kind = 4) => `rgb(255,${Math.round(v)},${kind * 40})`;
/** One scale: iron, a ridge down its middle, a rim of gold. */
function scale(g) {
  g.fillStyle = "rgb(0,0,120)"; g.fillRect(0, 0, 130, 170); g.translate(65, 85); const p = path(SHAPE); g.save(); g.clip(p);
  g.fillStyle = press(128); g.fillRect(-65, -85, 130, 170); const s = g.createRadialGradient(0, -8, 0, 0, -8, 62); for (const [o, v] of [[0, 212], [0.45, 190], [0.8, 140], [1, 96]]) s.addColorStop(o, press(v)); g.fillStyle = s; g.fillRect(-65, -85, 130, 170);
  const r = rng(12); g.lineCap = "round"; for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 84, y = -48 + r() * 50; g.strokeStyle = press(r() < 0.5 ? 120 : 196); g.lineWidth = 0.7 + r(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x * 0.92, y + 14, x * 0.74, y + 24 + r() * 16); g.stroke(); }
  for (const [w, v] of [[9, 150], [5, 205], [1.8, 244]]) { g.strokeStyle = press(v); g.lineWidth = w; g.beginPath(); g.moveTo(0, -52); g.lineTo(0, 54); g.stroke(); }
  for (const [w, v, k] of [[17, 70, 4], [12, 120, 3], [9, 205, 3], [4, 236, 3]]) { g.strokeStyle = press(v, k); g.lineWidth = w; g.stroke(p); } g.restore();
}
function halo(g) { g.translate(32.5, 42.5); g.scale(0.5, 0.5); g.filter = "blur(5px)"; g.fillStyle = "#fff"; g.fill(path(SHAPE)); g.stroke(path(SHAPE)); }
/** The insides: paper, and on each one the name of a finished quest. The last two have only lines. */
const CELLS = [4, 3];
function insides(names) {
  return (g) => {
    for (let n = 0; n < 12; n++) {
      g.save(); g.translate((n % 4) * 130, Math.floor(n / 4) * 170); g.beginPath(); g.rect(0, 0, 130, 170); g.clip(); g.fillStyle = CREAM; g.fillRect(0, 0, 130, 170); g.translate(65, 85); const r = rng(n + 3);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(140,100,60,${0.03 + r() * 0.05})`; g.fillRect((r() - 0.5) * 110, (r() - 0.5) * 130, 1 + r() * 7, 0.5 + r()); }
      const p = path(SHAPE); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(p); g.save(); g.scale(0.84, 0.86); g.lineWidth = 1.3; g.stroke(p); g.restore(); g.fillStyle = g.strokeStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; const name = n < 10 ? names[n % Math.max(1, names.length)] : null;
      if (name) {
        let size = 20, lines, mid = -17; big: for (; size > 8; size -= 0.5) { g.font = `700 ${size}px Brygada`; for (const wide of [76, 68, 60, 52]) for (mid of [-17, -13, -9]) { lines = wrap(g, name, wide); if (lines.length <= 4 && lines.every((l, i) => g.measureText(l).width <= roomAt(mid + (i - (lines.length - 1) / 2) * size, size))) break big; } }
        lines.forEach((l, i) => g.fillText(l, 0, mid + (i - (lines.length - 1) / 2) * size)); g.beginPath(); g.arc(0, clamp(mid + (lines.length / 2) * size + 8, 20, 40), 2.8, 0, TAU); g.fill(); // a full stop
      } else { for (let i = 0; i < 5; i++) { const w = [56, 66, 62, 50, 26][i] * (0.85 + r() * 0.2); g.lineWidth = 3.2; g.lineCap = "round"; g.beginPath(); g.moveTo(-w / 2, -36 + i * 12.5); g.bezierCurveTo(-w / 4, -38 + i * 12.5, w / 4, -34 + i * 12.5, w / 2, -36 + i * 12.5); g.stroke(); } }
      g.restore();
    }
  };
}
/** How wide a line of text may be at this height inside the plate's thin line. */
function roomAt(y, size) { const half = (v) => (v < -6 ? 42 * Math.sqrt(Math.max(0, 1 - ((v + 6) / 47) ** 2)) : 42 - (v + 6) * 0.68); return 2 * Math.min(half(y - size * 0.34), half(y + size * 0.34)) - 4; }
function wrap(g, text, wide) { const out = []; for (const w of text.split(/\s+/)) { const last = out.at(-1); if (last !== undefined && g.measureText(`${last} ${w}`).width <= wide) out[out.length - 1] = `${last} ${w}`; else out.push(w); } return out; }

/** The eye: fine gold rays around a black slit. */
function iris(g) {
  g.fillStyle = "#000"; g.fillRect(0, 0, 92, 92); g.translate(46, 46); g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.clip(); const r = rng(40); g.fillStyle = press(120, 3); g.fillRect(-46, -46, 92, 92);
  for (let i = 0; i < 260; i++) { const a = (i / 260) * TAU + r() * 0.02, from = 5 + r() * 9, to = 20 + r() * 24; g.strokeStyle = press(70 + r() * 170, 3); g.lineWidth = 0.25 + r() * 0.55; g.beginPath(); g.moveTo(Math.cos(a) * from, Math.sin(a) * from); g.quadraticCurveTo(Math.cos(a + 0.03) * (from + to) * 0.5, Math.sin(a + 0.03) * (from + to) * 0.5, Math.cos(a) * to, Math.sin(a) * to); g.stroke(); }
  for (const [q, w, v] of [[15, 1.4, 200], [27, 0.7, 60], [41, 3, 60]]) { g.strokeStyle = press(v, 3); g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, l = q + Math.sin(a * 11) * 0.7 + Math.sin(a * 23 + 1) * 0.5; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.stroke(); }
}
function dusk(g) { g.translate(46, 46); const s = g.createRadialGradient(0, 3, 8, 0, 0, 44); s.addColorStop(0, "rgba(20,6,4,0)"); s.addColorStop(0.55, "rgba(60,14,6,.28)"); s.addColorStop(1, "rgba(18,6,5,.96)"); g.fillStyle = s; g.fillRect(-46, -46, 92, 92); }
function slit(g) { g.translate(10, 24); g.fillStyle = "#0b0706"; g.fill(path("M0,-22 C5,-12 8,-5 8,0 C8,5 5,12 0,22 C-5,12 -8,5 -8,0 C-8,-5 -5,-12 0,-22Z")); }

/** Where every plate lies. `open` is how far the eye is open. */
function rest(row, i, open) {
  const a = ((i + (row % 2) / 2) / N) * TAU, out = (row + 0.42) * STEP, long = A0 * Math.exp(out), flat = lerp(0.6 * open, 1, 1 - Math.exp(-out * 1.7)), c = Math.cos(a), s = Math.sin(a);
  const nx = c * Math.max(flat, 0.08), ny = s, l = Math.hypot(nx, ny) || 1; return [EYE[0] + c * long, EYE[1] + s * long * flat, Math.atan2(nx / l, -ny / l), (long * TAU * 1.24) / N];
}
const PLATES = (() => { const r = rng(4), all = []; for (let row = 0; row < ROWS; row++) for (let i = 0; i < N; i++) all.push({ row, i, r: [r(), r(), r(), r(), r()], name: -1 }); return all; })();
/** The stroke: through (6, 14), from the lower left to the upper right. `NORMAL` points down and right. */
const DIR = [0.829, -0.559], NORMAL = [0.559, 0.829], THROUGH = [6, 14], sideOf = (x, y) => (x - THROUGH[0]) * NORMAL[0] + (y - THROUGH[1]) * NORMAL[1];

export function* make(film, { u, k, board }) {
  const a = {}, names = [...(board?.done ?? [])].sort((p, q) => q.difficulty - p.difficulty).map((q) => q.name);
  a.scale = film.picture(sheet(130, 170, 3, scale)); a.halo = film.picture(sheet(65, 85, 2, halo)); yield; a.inside = film.picture(sheet(520, 510, 3, insides(names))); yield;
  a.iris = film.picture(sheet(92, 92, clamp(k * 1.3, 5, 9), iris)); a.dusk = film.picture(sheet(92, 92, 2, dusk)); a.slit = film.picture(sheet(20, 48, 8, slit)); a.iris2 = film.picture(sheet(92, 92, 4, (g) => { g.save(); iris(g); g.restore(); g.translate(46, 46); g.scale(0.34, 1); g.fillStyle = "#000"; g.translate(-10, -24); g.save(); slit(g); g.restore(); })); yield;
  const far = clamp(k * 0.8, 3.5, 5.5);
  Object.assign(a, yield* drawBeast(film, far * 1.25)); a.ridge = film.picture(sheet(360, 210, far, drawRidge)); yield; a.stand = film.picture(sheet(300, 150, far * 1.2, drawStand)); yield;
  a.valley = film.picture(sheet(360, 210, far, drawValley)); yield; a.span = film.picture(sheet(44, 40, far * 1.5, drawSpan)); a.ladder = film.picture(sheet(20, 66, far * 1.5, drawLadder)); a.rungs = film.picture(sheet(20, 30, far * 1.5, drawRungs)); yield;
  a.book = film.picture(sheet(64, 40, far * 1.4, (g) => drawBook(g, false))); a.line = film.picture(sheet(64, 40, far * 1.4, (g) => drawBook(g, true))); a.post = film.picture(sheet(48, 62, far * 1.4, drawFrame)); a.bell = film.picture(sheet(30, 36, far * 1.5, (g) => drawBell(g, false))); a.bellPlate = film.picture(sheet(30, 36, far * 1.5, (g) => drawBell(g, true), "#000")); a.clapper = film.picture(sheet(10, 34, far * 1.5, drawClapper)); yield;
  a.edge = film.picture(sheet(100, 168, k, edge, "#000")); a.brush = film.picture(sheet(400, 6, 4, (g) => { g.fillStyle = "#fff"; g.fill(limb([[2, 3.4], [60, 3], [200, 2.7], [340, 3], [398, 3.2]], [0.15, 1.1, 1.7, 1.2, 0.1])); })); yield;
  a.data = new Float32Array(19 * PLATES.length * 2); a.spare = new Float32Array(19 * PLATES.length * 2); warmUp(film, a.stand, a.scale); yield; return a;
}

// ---------- One picture ----------
const SMALL = 0.15, SEAT = [-40, -40], MOUTH = [-32, -14], FEET = [46, 38], WAY = Math.atan2(FEET[1] - 13 - MOUTH[1], FEET[0] - 2 - MOUTH[0]), BELL = 5.5;
const times = (c, k) => c.map((v) => v * k), mixed = (a, b, v) => a.map((x, i) => lerp(x, b[i], v));
const SPARKS = (() => { const r = rng(3); return Array.from({ length: 170 }, () => [r(), r(), r(), r(), r()]); })();
/** Turned around z, then around y, then around x, as three rows of numbers: how a plate's x and y lie in the room. */
function axes(z, y, x) { const cz = Math.cos(z), sz = Math.sin(z), cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x); return [[cz * cy, sz * cy, -sy], [cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx]]; }
function put(list, [X, Y], p, size, rest, cell, side, heat, alpha, seed, tone) { const k = size / 100, d = list.data, o = list.n++ * 19; d[o] = X[0] * k; d[o + 1] = X[1] * k; d[o + 2] = X[2] * k; d[o + 3] = Y[0] * k; d[o + 4] = Y[1] * k; d[o + 5] = Y[2] * k; d[o + 6] = p[0]; d[o + 7] = p[1]; d[o + 8] = p[2]; d[o + 9] = rest[0]; d[o + 10] = rest[1]; d[o + 11] = rest[2]; d[o + 12] = rest[3] / 100; d[o + 13] = cell; d[o + 14] = side; d[o + 15] = heat; d[o + 16] = alpha; d[o + 17] = seed; d[o + 18] = tone; }
/** A plate that lies, lifted at its point by `lift`. It turns around the end that's away from the eye. */
function lying(list, [x, y, a, size], lift, heat, alpha, seed, { side = 0, dx = 0, dy = 0, tone = 1, cell = -1 } = {}) { const A = axes(a, 0, lift), h = 0.58 * size, hx = x + Math.sin(a) * h, hy = y - Math.cos(a) * h; put(list, A, [hx + A[1][0] * h + dx, hy + A[1][1] * h + dy, A[1][2] * h], size, [x, y, a, size], cell, side, heat, alpha, seed, tone); }

export function frame(film, t, s) {
  const a = s.art, u = s.u, card = [-50, -84, 100, 168], shut = t - T.shut, whole = { clip: false, round: [-50, -84, 50, 84, 3.4] }, day = { room: [1, 1, 1], key: [0, 0, 0] };
  const v = s.alone ? 0 : s.rest ? 1 : ease.both(part(t, 0.1, 1)) - ease.both(part(t, T.shut + 0.2, T.shut + 0.72)), fire = part(t, T.fire, T.fire + 0.12) * (t < T.black ? 1 : 0);
  const shake = fire * (Math.sin(t * 91) * 0.9 + Math.sin(t * 57) * 0.8) + ring(t - T.gold - 0.04, 9, 9) * 3 + ring(t - BELL, 8, 9) * 0.6 + ring(shut, 9, 9) * 2; film.cam = s.camera(v, { y: s.rest || s.alone ? 0 : -shake, zoom: s.alone || s.rest ? 1 : 1 + 0.03 * ease.soft(part(t, T.look, T.back)) * (1 - ease.both(part(t, T.shut + 0.2, T.shut + 0.72))) });
  const z = film.cam[2], view = [(-s.W / 2 / z + film.cam[0] - s.card.x) / u, (-s.H / 2 / z + film.cam[1] - s.card.y) / u, (s.W / 2 / z + film.cam[0] - s.card.x) / u, (s.H / 2 / z + film.cam[1] - s.card.y) / u].map((q) => q), reach = Math.hypot(Math.max(-view[0], view[2]), Math.max(-view[1], view[3])) + 12;
  const cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z, big = z * u, end = ease.soft(part(shut, 0.05, 0.55)), turn = new (at(0, 0).constructor)(s.place(0, 0, s.alone ? 0 : 7 * Math.sin(part(t, 0, 0.9) * Math.PI)).ry(s.spin).m), base = at(s.card.x, s.card.y).size(u, u, u), look = s.look ?? [0, 0];
  film.light = { lamp: [s.card.x, s.card.y - 20 * u, 60 * u], key: [1, 1, 1], room: [0.5, 0.5, 0.5], reach: 90 * u }; film.glow = 1;
  if (s.turning) film.frame(s.place().ry((s.turn ** 2 * Math.PI) / 2), [-50, -84, 50, 84], 3.4);
  if (t < 1.5 || t > T.gather) { const q = part(t, T.shut, T.shut + 1); film.cloth(a.cloth, { cover: s.cover, room: t < 2 ? lerp(1, 0.26, ease.soft(part(t, 0, 0.7))) : lerp(0.3, 0.5, end), rings: [q > 0 && q < 1 ? [cx, cy, 30 * big + Math.hypot(s.W, s.H) * 0.62 * (1 - (1 - q) ** 1.7), 0.7 * (1 - q) ** 0.8] : [0, 0, 0, 0]], glint: [0.9, 0.8, 0.6], shadow: [cx, cy + 3 * big, 50 * big, 84 * big], shade: [11 * big, 0.75], hole: s.turning ? 1 : 0, slide: s.slide, spill: t < 2 ? times([0.5, 0.16, 0.04], part(t, 0.35, 0.8)) : mixed([0.3, 0.3, 0.28], [0.035, 0.025, 0.012], end), spillAt: [cx, cy, Math.max(80 * big, s.W * 0.3), 110 * big], light: { key: [0, 0, 0] } }); }
  if (s.turning) return;
  if (t < T.black) beast(film, t, s, { a, u, base, turn, card, whole, view, reach, look, fire });
  else if (t < T.gold) black(film, t, base, reach, a);
  else after(film, t, s, { a, u, base, turn, card, view, reach, shut, end, day, look });
}

// ---------- It looks at you, and breathes ----------
function beast(film, t, s, { a, u, base, turn, card, whole, view, reach, look, fire }) {
  const e = ease.both(part(t, T.back, T.wide)), Z = Math.exp(Math.log(SMALL) * e), far = (Z - SMALL) / (1 - SMALL), eye = [lerp(SEAT[0], EYE[0], far), lerp(SEAT[1], EYE[1], far)], breath = 0.5 - 0.5 * Math.cos(part(t, 0.3, T.back) * TAU * 1.5), push = 1 + 0.05 * ease.soft(part(t, T.wide, T.black)), lit_ = part(t, T.turn, 0.7);
  const ember = [2.5, 0.66, 0.12];
  if (Z < 0.66) {
    const world = base.move(FEET[0], FEET[1] - 14).size(push).move(-FEET[0], 14 - FEET[1]).move(eye[0], eye[1]).size(Z / SMALL).move(-SEAT[0], -SEAT[1]), flick = 0.86 + 0.14 * Math.sin(t * 47) * Math.sin(t * 31), glow = lerp(0.8, 1.9 * flick, fire), red = { room: times([1, 0.96, 0.92], glow), key: [0, 0, 0] };
    film.print(world, [-180, -105, 360, 210], { ink: a.ridge, clip: false, light: red });
    // It draws breath: back, and then forward.
    const pull = ease.soft(part(t, T.wide - 0.08, T.fire - 0.03)) - ease.out(part(t, T.fire - 0.02, T.fire + 0.1)) * 1.9, head = world.move(SEAT[0], SEAT[1]).move(-22, 24).rz(-0.055 * pull).move(22 - 2.4 * pull, -24 - 1.2 * pull), from = head.point(22, 30, 0), low = world.point(4, 44, 0);
    film.print(head, HEAD, { ink: a.beast, plate: a.beastPlate, kind: 4, detail: 2.2, grain: 4, clip: false, light: fire > 0.01 ? { lamp: [from[0], from[1], 26 * u], key: times([3.4, 1.5, 0.5], flick * fire), room: [0.9, 0.55, 0.42], reach: 46 * u } : { lamp: [low[0], low[1], 34 * u], key: [2.5, 1, 0.42], room: [0.8, 0.62, 0.56], reach: 74 * u }, rim: { x: 0.0025, y: 0.003, color: times([1.5, 0.5, 0.14], 0.5 + fire) } });
    const gate = head.point(7, 27, 2), ready = part(t, T.wide - 0.04, T.fire) * (1 - fire) + fire * 0.9; film.dot(gate[0], gate[1], 1, 17 * u * (0.6 + 0.4 * ready), times([2.6, 0.9, 0.2], ready * 0.8)); film.dot(gate[0], gate[1], 1, 7 * u, times([3.2, 2, 0.8], ready)); film.flush();
    if (t > T.fire - 0.02) { const q = t - T.fire, blaze = world.move(MOUTH[0], MOUTH[1]).rz(WAY); film.fire(blaze, [-6, -130, 420, 260], { way: [6 + 560 * q * (0.7 + q), 80, 14, 0.3], flow: [-24, 1], time: t, wide: 1.25 }); }
    const S = world.move(FEET[0], FEET[1]); film.print(S, [-110, -66, 300, 150], { ink: a.stand, clip: false, light: { room: mixed([0.72, 0.56, 0.5], times([1.7, 1.15, 0.72], flick), fire), key: [0, 0, 0] } });
    for (const [q, r, w, d, k] of SPARKS) {
      if (fire > 0) { const go = (q + t * (1.5 + k)) % 1, l = go * 330, side = (r - 0.5) * (20 + l * 0.75), p = world.point(MOUTH[0] + Math.cos(WAY) * l - Math.sin(WAY) * side, MOUTH[1] + Math.sin(WAY) * l + Math.cos(WAY) * side); if (Math.abs(side) > 15 || l < 70) film.dot(p[0], p[1], d * 60, (0.35 + w * 0.5) * u, times([3, 1.5, 0.4], fire), { long: 4 + k * 5, turn: WAY }); }
      else if (t > T.wide - 0.12) { const go = part(t, T.wide - 0.1 + q * 0.16, T.fire - 0.02), l = (1 - ease.in2(go)) * (16 + r * 60), b = (w - 0.5) * 2.3 + WAY; if (go > 0 && go < 1) { const g = world.point(MOUTH[0] + Math.cos(b) * l, MOUTH[1] + Math.sin(b) * l); film.dot(g[0], g[1], 2, 0.5 * u * (0.5 + d * 0.5), times([2.6, 1, 0.26], go), { long: 2 + go * 6, turn: b }); } }
    }
    film.flush();
  }
  if (Z < 0.3) return;
  // The eye, and around it everything that lies over it.
  const fade = ease.soft(part(Z, 0.3, 0.62)), open = ease.over(part(t, 0.34, 0.62), 1.2), inside = t < T.run, field = base.move(eye[0], eye[1]).size(Z, Z, Z).move(-EYE[0], -EYE[1]), C = [EYE[0] + look[0] * 4.2, EYE[1] + look[1] * 2.6], narrow = ease.both(part(t, 1.28, 1.5)), fieldClip = { clip: inside, alpha: fade };
  film.frame(turn, [-50, -84, 50, 84], 3.4); if (inside) film.print(turn, card, { ...whole, ink: film.plain, flat: [0.02, 0.012, 0.01] }); const plane = inside ? turn : field;
  const gaze = { lamp: [s.card.x - 24 * u, s.card.y - 40 * u, 50 * u], key: times([1.5, 1.2, 0.8], lit_), room: times([0.62, 0.52, 0.42], lit_), reach: 90 * u };
  if (!inside) film.print(plane, [EYE[0] - 40, EYE[1] - 30, 80, 60], { ...fieldClip, ink: film.plain, flat: [0.02, 0.012, 0.01] });
  film.print(plane, [C[0] - 40, C[1] - 40, 80, 80], { ...fieldClip, plate: a.iris, kind: 3, detail: 2, grain: 2, light: gaze }); film.print(plane, [C[0] - 40, C[1] - 40, 80, 80], { ...fieldClip, ink: a.dusk, light: { room: [1, 1, 1], key: [0, 0, 0] } });
  const wide = lerp(9.5, 2.6, narrow) * (1 + 0.1 * breath), slit = [C[0] + look[0] * 2 - wide, C[1] - 24, wide * 2, 48]; film.print(plane, slit, { ...fieldClip, ink: a.slit });
  const g1 = plane.point(C[0] - 12, C[1] - 9, 0), shine = lit_ * fade * open; film.dot(g1[0], g1[1], 1, 5.4 * u * Z, times([1.1, 1, 0.8], shine * 0.8), { long: 1.7, turn: -0.5 }); film.dot(g1[0] + 21 * u * Z, g1[1] + 15 * u * Z, 1, 2.2 * u * Z, times([0.8, 0.7, 0.5], shine * 0.6)); film.flush();
  const A = { data: a.data, n: 0 }, B = { data: a.spare, n: 0 }, run = reach / Math.max(Z, 0.3);
  for (const p of PLATES) {
    const at_ = rest(p.row, p.i, open), d = Math.hypot(at_[0], at_[1] + 6), here = Math.abs(at_[0]) < 52 + at_[3] * 0.5 && Math.abs(at_[1]) < 86 + at_[3] * 0.6, start = T.run + 0.5 * Math.min(1, d / reach) ** 0.75 + p.r[0] * 0.03, q = part(t, start, start + 0.28), wave = Math.sin(part(t - d * 0.0016, 0.35, T.back) * TAU * 1.5 - 1.2) * 0.5 + 0.5, calm = 0.05 + wave * 0.11, warm = (0.04 + 0.3 * wave * wave) * lit_; if (d - at_[3] > run * 1.3) continue;
    if (here && t < start) lying(A, at_, calm, warm, 1, p.r[1]);
    else if (t >= start) lying(B, at_, here ? calm + Math.sin(q * Math.PI) * 0.75 : lerp(2.7, calm, ease.over(q, 1.1)), warm + (1 - q) ** 2 * 1.1, here ? 1 : part(q, 0, 0.12), p.r[1]);
  }
  const more = { plate: a.scale, halo: a.halo, heat: ember, detail: 1.7, grain: 5, alpha: fade, light: { lamp: [s.card.x - 30 * u, s.card.y - 60 * u, 70 * u], key: times([0.7, 0.56, 0.46], lit_), room: times([1.9, 1.56, 1.34], lit_), reach: 190 * u } };
  film.leaves(inside ? turn.size(1, 1, u) : field, LEAF, B.data, B.n, more); if (A.n) film.leaves(turn.size(1, 1, u), LEAF, A.data, A.n, { ...more, clip: true });
  if (t < T.run + 0.12) film.print(turn, card, { plate: a.edge, kind: 4, detail: 1.6, grain: u, clip: false, alpha: 1 - part(t, T.run, T.run + 0.12), light: { room: [1.2, 1, 0.9] } });
}

/** Black, and one stroke. */
function black(film, t, base, reach, a) {
  const q = ease.out(part(t, T.black + 0.03, T.black + 0.13)), long = reach * 2.5, line = base.move(THROUGH[0], THROUGH[1]).rz(Math.atan2(DIR[1], DIR[0])); film.print(base, [-400, -300, 800, 600], { ink: film.plain, flat: [0.01, 0.009, 0.01], clip: false });
  if (q > 0) film.print(line, [-long / 2, -1.5, long * q, 3], { ink: a.brush, cut: [0, 0, q, 1], flat: [0.965, 0.933, 0.859], clip: false });
}

// ---------- And then it comes apart ----------
/** Where the ten with names hang, so that they can be read: around the edge, with room in the middle. */
function hooks(view) {
  const W = (view[2] - view[0]) / 2, H = (view[3] - view[1]) / 2, mx = (view[0] + view[2]) / 2, my = (view[1] + view[3]) / 2, slim = W < 120, r = rng(6), list = slim ? [[-0.6, -0.62], [0.03, -0.7], [0.64, -0.6], [-0.66, -0.08], [0.66, -0.02], [-0.6, 0.48], [0.62, 0.54], [0.02, 0.68], [0.02, -0.16]] : [[-0.8, -0.52], [-0.45, -0.62], [-0.1, -0.5], [0.27, -0.6], [0.7, -0.5], [-0.72, 0.42], [-0.38, 0.5], [0.04, 0.42], [0.42, 0.52], [0.78, 0.44]];
  return { size: slim ? Math.min(0.5 * W, 0.42 * H) : Math.min(0.52 * H, 0.34 * W), at: list.map(([x, y]) => [mx + x * W, my + y * H, (r() - 0.5) * 0.36]) };
}
function after(film, t, s, { a, u, base, turn, card, view, reach, shut, end, day, look }) {
  const apart = ease.out5(part(t, T.gold + 0.03, T.loose + 0.1)), slide = [-5.5 * apart, 7.5 * apart], off = (side) => { const k = side > 0 ? slide[0] : slide[1], n = side * 2.6 * apart; return [DIR[0] * k + NORMAL[0] * n, DIR[1] * k + NORMAL[1] * n]; }, open = 1 - 0.97 * ease.both(part(t, T.gold + 0.06, T.loose - 0.04)), dark = 1 - ease.soft(part(t, T.loose + 0.06, T.loose + 0.95)), close = ease.both(part(t, T.gather + 0.02, T.shut - 0.12));
  const box = [lerp(view[0] - 3, -50, close), lerp(view[1] - 3, -84, close), lerp(view[2] + 3, 50, close), lerp(view[3] + 3, 84, close)], gold = part(t, T.gold, T.gold + 0.16), light = Math.max(lerp(0.34, 0.98, ease.soft(part(t, T.loose + 0.1, T.mend + 0.15))), 0.8 * (1 - part(t, T.loose + 0.02, T.loose + 0.3))); // through the gap it's bright already
  film.frame(shut > -0.05 ? turn : base, box, 3.4 * close);
  if (shut < 0.75) morning(film, t, s, { a, base, u, light });
  // Two halves, and between them the day.
  const list = { data: a.data, n: 0 }, line = base.move(THROUGH[0], THROUGH[1]).rz(Math.atan2(DIR[1], DIR[0])), spark = Math.exp(-Math.max(0, t - T.gold - 0.1) * 2.2) * gold;
  if (dark > 0) {
    for (const side of [-1, 1]) { const [dx, dy] = off(side), p = base.move(THROUGH[0] + dx, THROUGH[1] + dy).rz(Math.atan2(DIR[1], DIR[0])); film.print(p, side > 0 ? [-500, 0, 1000, 500] : [-500, -500, 1000, 500], { ink: film.plain, flat: [0.016, 0.014, 0.016], clip: false, alpha: dark }); }
    if (open > 0.04) { const list = { data: a.spare, n: 0 }, flat = [EYE[0] + look[0] * 4.2, EYE[1] + look[1] * 2.6, 0, 100], X = [[1, 0, 0], [0, 1, 0]]; for (const k of [-1, 1]) { const [dx, dy] = off(k); put(list, X, [flat[0] + dx, flat[1] + dy, 0], 100, flat, -1, k, 0, 1, 0.5, 1); } film.leaves(base, [-40, -40, 80, 80], list.data, list.n, { plate: a.iris2, halo: a.halo, cut: [...THROUGH, ...NORMAL], detail: 2, grain: 2, alpha: dark, light: { room: times([0.8, 0.62, 0.42], gold * open), key: [0, 0, 0] } }); }
  }
  plates(list, t, s, { view, reach, open, off, a });
  const calm = ease.soft(part(t, T.loose, T.loose + 0.4)), lamp = base.point(THROUGH[0], THROUGH[1]), pile = () => film.leaves(base, LEAF, list.data, list.n, { plate: a.scale, halo: a.halo, back: a.inside, cells: CELLS, detail: 1.7, grain: 5, cut: [...THROUGH, ...NORMAL], light: { lamp: [lerp(lamp[0], s.card.x - 40 * u, calm), lerp(lamp[1], s.card.y - 60 * u, calm), lerp(24, 90, calm) * u], key: mixed(times([3.6, 2.2, 0.9], gold * (1 - 0.72 * part(t, T.loose, T.loose + 0.1))), [0.34, 0.33, 0.3], calm), room: times(mixed(times([1.15, 0.92, 0.72], gold), [0.8, 0.8, 0.79], calm), 1 - 0.55 * part(t, T.loose - 0.02, T.loose + 0.06) * (1 - ease.soft(part(t, T.loose + 0.2, T.loose + 0.6)))), reach: lerp(95, 130, calm) * u } });
  const under = t > T.loose + 0.1; if (!under) pile();
  // The stroke turns to gold, and runs out of the window at both ends.
  const width = lerp(3, 1.4, apart) * (1 - part(t, T.loose + 0.3, T.loose + 0.75)), long = reach * 2.5; if (width > 0.05 && t < T.loose + 1) for (const side of [-1, 1]) { const [dx, dy] = off(side), fade = 1 - part(t, T.loose + 0.1, T.loose + 0.7); film.print(line.move(0, 0).move(dx * DIR[0] + dy * DIR[1], dx * NORMAL[0] + dy * NORMAL[1]), [-long / 2, -width / 2, long, width], { ink: a.brush, flat: mixed([0.965, 0.933, 0.859], [2.9, 1.75, 0.5], gold), clip: false, alpha: fade }); }
  if (under && t <= T.shut - 0.36) pile();
  for (const [q, r, w, d, k] of SPARKS) { const age = t - T.gold - 0.03 - q * 0.1, l = (r - 0.5) * long, side = w < 0.5 ? -1 : 1, go = 1 - Math.exp(-4 * age), away = side * go * (4 + d * 26), x = THROUGH[0] + DIR[0] * (l + go * side * -18) + NORMAL[0] * away, y = THROUGH[1] + DIR[1] * (l + go * side * -18) + NORMAL[1] * away + age * age * 6; if (age > 0 && age < 0.9) { const p = base.point(x, y); film.dot(p[0], p[1], d * 50, (0.3 + k * 0.5) * u * (1 - age), times([3, 1.9, 0.6], (1 - part(age, 0.3, 0.9)) * 0.9), { long: 1 + 5 * Math.exp(-age * 5), turn: Math.atan2(DIR[1], DIR[0]) + (side > 0 ? 0.5 : -0.5) }); } }
  film.flush();
  if (spark > 0.01) { film.rays = { on: 0.5 * spark, x: (lamp[0] - film.cam[0]) * film.cam[2], y: (lamp[1] - film.cam[1]) * film.cam[2], long: 0.5 }; }
  if (close > 0.6 && shut < 0.75) film.print(turn, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, alpha: part(close, 0.7, 0.95), light: { room: [0.8, 0.8, 0.8] } });
  if (t > T.shut - 0.36) { finish(film, shut, s, turn, { come: part(t, T.shut - 0.36, T.shut - 0.04), gap: 1, far: 74, free: true, light: [1.5, 1.4, 1.2], hot: [2.2, 1.5, 0.6] }); pile(); }
}
/** Every plate for itself: it lies, comes loose, hangs in the air, and gathers on the shoulders. */
function plates(list, t, s, { view, reach, open, off }) {
  const H = hooks(view), W = view[2] - view[0], tall = view[3] - view[1], mx = (view[0] + view[2]) / 2, my = (view[1] + view[3]) / 2, flying = t >= T.loose;
  // The plate nearest to each hook gets its name.
  const where = PLATES.map((p) => rest(p.row, p.i, open)), still = PLATES.map((p) => rest(p.row, p.i, 0.03)); for (const p of PLATES) p.name = -1;
  H.at.forEach((h, n) => { let best = null, near = 1e9; PLATES.forEach((p, i) => { const q = still[i], d = Math.hypot(q[0] - h[0], q[1] - h[1]) + Math.abs(q[3] - 24) * 1.2; if (p.name < 0 && p.row > 0 && Math.abs(sideOf(q[0], q[1])) > q[3] * 0.75 && d < near) { near = d; best = p; } }); if (best) best.name = n; });
  const fly = [];
  PLATES.forEach((p, i) => {
    const q = where[i], dist = sideOf(q[0], q[1]), side = dist > 0 ? 1 : -1, cut = Math.abs(dist) < q[3] * 0.75; if (Math.hypot(q[0], q[1]) - q[3] > reach + 30) return;
    const begin = T.loose + Math.abs(dist) / 900 + p.r[0] * 0.07, age = t - begin;
    if (age <= 0) { for (const k of cut ? [-1, 1] : [side]) { const [dx, dy] = off(k); lying(list, q, 0.03, 0, 1, p.r[1], { side: cut ? k : 0, dx, dy }); } return; }
    for (const k of cut ? [-1, 1] : [side]) fly.push([p, q, k, cut, age, i]);
  });
  const made = fly.map(([p, q, k, cut, age, i]) => {
    const [dx, dy] = off(k), named = p.name >= 0, r = p.r, out = !named && q[3] > 22, f = 1 - Math.exp(-(named ? 6.2 : 4.6) * age), leave = ease.both(part(t, T.mend - 0.14, T.mend + 0.34)), from = [q[0] + dx, q[1] + dy];
    let goal, size, spinY, spinX = 0, turn, z;
    if (named) { const h = H.at[p.name], away = 1 + 0.42 * leave; goal = [mx + (h[0] - mx) * away, my + (h[1] - my) * away - 4 * leave]; size = lerp(q[3], H.size * lerp(1, 0.55, leave), f); spinY = Math.PI * (1 - Math.exp(-5.4 * age) * Math.cos(3.2 * age)) + 0.1 * Math.sin(age * 2.6 + r[1] * 6) + leave * 2.2 * (r[2] - 0.5); spinX = 0.1 * Math.sin(age * 2 + r[3] * 6) + 0.9 * Math.exp(-7 * age) * Math.sin(age * 9); turn = h[2]; z = 20 + 16 * Math.sin(Math.min(1, age * 2.4) * Math.PI) * (1 + r[4]); }
    else { const a = Math.atan2(q[1] - THROUGH[1] + NORMAL[1] * k * 16, q[0] - THROUGH[0] + NORMAL[0] * k * 16), l = Math.hypot(q[0], q[1]); goal = out ? [q[0] + Math.cos(a) * (l * 0.9 + 110) + k * NORMAL[0] * 50, q[1] + Math.sin(a) * (l * 0.9 + 110) + k * NORMAL[1] * 50 + 8 * age] : [mx + (r[0] - 0.5) * W * 1.05, my + (r[2] - 0.5) * tall * 1.05 + age * 3]; size = lerp(q[3], out ? q[3] * 1.1 : 6.5 + r[3] * 7.5, f); spinY = (r[4] < 0.5 ? -1 : 1) * (f * (4 + r[1] * 4) + age * 1.6); spinX = (r[2] - 0.5) * 2.4 * f + age * 0.8; turn = q[2] + (r[0] - 0.5) * 3 * f; z = out ? 70 * f : (r[4] * 26 - 16) * f; }
    let P = [lerp(from[0], goal[0], f), lerp(from[1], goal[1], f), z], alpha = 1, zTurn = named ? q[2] + near(turn - q[2]) * f : turn;
    // Home: in a curve onto the shoulders, where they lie over each other again. What finds no place there is gone.
    const seat = CLOAK[i], g = ease.both(part(t, T.gather + 0.02 + r[1] * 0.14, T.shut - 0.16 + r[1] * 0.12));
    if (g > 0) {
      const home = seat ?? [(r[2] - 0.5) * 90, 66 + r[3] * 20, 0], swing = Math.sin(g * Math.PI) * 30; P = [lerp(P[0], home[0], g) + Math.sign(P[0] || 1) * swing * 0.5, lerp(P[1], home[1], g) + swing * 0.7, lerp(P[2], 4 + (seat ? seat[3] : 0), g)];
      size = lerp(size, seat ? 15 : 5, ease.out(g)); spinY = lerp(spinY, TAU * Math.round(spinY / TAU), g); spinX = lerp(spinX, 0, g); zTurn = lerp(near(zTurn), seat ? seat[2] : 0, g); alpha = seat ? 1 - part(t, T.shut + 0.05, T.shut + 0.2) : 1 - part(g, 0.6, 0.9);
    }
    return { P, size, A: axes(zTurn, spinY, spinX), rest: q, cell: named ? p.name : 10 + (i % 2), cut: cut ? k : 0, alpha, seed: r[1], tone: 1 };
  });
  made.sort((m, n) => m.P[2] - n.P[2]); for (const m of made) if (m.alpha > 0.01) put(list, m.A, m.P, m.size, m.rest, m.cell, m.cut, 0, m.alpha, m.seed, m.tone);
}
/** Where some of them end: 3 rows over both shoulders, lower rows first. By number of the plate. */
const CLOAK = (() => { const out = {}, r = rng(15), free = PLATES.map((p, i) => i).filter((i) => PLATES[i].row < 8); for (let row = 0; row < 3; row++) for (let n = 0; n < 13 - row; n++) { const x = (n - (12 - row) / 2) * 7.4; if (Math.abs(x) < 9 + row * 3) continue; out[free.splice(Math.floor(r() * free.length), 1)[0]] = [x, 55 - row * 5.4 + (Math.abs(x) / 46) ** 2 * 5, -x * 0.008, row * 1.5]; } return out; })();
const near = (a) => a - TAU * Math.round(a / TAU);

/** The valley, and four things that were never finished. */
function morning(film, t, s, { a, base, u, light }) {
  const room = { room: times([0.97, 0.98, 1], light), key: [0, 0, 0] }, how = { light: room }, hot = (from) => { const q = t - from; return q > 0 ? 1 + 1.3 * Math.exp(-7 * q) : 1; };
  film.print(base, [-180, -105, 360, 210], { ...how, ink: a.valley });
  const span = ease.in2(part(t, T.mend, T.mend + 0.2)) * 0.5; if (span > 0) { const warm = { ...how, tint: times([1, 0.95, 0.85], hot(T.mend + 0.2)), ink: a.span }; film.print(base, [-22, 0, 44 * span, 40], { ...warm, cut: [0, 0, span, 1] }); film.print(base, [22 - 44 * span, 0, 44 * span, 40], { ...warm, cut: [1 - span, 0, 1, 1] }); }
  film.print(base, [44, -44, 20, 66], { ...how, ink: a.ladder }); for (let i = 0; i < 4; i++) { const from = T.mend + 0.18 + i * 0.05, q = part(t, from, from + 0.07); if (q > 0) { const y0 = (19.6 - i * 5.3) / 30, y1 = (25.2 - i * 5.3) / 30; film.print(base.move(0, -3 * (1 - ease.out(q))), [44, -44 + y0 * 30, 20, (y1 - y0) * 30], { ...how, ink: a.rungs, cut: [0, y0, 1, y1], alpha: q, tint: times([1, 0.95, 0.85], hot(from + 0.07)) }); } }
  film.print(base, [-86, 50, 70.4, 44], { ...how, ink: a.book }); const line = ease.both(part(t, T.mend + 0.36, T.mend + 0.54)), c0 = 36 / 64, c1 = lerp(c0, 61 / 64, line); if (line > 0) film.print(base, [-86 + c0 * 70.4, 50, (c1 - c0) * 70.4, 44], { ...how, ink: a.line, cut: [c0, 0, c1, 1] });
  film.print(base, [36, 33, 48, 62], { ...how, ink: a.post }); const q = t - BELL, swing = q > 0 ? 0.42 * Math.exp(-1.1 * q) * Math.sin(q * 9) : 0, hang = base.move(60, 43).rz(swing), tongue = base.move(60, 43).rz(q > 0 ? swing * 1.7 : lerp(0.5, 0.3, part(t, BELL - 0.1, BELL))), lamp = base.point(40, 20);
  if (t > BELL - 0.1) film.print(tongue, [-5, 2, 10, 34], { ...how, ink: a.clapper, alpha: part(t, BELL - 0.1, BELL - 0.04) }); film.print(hang, [-15, 0, 30, 36], { ink: a.bell, plate: a.bellPlate, kind: 3, detail: 2, grain: 4, light: { lamp: [lamp[0], lamp[1], 40 * u], key: times([1, 0.95, 0.85], light * (1 + 1.2 * Math.exp(-4 * Math.max(0, q)) * (q > 0 ? 1 : 0))), room: times([0.8, 0.8, 0.8], light), reach: 80 * u } });
}
