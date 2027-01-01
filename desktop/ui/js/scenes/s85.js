// Level 85.
import { at, lerp, part, ease, rng, clamp, ring, track, TAU } from "./film.js";
import { sheet } from "./ink.js";
import { warmUp, edge } from "./s10.js";
import { FEATHER, LIST, COUNT, SEVEN, CROWN, drawFeather, drawHalo, drawStar, drawHair, drawPen, standing, put, bend, turned, curve, dots } from "./s85-a.js";
import { standing as figure, standingSteps, tallest } from "../hero/pieces.js";
import { gearAt } from "../legend/data.js";

export const needs = ["leaf", "deep", "prick"];
/** Its still picture fills the whole window. */
export const WIDE = true;
/** At the end the night stays behind the card, as far as the window goes. The words have a place in it where no star shines. */
export const SKY = true;
export const TIMES = { turn: 0.28, deep: 0.62, first: 1.74, gather: 3.14, crown: 3.6, birds: 3.9, close: 4.94, shut: 5.2, open: 5.44, wide: 5.88, call: 6.0, called: 6.82, day: 6.72, words: 6.48, end: 8, still: 5.96 };
const T = TIMES, CALLS = [0, 0.36, 0.58, 0.78, 0.95, 1.1, 1.23].map((v) => T.first + v);
export const sounds = [
  [0.02, "card"], [0.34, "deep", 1.9], [0.6, "specks", 1.1], ...CALLS.map((t, i) => [t, "star", i]), [T.gather + 0.06, "gather", T.crown - T.gather], [T.crown, "crown"], [T.birds + 0.04, "paper", 1],
  // It holds its breath.
  [T.close, "fold"], [T.open - 0.02, "unfurl"], [T.call + 0.3, "calls", 0.95], [T.day, "dusk", 1],
];
const WARM = [0.62, 0.40, 0.19], COLD = [0.30, 0.42, 0.78], times = (c, k) => c.map((v) => v * k), mixed = (a, b, v) => a.map((x, i) => lerp(x, b[i], v));
const CARD = [-50, -84, 50, 84], MAN = [-26, -20.5, 52, 76], STAND = 71.4, TALL = 60 / 900, EYE = [0, 8], HOME = 23; // the hero's box, measured from the crown's middle
const FACE = [1.9, 4.6], BIG = 3.8; // where the crown's middle is on the big card, and how much larger it is there

export function* make(film, { u, k, look }) {
  const a = {}, near = clamp(k * 1.1, 4.5, 7);
  a.feather = film.picture(sheet(20, 90, 8, (g) => drawFeather(g, 1))); yield; a.halo = film.picture(sheet(20, 90, 3, drawHalo)); a.star = film.picture(sheet(24, 24, 8, drawStar)); a.hair = film.picture(sheet(16, 4, 8, drawHair)); a.pen = film.picture(sheet(14, 84, near * 1.4, drawPen[0])); a.penPlate = film.picture(sheet(14, 84, near * 1.4, drawPen[1], "#000")); a.edge = film.picture(sheet(100, 168, k, edge, "#000")); yield;
  // The hero from behind: as until now, and in what's new. What's large lies around the hero stays away, because the wings need that place.
  const z = near * 1.6, before = gearAt(84).worn, up = tallest(look) - tallest({ ...look, limbs: null }), opt = { back: true, k: TALL * z, x: (-MAN[0] - 225 * 1.0106 * TALL) * z, y: (-MAN[1] - (900 - 862 * 1.0106 + 118 * 1.0106 - up) * TALL) * z }, W = MAN[2] * z, H = MAN[3] * z;
  for (const [name, worn] of [["old", { ...look, companion: null, back: null, head: before.head }], ["fresh", { ...look, companion: null, back: null }]]) { for (const step of standingSteps(worn, W, H, opt, [14, 120])) { const all = step(); yield; if (all) break; } const d = figure(worn, W, H, opt); a[name] = film.picture(d.ink); yield; a[`${name}Plate`] = d.plate && film.picture(d.plate); yield; }
  a.data = new Float32Array(19 * COUNT); a.lights = new Float32Array(32); a.dots = dots(0, HOME); yield;
  warmUp(film, a.fresh, a.freshPlate ?? a.edge); const o = at(0, 0), how = { lights: a.lights, tide: [-9, 1], card: CARD, warm: WARM, cold: COLD }; film.sow(new Float32Array(a.dots.flat())); film.begin(); film.deep(o, [-9, -9, 18, 18], { ...how, now: [1, 1, 1] }); film.pricks(o, { ...how, eye: [0, 0, 1], wind: [0, 0, 0, 0], now: [1, 1, 1, 1] }); put(a.data, 0, LIST[0], [0, 0, 0, 9, 0], 0); film.leaves(o, FEATHER, a.data, 1, { plate: a.feather, halo: a.halo }); film.end(); yield; return a;
}

