// Level 28.
import { at, lerp, part, ease, rng, clamp, ring, TAU } from "./film.js";
import { sheet } from "./ink.js";
import { warmUp, finish, edge } from "./s10.js";
import { hart, whole, shapes, between, LOW, HIGH, GAZE } from "./s28-a.js";
import { drawBirch, drawStep, settled, shade, outline, write } from "./s28-b.js";
import { standing, standingSteps } from "../hero/pieces.js";
import { GEAR } from "../legend/data.js";

export const needs = ["snow", "gust", "flake"];
export const ROOM = { left: 12, top: 4, right: 12, bottom: 2, beside: 12 };
export const WIDE = true;
export const TIMES = { turn: 0.28, flake: 0.62, steps: 1.06, puff: 2.02, line: 2.24, drawn: 3.24, wash: 3.3, lift: 3.46, spread: 3.44, you: 3.78, bow: 4.6, met: 5.14, wind: 5.36, swap: 5.62, clear: 5.94, flip: 6.24, shut: 6.64, words: 6.5, end: 8, still: 4.54 };
const T = TIMES, STEPS = Array.from({ length: 8 }, (_, i) => T.steps + i * 0.124);
export const sounds = [
  [0.02, "card"], ...STEPS.map((t, i) => [t, "crunch", 0.28 + 0.1 * i, (i % 2 ? 1 : -1) * 0.14]), [T.puff, "sigh", 0.5, 0.7], [T.line, "quill", 1], [T.wash, "dusk", 0.7],
  [T.lift + 0.42, "glass"], [T.lift + 0.7, "sigh", 0.6, 1], [T.bow + 0.02, "cloth", 0.5], [T.wind - 0.12, "gale", 0.95], [T.flip, "cloth", 0.8], [T.flip + 0.3, "ring", 0.55, 1.5], [T.shut, "glass", 0.5],
];
const day = { lamp: [0, -200, 300], reach: 600, room: [1, 1, 1], key: [0, 0, 0] }, times = (c, k) => c.map((v) => v * k);

// The hero stands with the back to you. The picture on the page is made the other way round, so both have to agree on where the crown sits, and how large it is.
const CROWN = [0, 3.65], SIZE = 0.2611, BACK = SIZE / 1.0308, PAPER = [-66, -94, 132, 226];
/** The bow: what it carries ends exactly where the hero's own will be. */
const DOWN = { base: [-19, -49, 0], head: [-29, -56, 20], yaw: 0, pitch: GAZE + 0.5, roll: 0, ears: 0.7, m: 1, grow: SIZE / 1.46, tilt: -0.5 };

export function* make(film, { u, k, look }) {
  const a = { k }, q = k / (devicePixelRatio || 1);
  for (const i of [0, 1, 2]) { a[`birch${i}`] = film.picture(sheet(16, 196, 5, drawBirch(3 + i * 4, [5, 7, 3.6][i]))); yield; }
  a.step = film.picture(sheet(16, 12, 12, drawStep)); yield;
  // The hero from behind: first in a plain hood with snow on it, then with what the hart leaves behind.
  const piece = (id) => GEAR.find((g) => g.id === id), opt = { back: true, k: BACK * q, x: (CROWN[0] - PAPER[0] - 1.0106 * 225 * BACK) * q, y: (CROWN[1] - PAPER[1] - (28.9 + 1.0106 * 110) * BACK) * q };
  for (const [name, id] of [["plain", "hood"], ["crowned", "antlers"]]) {
    const worn = { ...look, head: piece(id) }; for (const step of standingSteps(worn, PAPER[2] * q, PAPER[3] * q, opt)) { step(); yield; }
    const d = standing(worn, PAPER[2] * q, PAPER[3] * q, opt); a[name] = film.picture(d.ink); yield; a[`${name}Plate`] = d.plate && film.picture(d.plate); yield;
    if (name === "plain") a.caps = film.picture(settled(d.ink, 2.3 * k)); else a.shape = film.picture(shade(d, 1.9 * k)); yield;
  }
  // The hart is drawn new in every picture.
  a.kk = clamp(k * 1.06, 4.5, 7); const c = sheet(118, 141, a.kk, () => {}); a.g = c.getContext("2d"); a.hart = film.picture(c, { mip: false }); yield;
  { const kk = 8, m = sheet(108, 141, kk, (g) => { g.translate(66, 138); whole(g, LOW); }); yield; a.line = outline(m, kk, [-66, -138], [-22, -0.2], -1); yield; }
  a.foot = shapes(DOWN).foot; a.nose = (p) => shapes(p).on(1, Math.PI / 2); warmUp(film, a.step, a.step);
  film.size(64, 64); film.begin(); film.snow(at(0, 0), [-9, -9, 18, 18], { now: [1, 1, 20, 0] }); film.gust(at(0, 0), [-9, -9, 18, 18], [0, 1, 0], [1, 1, 1]); film.dot(0, 0, 0, 4, [1, 1, 1], { cover: 1 }); film.flush("flake"); film.end(); yield;
  return a;
}