// ---------- Where everything is ----------
const VIEW = [[T.gather, { x: 0, y: EYE[1] + (HOME - EYE[1]) * 1.08, z: 1.08 }], [T.crown, { x: 0, y: 8, z: 1.56 }], [T.birds, { x: 0, y: 7, z: 1.62 }, (v) => v], [T.close, { x: 0, y: -12, z: 1.94 }], [T.shut, { x: 0, y: -26, z: 2.2 }], [T.open - 0.14, { x: 0, y: -27, z: 2.25 }, (v) => v], [T.open, { x: 0, y: -25, z: 2.16 }, ease.soft], [T.wide, { x: FACE[0] * 0.7, y: FACE[1] * 0.7, z: BIG * 0.7 }, (v) => ease.over(v ** 1.45, 1.2)], [T.call + 0.06, { x: FACE[0] * 0.712, y: FACE[1] * 0.712, z: BIG * 0.712 }, (v) => v], [T.call + 0.72, { x: FACE[0], y: FACE[1], z: BIG }]];
/** Where the crown's middle is, and how large the hero is. Everything else in the sky is further away and moves less. */
function view(t) { if (t > T.gather) { const v = track(VIEW, t); return { C: [v.x, v.y], Z: v.z, eye: [...EYE, 1.08 + (Math.min(v.z, BIG * 0.7) - 1.08) * 0.62] }; } const z = 1 + 0.08 * ease.soft(part(t, T.deep, T.gather)); return { C: [0, EYE[1] + (HOME - EYE[1]) * z], Z: z, eye: [...EYE, z] }; }
const settled = (t) => 1 - ease.both(part(t, T.open, T.wide));
/** One of the seven: where it is, how large, and how bright. */
function seven(t, i, { C, Z }) {
  const on = t - CALLS[i], wait = Math.abs(i - 3) * 0.022, q = part(t, T.gather + wait, T.crown - 0.06 + wait), g = ease.both(q), lift = -5 * Math.sin(Math.min(1, q * 2.6) * Math.PI) * (q < 0.385 ? 1 : 0), tilt = -0.052 * (1 - settled(t)), [cx, cy, r] = CROWN[i], A = SEVEN[i], x = cx * Math.cos(tilt) - cy * Math.sin(tilt), y = cx * Math.sin(tilt) + cy * Math.cos(tilt);
  return { x: C[0] + lerp(A[0], x, g) * Z, y: C[1] + (lerp(A[1], y, g) + lift) * Z, r: lerp(i === 3 ? 6.4 : i % 2 ? 5 : 4.3, r * Z * 1.06, g) * ease.over(part(on, 0, 0.16), 2.4), on: on < 0 ? 0 : 1, flash: on < 0 ? 0 : Math.exp(-on * 6), g };
}
/** How bright the crown is: it holds its breath before the wings open. */
const breath = (t) => 1 + 0.5 * Math.exp(-Math.max(0, t - T.crown) * 5) * (t > T.crown - 0.02 ? 1 : 0) - 0.62 * ease.both(part(t, T.close + 0.05, T.shut)) * (1 - ease.out(part(t, T.open, T.open + 0.14))) + 0.9 * (t > T.open ? Math.exp(-(t - T.open) * 4) : 0);