/** Where it stands on the card, and how large it is. */
const FIRST = { x: 13.5, y: 52, S: 0.88 }, SECOND = { x: 32, y: 63, S: 1.17 };
function stand(t, a) {
  const q = ease.both(part(t, T.spread, T.you + 0.42)), b = ease.both(part(t, T.bow, T.met)), third = { S: 1.46, x: CROWN[0] - a.foot[0] * 1.46, y: CROWN[1] - 22 * SIZE - a.foot[1] * 1.46 }, mid = (n) => lerp(lerp(FIRST[n], SECOND[n], q), third[n], b);
  return { x: mid("x"), y: mid("y"), S: mid("S"), q, b };
}
function poseAt(t, look) {
  const up = ease.both(part(t, T.lift, T.lift + 0.4)), turn = ease.over(part(t, T.lift + 0.04, T.lift + 0.5), 1.1), b = ease.both(part(t, T.bow, T.met)), high = ease.soft(part(t, T.lift + 0.3, T.lift + 0.6)) * (1 - ease.soft(part(t, T.bow - 0.05, T.bow + 0.2)));
  let p = between(LOW, HIGH, up); p.yaw = lerp(LOW.yaw, HIGH.yaw, turn); p.head = [p.head[0], p.head[1] - Math.sin(up * Math.PI) * 1.5, p.head[2]];
  // It breathes, its ears move on their own, and it looks where the pointer is.
  const breath = Math.sin((t - T.drawn) * 3.1) * 0.35; p.head[1] += breath * part(t, T.drawn, T.drawn + 0.3); p.ears += 0.5 * ease.soft(part(t, T.drawn + 0.02, T.drawn + 0.08)) * (1 - ease.soft(part(t, T.drawn + 0.1, T.drawn + 0.2))) + 0.16 * high * Math.sin(t * 7) * part(t, 4.28, 4.33) * (1 - part(t, 4.48, 4.54));
  p.yaw -= look[0] * 0.3 * high; p.pitch += look[1] * 0.12 * high; p.roll += look[0] * 0.05 * high;
  if (b > 0) { const up2 = Math.sin(part(t, T.bow - 0.02, T.bow + 0.22) * Math.PI) * 1.9; p = between(p, DOWN, b); p.head[1] -= up2; }
  return p;
}
const blink = (t) => { const at_ = (t0) => Math.sin(part(t, t0, t0 + 0.14) * Math.PI); return Math.max(at_(4.34), part(t, T.bow + 0.1, T.bow + 0.28)); };

const TREES = (() => { const next = rng(12), out = [[-40, 0.42, 0], [-27, 0.24, 2], [24, 0.2, 2], [41.5, 0.5, 1], [33, 0.28, 0]]; for (const m of [-1, 1]) for (let x = 56 + next() * 6; x < 300; x += 9 + next() * 19) out.push([x * m, 0.18 + next() ** 1.6 * 0.6, Math.floor(next() * 3)]); return out.sort((a, b) => a[1] - b[1]); })();
const FLAKES = (() => { const next = rng(5); return Array.from({ length: 230 }, (_, i) => ({ x: next(), y: next(), z: i < 150 ? 0.25 + next() * 0.35 : 0.62 + next() ** 2 * 0.95, s: next() * TAU, w: 0.6 + next() * 1.2, when: next() })); })();
const TRACKS = Array.from({ length: 8 }, (_, i) => { const q = (i + 1) / 8, far = q ** 1.45, m = i % 2 ? 1 : -1; return { x: lerp(29, -4.7, far) + Math.sin(q * 5.2) * 9 * (1 - q) + m * lerp(0.8, 4.6, far), y: lerp(-52, 50.5, far) - (m > 0 ? 2.5 * far : 0), k: lerp(0.2, 1, far), turn: lerp(0.5, 0.12, q) * Math.cos(q * 4), m }; });