// ---------- One picture ----------
export function frame(film, t, s) {
  const a = s.art, u = s.u; if (s.alone || s.rest) return quiet(film, s, a);
  const v = ease.both(part(t, 0.1, 0.84)) - ease.both(part(t, T.call + 0.06, T.call + 0.72)); film.cam = s.camera(v, { y: -ring(t - T.open - 0.1, 6, 8) * 3 * (t > T.open + 0.1) });
  const z = film.cam[2], box = [(-s.W / 2 / z + film.cam[0] - s.card.x) / u, (-s.H / 2 / z + film.cam[1] - s.card.y) / u, (s.W / 2 / z + film.cam[0] - s.card.x) / u, (s.H / 2 / z + film.cam[1] - s.card.y) / u], X = s.W / 2 / s.near / u, Y = s.H / 2 / s.near / u, o = { u, z, box, X, Y, base: at(s.card.x, s.card.y).size(u, u, u), V: view(t) };
  sow(film, a, o, s, t); film.light = { lamp: [s.card.x - 20 * u, s.card.y - 50 * u, 80 * u], key: [1, 1, 1], room: [0.6, 0.6, 0.6], reach: 110 * u }; film.glow = 1;
  const turn = new (at(0, 0).constructor)(s.place(0, 0, 7 * Math.sin(part(t, 0, 0.9) * Math.PI)).ry(s.spin).m), night = ease.soft(part(t, 0.4, T.deep + 0.24)), dusk = ease.soft(part(t, 0.02, 0.62));
  if (s.turning) film.frame(s.place().ry((s.turn ** 2 * Math.PI) / 2), CARD, 3.4);
  const cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z, big = z * u;
  if (night < 1) film.cloth(a.cloth, { cover: s.cover, room: lerp(1, 0.04, dusk), glint: times([0.22, 0.15, 0.06], 1 - dusk), shadow: [cx, cy + 3 * big, 50 * big, 84 * big], shade: [13 * big, 0.7], hole: s.turning ? 1 : 0, slide: s.slide, light: { key: [0, 0, 0] } });
  if (s.turning) return;
  lights(t, s, a, o); const how = { lights: a.lights, tide: [-99, 1], card: CARD, warm: WARM, cold: COLD }, far = ease.soft(part(t, T.open, T.called));
  const whole = [box[0] - 2, box[1] - 2, box[2] - box[0] + 4, box[3] - box[1] + 4], lit = t < 2 ? part(t, T.turn, 0.5) : 1;
  if (night < 1) { film.deep(turn, [-50, -84, 100, 168], { ...how, now: [1, 0, 0] }); film.print(turn, [-50, -84, 100, 168], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, alpha: 1 - night, light: { room: times([0.9, 0.9, 0.9], lerp(1, 0.1, dusk) * lit) } }); }
  film.deep(o.base, whole, { ...how, now: [night, far, 0] });
  const gust = part(t, T.open + 0.02, T.open + 0.75); if (!s.bare) film.pricks(night < 1 ? turn : o.base, { ...how, eye: o.V.eye, wind: [0, -10, ease.out(gust) * 230, gust > 0 && gust < 1 ? 15 * (1 - gust) ** 0.7 : 0], now: [t, 1, 1, night] });
  if (t < T.open) hero(film, t, s, a, o);
  if (t > T.birds) feathers(film, t, s, a, o);
  if (t < T.end) crown(film, t, s, a, o);
}

/** All lights on the metal: the lamp that follows the pointer, and the seven. */
function lights(t, s, a, { u, z, X, V }) {
  const L = a.lights, w = Math.min(1, X / 86), p = part(t, 0.3, 1.74), [x, y] = curve([[0, -2], [-30 * w, -26], [-22 * w, -62], [24 * w, -58], [33 * w, -20], [-10, 13]], p * 0.7 + ease.soft(p) * 0.3);
  // Whoever moves the pointer leads the lamp.
  const px = ((s.look[0] * s.W) / 2 / z + (film0(s)[0] - s.card.x)) / u, py = ((s.look[1] * s.H) / 2 / z + (film0(s)[1] - s.card.y)) / u, m = 0.6 * ease.soft(part(Math.hypot(...s.look), 0.05, 0.3));
  L.set([lerp(x, px, m), lerp(y, py, m), 40, ease.soft(part(t, 0.3, 0.8)) * (1 - ease.soft(part(t, T.first + 0.3, T.gather)))], 0);
  const b = breath(t); for (let i = 0; i < 7; i++) { const q = seven(t, i, V); L.set([q.x, q.y, lerp(24, 60, q.g), q.on * lerp(0.42 + 0.75 * q.flash, 0.11 * b * (t > T.open ? 1 - 0.55 * part(t, T.open + 0.2, T.wide + 0.4) : 1), q.g)], 4 + i * 4); }
}
const film0 = (s) => s.camera(1);

/** The one with the pen, seen from behind, and how the old clothes become the new ones when the crown comes. */
function hero(film, t, s, a, { u, base, V }) {
  const { C, Z } = V, L = a.lights, p = base.move(...C).size(Z), come = ease.soft(part(t, 1.0, 1.7)) * (1 - ease.soft(part(t, T.shut - 0.13, T.shut - 0.03))), lamp = base.point(L[0], L[1], 0), all = part(t, T.first, T.gather), b = breath(t), sky = t < T.first ? 0 : Math.min(1, CALLS.reduce((n, c) => n + (t > c ? 0.13 + 0.25 * Math.exp(-(t - c) * 6) : 0), 0)) * (t > T.crown ? b : 1);
  const top = base.point(C[0], C[1] - lerp(46, 16, ease.both(part(t, T.gather, T.crown))) * Z, 0), cold = { lamp: [top[0], top[1], 26 * u], key: times([0.62, 0.84, 1.45], sky * 1.9), room: times([0.05, 0.065, 0.11], sky + 0.1), reach: 52 * u * Z }, warm = { lamp: [lamp[0], lamp[1], 30 * u], key: times([1.5, 1.0, 0.5], L[3]), room: [0.012, 0.012, 0.016], reach: 30 * u };
  const k = ease.soft(part(all, 0.1, 0.6)), light = { lamp: mixed(warm.lamp, cold.lamp, k), key: mixed(warm.key, cold.key, k), room: mixed(warm.room, cold.room, k), reach: lerp(warm.reach, cold.reach, k) }, how = { kind: 3, worn: true, detail: 1.5, grain: u, soak: 0, clip: false, cut: [0, 0, 1, STAND / MAN[3]], light, alpha: come, rim: { x: 0, y: -0.006, color: times([0.5, 0.72, 1.35], Math.min(1.5, sky * 1.5) * k) } };
  pen(film, t, s, a, p, { ...light, key: times(light.key, lerp(1, 0.45, k)) }, come * ease.soft(part(t, 1.42, 1.7)) * (1 - ease.soft(part(t, T.gather + 0.12, T.crown))));
  const box = [MAN[0], MAN[1], MAN[2], STAND], change = part(t, T.crown - 0.04, T.crown + 0.4), run = ease.out(change) * 84;
  if (change < 1) film.print(p, box, { ...how, ink: a.old, plate: a.oldPlate });
  if (change > 0) film.print(p, box, { ...how, ink: a.fresh, plate: a.freshPlate, ...(change < 1 ? { wave: [0, -14, run, 7], uncover: true, heat: times([0.5, 0.8, 1.7], 1 - change) } : {}) });
}
function pen(film, t, s, a, p, light, alpha) {
  // It points at each star, a little before that star answers.
  const from = [3, 15], to = ([x, y]) => Math.atan2(x - from[0], -(y - from[1])), keys = [[1.3, to(SEVEN[0]) - 0.3], [T.first - 0.02, to(SEVEN[0]), ease.in2], [T.first + 0.2, to(SEVEN[0])]]; for (let i = 1; i < 7; i++) keys.push([CALLS[i] - 0.015, to(SEVEN[i]), (v) => ease.over(v, 1.2)]); keys.push([T.gather + 0.02, 0.1, ease.both], [T.crown, 0.02, ease.both]);
  const turn = track(keys, t, lerp), down = ease.both(part(t, T.gather + 0.08, T.crown)), tail = 64, push = 2.6 * ease.out(part(t, T.first - 0.12, T.first)) * (1 - ease.soft(part(t, T.first + 0.05, T.first + 0.2))) - 3;
  film.print(p.move(from[0] - 2 * down, from[1] + 15 * down).rz(turn).move(0, -push), [-7, -44, 14, tail], { cut: [0, 0, 1, tail / 84], ink: a.pen, plate: a.penPlate, kind: 3, detail: 1.4, clip: false, light, alpha, tint: mixed([1, 1, 1], [0.62, 0.78, 1.3], part(t, T.first + 0.3, T.first + 0.9)) });
}