export function frame(film, t, s) {
  const a = s.art, u = s.u, still = s.rest || s.alone, step = STEPS.reduce((v, t0, i) => v + ring(t - t0, 9, 16) * (0.1 + 0.11 * i), 0);
  const v = still ? 0 : ease.both(part(t, 1, 2.14)) - ease.both(part(t, T.flip - 0.02, T.flip + 0.68)); film.cam = still ? s.camera(0) : s.camera(v, { y: step, zoom: 1 + 0.012 * Math.sin(part(t, T.met, T.wind) * Math.PI) });
  // Standing still: you reach down to the foot of the window.
  if (s.rest) { const foot = (s.H / 2 / film.cam[2] + film.cam[1] - s.card.y) / u - 29.4 - 0.72 * (PAPER[1] + PAPER[3]) + 3; if (foot > 0) film.cam[1] -= foot * u; }
  const z = film.cam[2], view = [(-s.W / 2 / z + film.cam[0] - s.card.x) / u, (-s.H / 2 / z + film.cam[1] - s.card.y) / u, (s.W / 2 / z + film.cam[0] - s.card.x) / u, (s.H / 2 / z + film.cam[1] - s.card.y) / u], cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z, big = z * u;
  const base = at(s.card.x, s.card.y).size(u, u, u), flip = part(t, T.flip, T.shut), spin = flip <= 0 ? -0.05 * Math.sin(part(t, T.flip - 0.12, T.flip + 0.05) * Math.PI) : Math.PI * ease.both(flip) + ring(t - T.shut, 2.2, 7) * 0.05 * part(t, T.shut, T.shut + 0.05), up = Math.sin(flip * Math.PI) * 16;
  const plane = at(s.card.x, s.card.y).size(u, u, u).move(0, 0, up).ry(t < T.turn * 2.7 ? s.spin : spin), wide = still ? !s.alone : t > T.spread && t < T.swap, after = t >= T.swap;
  film.light = day; film.glow = 0.5;
  if (s.turning) film.frame(s.place().ry((s.turn ** 2 * Math.PI) / 2), [-50, -84, 50, 84], 3.4);
  if (!still && !(wide && t > T.spread + 0.62)) film.cloth(a.cloth, { cover: s.cover, room: lerp(1, 0.8, ease.soft(part(t, 0.2, 1))) * (after ? lerp(0.82, 1, part(t, T.swap, 6.6)) : 1), shadow: [cx, cy + (3 + up * 0.3) * big, 50 * big * Math.max(0.2, Math.abs(Math.cos(after ? spin : 0))), 84 * big], shade: [(11 + up) * big, 0.72], hole: s.turning ? 1 : 0, slide: s.slide, light: { key: [0, 0, 0] } });
  if (s.turning) return fall(film, t, s, { view, base, a, big });
  if (flip < 0.5 || spin < Math.PI / 2) winter(film, t, s, a, { u, view, base, plane: after || !wide ? plane : base, wide, after, still, big });
  else { finish(film, 1, s, at(s.card.x, s.card.y).size(u).move(0, 0, up / u).ry(spin - Math.PI), { come: 1, free: true }); glint(film, t, s); }
  if (!still) fall(film, t, s, { view, base, a, big });
  if (s.alone) film.print(base, [-50, -84, 100, 168], { plate: (a.edge ??= film.picture(sheet(100, 168, a.k, edge, "#000"))), kind: 2, detail: 1.6, grain: u, clip: false, light: { room: [0.95, 0.95, 0.95] } });
  // The wind.
  const blow = part(t, T.wind - 0.1, T.swap - 0.02) ** 1.25 * (1 - ease.out(part(t, T.swap + 0.01, T.clear + 0.1))); if (blow <= 0) return;
  film.gust(at(film.cam[0], film.cam[1]).size(1 / z), [-s.W / 2, -s.H / 2, s.W, s.H], [t - T.wind + 1, blow, 0], [0.585, 0.67, 0.73]);
  // Whatever goes in the storm: you, and what stands over your head, can be made out all the time.
  film.print(base.move(0, 0, 2), PAPER, { ink: a.shape, flat: [0.345, 0.43, 0.5], alpha: 0.74 * ease.soft(part(blow, 0.1, 0.55)), grow: [30, 30, 30, 0] });
}