/** The seven, and the hairs of light between them. `b`: how bright, `fade`: how much of it the drawing doesn't show by itself yet. */
function crown(film, t, s, a, { u, base, V }) { shine(film, a, u, base, CROWN.map((_, i) => seven(t, i, V)), { b: breath(t), fade: 1 - ease.soft(part(t, T.day + 0.2, T.end - 0.35)), join: (i) => ease.out(part(t, CALLS[i] + 0.05, CALLS[i + 1])) }); }
function shine(film, a, u, base, all, { b, fade, join = () => 1 }) {
  const day = { room: [1, 1, 1], key: [0, 0, 0] }, z = film.cam[2] * u;
  for (let i = 0; i < 6; i++) { const A = all[i], B = all[i + 1], q = join(i); if (q <= 0) continue; const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy), skip = Math.min(A.r, l * 0.3) * 0.7, len = Math.max(0, (l - skip * 2) * q), wide = Math.max(1.5 / z, 0.26); film.print(base.move(A.x, A.y).rz(Math.atan2(dy, dx)), [skip, -2 * wide, len, 4 * wide], { ink: a.hair, clip: false, tint: [0.72, 0.86, 1.25], alpha: 0.8 * fade * lerp(1, b, A.g), light: day }); }
  for (const q of all) { if (!q.on) continue; const n = lerp(1, clamp(b, 0.3, 1.4), q.g), p = base.point(q.x, q.y); film.dot(p[0], p[1], 1, q.r * 1.9 * u, times([0.20, 0.30, 0.62], n * (1 + 1.6 * q.flash) * (0.35 + 0.65 * fade))); film.flush(); film.print(base.move(q.x, q.y), [-q.r * 1.09, -q.r * 1.09, q.r * 2.18, q.r * 2.18], { ink: a.star, clip: false, alpha: fade * clamp(n * 1.3, 0.6, 1), tint: times(mixed([0.42, 0.62, 1.25], [1.1, 1.2, 1.4], clamp(n)), (0.35 + 0.65 * n) * (1 + 0.9 * q.flash)), light: day }); }
}

/** When each feather comes, and when it leaves again. */
const PLAN = (() => { const r = rng(21); return LIST.map((f) => { const order = f.k * 0.34 + (1 - f.q) * 0.1 + r() * 0.3, land = lerp(4.32, 4.9, clamp(order / 1.08)); return { land, go: land - 0.5 - 0.1 * r(), y0: lerp(-70, 70, r()), up: (r() - 0.5) * 40, s: r(), r: r() }; }); })();
function flight(film, t, f, p, o) {
  const q = part(t, p.go, p.land), { X, V } = o, e = ease.out(q) * 0.45 + ease.soft(q) * 0.55, end = standing(f, { half: 0, ...V, X }, 0, t), [x, y, turn, long, roll] = end, mid = [x + (Math.sin(turn) * long) / 2, y + (Math.cos(turn) * long) / 2], start = [f.m * (X + 24), p.y0], c1 = [f.m * X * 0.5, p.y0 * 0.6 - 34 + p.up], c2 = [f.m * (30 + 22 * p.s), y - 44 + p.up * 0.5];
  const [cx, cy, way] = bend(start, c1, c2, mid, e), sit = ease.soft(part(q, 0.62, 1)), dir = turned(way, turn, sit), l = lerp(24 + 8 * p.r, long, ease.soft(part(q, 0.5, 1))), flap = (1 - sit) * Math.sin(t * (30 + 8 * p.s) + p.r * 9) * 1.05, sw = Math.sin(t * 7 + p.s * 2.4) * 5 * (1 - sit);
  return [cx - (Math.sin(dir) * l) / 2, cy + sw - (Math.cos(dir) * l) / 2, dir, l, roll + flap];
}
/** Every feather's own star: outside the card, and not two at the same place. And what lies around that star lights up after it. */
function sow(film, a, { X, Y, u }, s, t) {
  const late = t > T.crown, rest = s.camera(0), key = [X, Y, s.card.x, s.card.y, +late].map((v) => v.toFixed(1)).join(); if (a.sown === key) return; a.sown = key; if (!late) { film.sow(new Float32Array(a.dots.flat())); return; }
  // Where the words will stand, no star shines.
  const k = u * rest[2], at_ = (px, n) => (px / rest[2] + rest[n] - (n ? s.card.y : s.card.x)) / u, side = s.W / 2 - s.card.x - s.card.w / 2 >= 290, words = side ? [56, -10 - 158 / k, at_(s.W / 2, 0) + 9, -10 + 158 / k] : [at_(-s.W / 2, 0) - 9, at_(s.H / 2, 1) - 170 / k, at_(s.W / 2, 0) + 9, at_(s.H / 2, 1) + 9], quiet = (x, y, m = 0) => x > words[0] - m && x < words[2] + m && y > words[1] - m && y < words[3] + m;
  const r = rng(5), { eye } = view(T.end), all = a.dots.map((d) => [...d]), spot = all.map(([x, y, , d]) => { const k = 1 + (eye[2] - 1) * d; return [eye[0] + (x - eye[0]) * k, eye[1] + (y - eye[1]) * k]; }), left = at_(-s.W / 2, 0), right = at_(s.W / 2, 0), up = at_(-s.H / 2, 1), down = at_(s.H / 2, 1), free = (x, y) => x > left + 3 && x < right - 3 && y > up + 3 && y < down - 3 && (Math.abs(x) > 55 || Math.abs(y) > 88) && !quiet(x, y, 3);
  const found = []; for (const wide of [15, 11, 8, 5, 0]) for (let i = 7; i < all.length && found.length < COUNT; i++) { const [x, y] = spot[i]; if (free(x, y) && !found.some((g) => Math.hypot(g.x - x, g.y - y) < wide)) found.push({ x, y, i }); }
  found.sort((p, q) => p.x - q.x); const goals = { "-1": found.slice(0, COUNT / 2), 1: found.slice(COUNT / 2) };
  const way = (x, y) => Math.atan2(y + 20, Math.abs(x)); a.goals = [];
  for (const m of [-1, 1]) { const mine = LIST.map((f, n) => [f, n]).filter(([f]) => f.m === m).map(([f, n]) => { const p = standing(f, { half: 0, C: [0, 0], Z: 1, X }, 1, 0); return { f, n, w: way(p[0] + Math.sin(p[2]) * p[3], p[1] + Math.cos(p[2]) * p[3]) }; }).sort((p, q) => p.w - q.w); goals[m].sort((p, q) => way(p.x, p.y) - way(q.x, q.y)).forEach((g, n) => { const e = mine[n]; if (!e) return; const go = T.call + (1 - e.f.q) * 0.3 + r() * 0.14, hit = go + 0.34 + 0.08 * r(); a.goals[e.n] = { ...g, go, hit }; const d = all[g.i]; d[2] = Math.max(d[2], 0.85 + 0.5 * r()); d[4] = hit; d[7] = r() < 0.6 ? 1 : 0; }); }
  const lit = a.goals.filter(Boolean); all.forEach((d, i) => { if (d[4] < 99) return; let best = 1e9; for (const g of lit) { const l = Math.hypot(g.x - spot[i][0], g.y - spot[i][1]); if (l < best) { best = l; d[4] = g.hit + 0.03 + Math.min(0.45, l * 0.011); } } const near = Math.max(words[0] - spot[i][0], spot[i][0] - words[2], words[1] - spot[i][1], spot[i][1] - words[3]); if (i < 7 || near < 0) d[4] = 99; else if (near < 26) { if (r() > near / 26 + 0.12) d[4] = 99; else d[2] *= 0.6 + near / 65; } });
  film.sow(new Float32Array(all.flat()));
}
/** Away to its star, with the nib first. */
function leaving(t, g, pose) {
  const q = part(t, g.go, g.hit), e = q * q * 0.8 + q * 0.2, [x, y, turn, long, roll] = pose, mid = [x + (Math.sin(turn) * long) / 2, y + (Math.cos(turn) * long) / 2], to = [g.x, g.y], d = Math.hypot(to[0] - mid[0], to[1] - mid[1]), c1 = [mid[0] + Math.sin(turn) * d * 0.4, mid[1] + Math.cos(turn) * d * 0.4], [cx, cy, way] = bend(mid, c1, [lerp(c1[0], to[0], 0.6), lerp(c1[1], to[1], 0.6)], to, e), dir = turned(turn, way, ease.soft(part(q, 0, 0.5))), l = lerp(long, 22, ease.soft(part(q, 0, 0.55))) * (1 - 0.9 * ease.in2(part(q, 0.5, 1)));
  return [cx - (Math.sin(dir) * l) / 2, cy - (Math.cos(dir) * l) / 2, dir, l, roll * (1 - q)];
}
function feathers(film, t, s, a, o) {
  const { u, base, V, X } = o, { C, Z } = V, b = breath(t), half = ease.both(part(t, T.close, T.shut)) + 0.14 * ease.soft(part(t, T.open - 0.14, T.open)), top = base.point(C[0], C[1] - 6 * Z, 0), wide = X > 120 ? 1.15 : 1, grown = 1 - settled(t);
  const light = { lamp: [top[0], top[1], lerp(34, 60, grown) * u], key: times([1.0, 1.25, 1.95], b * 1.6), room: times([0.2, 0.26, 0.44], 0.55 + 0.45 * b), reach: lerp(84, 130, grown) * u };
  const draw = (test) => {
    let n = 0; LIST.forEach((f, i) => {
      const p = PLAN[i], q = part(t, T.open + f.q * 0.04, T.open + 0.42 + f.q * 0.12), spread = q > 0 ? ease.over(q ** 1.45, 1.3) : 0, front = spread < 0.5, g = a.goals[i]; if (t < p.go || front !== test || (g && t >= g.hit)) return;
      let pose = t < p.land ? flight(film, t, f, p, o) : standing(f, { half, C, Z, X }, spread, t), heat = 0; if (g && t > g.go) { pose = leaving(t, g, pose); heat = part(t, g.go, g.hit); }
      put(a.data, n++, f, pose, front ? 3 + f.k * 2 : -8 + f.k * 2, { wide: wide * lerp(0.9, 1, clamp(spread)), tone: 1 + 2.6 * ease.in2(heat) });
    });
    film.leaves(base, FEATHER, a.data, n, { plate: a.feather, halo: a.halo, detail: 1.5, grain: 5, light });
  };
  if (t > T.open) draw(false); if (t > T.open) { const day = ease.soft(part(t, T.day + 0.16, T.end - 0.2)), k = Z / BIG; card(film, s, a, base.move(C[0] - FACE[0] * k, C[1] - FACE[1] * k).size(k), { day, b: b * ease.out(part(t, T.open, T.open + 0.3)) + 1.5 * ease.soft(part(t, T.day - 0.1, T.day + 0.4)) * (1 - day), alpha: part(t, T.open + 0.07, T.open + 0.15) }); } draw(true);
  for (const g of a.goals) { if (!g || t < g.hit || t > g.hit + 0.5) continue; const on = 1 - part(t, g.hit, g.hit + 0.5), p = base.point(g.x, g.y); film.dot(p[0], p[1], 1, 3.4 * u, times([0.26, 0.36, 0.7], on ** 3)); } film.flush();
}