function winter(film, t, s, a, { u, view, base, plane, wide, after, still, big }) {
  const H = stand(t, a), box = wide ? view.map((v, i) => v + (i < 2 ? -3 : 3)) : [-50, -84, 50, 84], reach = s.alone ? 0 : still ? 400 : wide ? ease.in2(part(t, T.spread, T.spread + 0.6)) * 330 : 0, wash = ease.both(part(t, T.wash, T.wash + 0.42)), g = lerp(22, 30, H.q) + 6 * H.b, open = reach > 60 || (still && !s.alone);
  const pan = [lerp(0, -5, H.q) + 3 * H.b, 0, lerp(1, 1.06, H.q) + 0.07 * H.b, 0], Wide = Math.max(Math.abs(view[0]), view[2]);
  film.frame(plane, [-50, -84, 50, 84], 3.4);
  film.snow(plane, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { now: [reach, wash, g, 0.3], move: pan, shade: wide ? 0.55 * part(reach, 30, 200) : 0.12 });
  // Birches, the far ones first. They come out of the paper with the dusk.
  for (const [x, d, kind] of TREES) {
    const beyond = Math.abs(x) > 46, X = x * lerp(1, 1 + d * 0.16, H.q) + pan[0] * (1 + d) + H.b * x * d * 0.12, size = lerp(0.42, 1.02, d); if (beyond && (!wide || Math.abs(X) > Wide + 12 || X < view[0] - 9 || X > view[2] + 9)) continue;
    const on = beyond ? part(reach, Math.abs(x) * 0.95, Math.abs(x) * 0.95 + 70) : ease.soft(part(t, T.wash + 0.14 + d * 0.1, T.wash + 0.5)), foot = g + 2 + d * 22, tall = Math.max(size * 1.15, (foot - Math.min(view[1], -84) + 9) / 189); if (on <= 0) continue;
    film.print(plane.move(X, foot).size(size, tall), [-8, -189, 16, 196], { ink: a[`birch${kind}`], alpha: on * lerp(0.42, 0.95, d), tint: [lerp(0.8, 0.94, d), lerp(0.88, 0.96, d), lerp(0.94, 0.98, d)], light: day, clip: !open });
  }
  // The tracks belong to the ground it stands on.
  const ground = plane.move(H.x, H.y).size(H.S / FIRST.S).move(-FIRST.x, -FIRST.y);
  TRACKS.forEach((q, i) => { const on = part(t, STEPS[i], STEPS[i] + 0.07), over = q.y < 30 ? 1 - ease.soft(part(t, T.wash + 0.04 + 0.12 * part(q.y, -52, 30), T.wash + 0.14 + 0.16 * part(q.y, -52, 30))) : 1; if (!on || !over) return; const l = q.k * 0.92 * lerp(1.22, 1, ease.out(on)); film.print(ground.move(q.x, q.y).rz(q.turn).size(l, l * 0.8), [-8, -6, 16, 12], { ink: a.step, alpha: Math.min(1, on * 1.6) * over, light: day, clip: !open }); });
  for (const [i, t0] of STEPS.entries()) { const age = t - t0, q = TRACKS[i]; if (age <= 0 || age > 0.42) continue; const next = rng(i + 3); for (let j = 0; j < 9; j++) { const w = Math.PI * (1.08 + 0.84 * next()), v = (8 + next() * 15) * q.k, l = age / 0.42; film.dot(...ground.point(q.x + Math.cos(w) * v * age * 1.7, q.y + Math.sin(w) * v * age * 2.1 + 52 * q.k * age * age, 0.5), (0.34 + next() * 0.5) * q.k * u * (1 - l * 0.6), [0.64, 0.72, 0.77], { cover: 1 - l }); } } film.flush("flake");
  // The line, and then all of it.
  const gone = after ? 1 : ease.soft(part(t, T.swap - 0.1, T.swap - 0.03));
  if (t > T.line && gone < 1) {
    const G = a.g; G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, G.canvas.width, G.canvas.height); G.setTransform(a.kk, 0, 0, a.kk, 75 * a.kk, 138 * a.kk); let pen = null; const p = poseAt(t, s.look ?? [0, 0]);
    if (t < T.drawn) { const q = part(t, T.line, T.drawn), L = a.line, long = L.at(-1)[2]; pen = write(G, L, long * lerp(q, ease.soft(q), 0.75), { w: 0.62 }); }
    else { const ink = ease.soft(part(t, T.drawn, T.drawn + 0.16)), v = Math.round(lerp(246, 207, wash)); hart(G, p, { ink, edge: 0.5 / lerp(1, 1.1, H.q), lids: blink(t), far: `rgb(${v},${Math.round(lerp(238, 213, wash))},${Math.round(lerp(219, 215, wash))})`, paper: "#f6eedb" }); }
    film.picture(G.canvas, { old: a.hart, mip: false }); const here = plane.move(H.x, H.y).size(H.S);
    film.print(here, [-75, -138, 118, 141], { ink: a.hart, light: day, alpha: 1 - gone, clip: !open });
    if (pen) film.dot(...here.point(pen[0], pen[1], 0.5), 0.72 * u, [0.06, 0.055, 0.06], { cover: 1 });
    film.flush("flake");
    if (t > T.lift) { const [X, Y] = a.nose(p); puff(film, t - T.lift - 0.62, here.point(X - 1.5, Y + 1.5, 1), u * 1.15, [0.965, 0.975, 0.97], [-1.3, 0.16]); }
  }
  // Somebody was here, before there was anybody.
  if (t < T.line + 0.5) { const [X, Y] = a.nose(LOW); puff(film, t - T.puff, plane.move(FIRST.x, FIRST.y).size(FIRST.S).point(X + 2, Y - 1, 1), u, [0.985, 0.965, 0.915], [-0.25, -0.5]); }
  // You.
  const rise = ease.out(part(t, T.you, T.you + 0.56)); if (rise > 0) {
    const k = lerp(lerp(0.95, 0.72, rise), 1, H.b), y = lerp(lerp(96, 29.4, rise), 0, H.b) + Math.sin((t - T.you) * 2.6) * 0.25 * (1 - H.b), you = plane.move(0, y, 2).size(k), worn = after ? 1 : ease.soft(part(t, T.swap - 0.14, T.swap - 0.07)), cold = after ? 1 : 0.9, how = { kind: 2, worn: true, detail: 1.5, grain: u, soak: 0, clip: after || Boolean(s.alone), grow: [30, 30, 30, 0], light: { lamp: [s.card.x - 26 * u, s.card.y - 70 * u, 90 * u], room: [cold * 0.97, cold, cold * 1.03], key: [0.75, 0.85, 0.95], reach: 130 * u } };
    if (worn < 1) { film.print(you, PAPER, { ...how, ink: a.plain, plate: a.plainPlate }); film.print(you, PAPER, { ink: a.caps, light: day, clip: how.clip, grow: how.grow, alpha: 1 - worn }); }
    if (worn > 0) film.print(you, PAPER, { ...how, ink: a.crowned, plate: a.crownedPlate, alpha: worn });
  }
}