/** The big card. It was there all the time, only dark. `day`: how far its own light has come, `b`: how bright the crown is. */
function card(film, s, a, p, { day, b, alpha = 1, only = false }) {
  const f = a.face, u = s.u, top = p.point(FACE[0], FACE[1] - 30), last = [s.card.x - 15 * u, s.card.y - 40 * u, 90 * u], whole = { clip: false, round: [-50, -84, 50, 84, 3.4], alpha }, box = [-50, -84, 100, 168], q = 100 / f.w;
  const paper = { lamp: [top[0], top[1], 40 * u], reach: 46 * u, key: times([0.22, 0.29, 0.52], b * (1 - day)), room: mixed([0.018, 0.022, 0.04], [1, 1, 1], day) }, lit = (m) => ({ lamp: mixed([top[0], top[1] + 8 * u, 44 * u], last, day), reach: lerp(60, 130, day) * u, key: mixed(times([1.1, 1.3, 1.9], b), [0.9, 0.9, 0.9], day), room: mixed(m, [1, 1, 1], day) });
  if (!only) { film.print(p, box, { ...whole, ink: f.paper, light: paper }); film.print(p, box, { ...whole, ink: f.over, plate: f.gold, kind: 3, worn: true, detail: 1.5, grain: u, soak: 0, seed: 9, light: lit([0.05, 0.055, 0.085]) }); film.print(p, box, { ...whole, ink: f.text, light: paper }); }
  film.print(p, [f.box[0] * q - 50, f.box[1] * q - 84, f.box[2] * q, f.box[3] * q], { ink: f.figure, plate: f.metal, kind: 1, worn: true, detail: 1.5, grain: u, soak: 0, clip: only, alpha, light: lit([0.27, 0.31, 0.46]) });
}

/** The still version: open wings as wide as the window, the seven, and the face. In the wardrobe it's all inside the frame of a card. */
function quiet(film, s, a) {
  const u = s.u, only = s.alone, base = at(s.card.x, s.card.y).size(u, u, u); film.cam = s.camera(0); const z = film.cam[2], box = only ? CARD : [(-s.W / 2 / z + film.cam[0] - s.card.x) / u - 2, (-s.H / 2 / z + film.cam[1] - s.card.y) / u - 2, (s.W / 2 / z + film.cam[0] - s.card.x) / u + 2, (s.H / 2 / z + film.cam[1] - s.card.y) / u + 2];
  const k = only ? 0.64 : 1, low = only ? 84 - 62.5 * k : 0, p = base.move(0, low).size(k), C = [FACE[0] * k, FACE[1] * k + low], X = only ? 60 : Math.max(-box[0], box[2]), wing = only ? base.move(0, 16).size(0.86) : base, all = CROWN.map((_, i) => { const q = seven(T.end, i, { C, Z: BIG * k }); return { ...q, flash: 0 }; }), top = base.point(C[0], C[1] - 24 * k, 0);
  film.glow = 1; film.light = { lamp: top, key: [1, 1, 1], room: [0.6, 0.6, 0.6], reach: 110 * u }; film.frame(base, CARD, 3.4); if (a.sown !== "still") { a.sown = "still"; const r = rng(3); film.sow(new Float32Array(a.dots.flatMap((d, i) => [...d.slice(0, 4), i < 7 || r() < (only ? 0.55 : 0.25) ? 99 : 0, ...d.slice(5)]))); }
  const L = a.lights; L.fill(0); all.forEach((q, i) => L.set([q.x, q.y, 60 * k, 0.1], 4 + i * 4)); const how = { lights: L, tide: [-999, 1], card: CARD, warm: WARM, cold: COLD }; film.deep(base, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { ...how, now: [1, 1, only ? 1 : 0] }); film.pricks(base, { ...how, eye: [...EYE, only ? 1.3 : 1.9], wind: [0, 0, 0, 0], now: [30, 1, 1, only ? 0 : 1] });
  let n = 0; for (const f of LIST) put(a.data, n++, f, standing(f, { half: 0, C: [0, 0], Z: 1, X }, 1, 0, 0), -8 + f.k * 2, { wide: X > 120 ? 1.15 : 1 }); film.leaves(wing, FEATHER, a.data, n, { plate: a.feather, halo: a.halo, detail: 1.5, grain: 5, clip: only, light: { lamp: [top[0], top[1], 60 * u], key: [1.5, 1.85, 2.8], room: [0.24, 0.3, 0.5], reach: 120 * u } });
  card(film, s, a, p, { day: only ? 0.34 : 0.55, b: 1, only }); shine(film, a, u, base, all, { b: 1, fade: 1 }); if (only) film.print(base, [-50, -84, 100, 168], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, light: { room: [0.9, 0.9, 0.9] } });
}