/** A breath, as somebody would draw it: a large cloud and a small one after it, each with a line around it. `way` is where it goes. */
const CLOUD = [[0, 0, 1], [-1.15, 0.22, 0.74], [1.05, 0.28, 0.68], [-0.5, -0.66, 0.78], [0.62, -0.56, 0.7], [-2, 0.5, 0.42], [1.8, 0.58, 0.36]];
function puff(film, age, [x, y, z], u, color, [wx, wy]) {
  for (const [late, size] of [[0, 1], [0.17, 0.6]]) {
    const q = (age - late) / 0.72; if (q <= 0 || q >= 1) continue; const go = ease.out(q), R = size * 2.7 * ease.out(part(q, 0, 0.35)) * (1 - ease.in2(part(q, 0.5, 1))) * u, cx = x + wx * (2 + 9.5 * go) * u, cy = y + (wy * (2 + 9.5 * go) - 3.2 * q * q) * u, turn = q * 0.5, c = Math.cos(turn) * Math.sign(wx || 1), n = Math.sin(turn);
    const all = CLOUD.map(([a, b, r], i) => { const k = 1 + 0.1 * Math.sin(q * 7 + i * 1.7); return [cx + (a * c - b * n) * R * k, cy + (a * n * Math.sign(wx || 1) + b * Math.abs(c)) * R * k, r * R]; }), line = Math.min(0.26 * u, R * 0.3);
    for (const [a, b, r] of all) film.dot(a, b, z, (r + line) * 1.1, [0.114, 0.098, 0.086], { cover: 1 }); for (const [a, b, r] of all) film.dot(a, b, z, r * 1.1, color, { cover: 1 }); film.flush("flake");
  }
}
/** Snow falls over everything, also over the table. */
function fall(film, t, s, { view, base, a }) {
  const w = view[2] - view[0] + 20, h = view[3] - view[1] + 20, u = s.u, blank = t < T.wash + 0.3, end = 1 - ease.soft(part(t, 6.5, 7.6)), blown = t < T.wind - 0.12 ? 0 : t < T.swap ? 330 * ease.in2(part(t, T.wind - 0.12, T.swap)) : 330 + 250 * ease.out(part(t, T.swap, T.clear + 0.3)), fast = t > T.wind - 0.12 && t < T.clear ? Math.sin(part(t, T.wind - 0.12, T.clear) * Math.PI) : 0; if (end <= 0) return;
  for (const [i, f] of [{ x: -1, y: 0, z: 1.15, s: 1.2, w: 0.9, when: -1 }, ...FLAKES].entries()) {
    const go = t - T.flake - (i ? 0.28 + f.when * 1.5 * (1.2 - f.z * 0.5) : 0); if (go <= 0) continue; const v = (i ? 36 + 62 * f.z : 104), way = v * go, X0 = i ? view[0] - 10 + ((((f.x * w - blown * (0.5 + f.z * 0.6)) % w) + w) % w) : 9 - blown, x = X0 + Math.sin(t * f.w * 2 + f.s) * (1.2 + 2 * f.z), y = view[1] - 6 + (i ? way % h : way); if (!i && way > h) continue;
    const over = blank && Math.abs(x) < 50 && Math.abs(y) < 84, dusk = over ? ease.soft(part(t, T.wash, T.wash + 0.3)) : 1, color = [lerp(0.7, 0.94, dusk), lerp(0.775, 0.962, dusk), lerp(0.82, 0.97, dusk)], r = (0.28 + 0.62 * f.z) * u;
    film.dot(...base.point(x, y, 1), r, color, { cover: Math.min(1, go * 5) * end * (f.z < 0.6 ? 0.85 : 1), long: 1 + fast * 7 * f.z, turn: -0.1 });
  }
  film.flush("flake");
}
/** The silver takes the first light. */
function glint(film, t, s) { const q = part(t, T.shut - 0.06, T.shut + 0.55); if (q <= 0 || q >= 1) return; const f = Math.sin(q * Math.PI) ** 2, c = s.place(2.4, 1.6, 20).point(0, 0, 0); film.dot(...c, 7 * s.u, times([0.34, 0.38, 0.42], f)); for (let i = 0; i < 4; i++) film.dot(...c, 0.5 * s.u, times([1.3, 1.4, 1.5], f), { long: 12 * f + 4, turn: 0.3 + q * 0.5 + (i * Math.PI) / 4 }); film.flush(); }
