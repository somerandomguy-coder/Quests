// The scene of level 20. One unit is a hundredth of the card's width; (0, 0) is the card's middle. The hero counts in its own units, K times as large.
import { Place, at, clamp, lerp, part, ease, rng, track, ring, TAU } from "./film.js";
import { INK, CREAM, RED, sheet, path, stroke } from "./ink.js";
import { edge, warmUp, finish } from "./s10.js";
import { parts, joints, inside, from, cloak, tails, feather, pennon } from "./rig.js";

/** How far the still picture reaches beyond the card. */
export const STILL = { left: 25, top: 9, right: 2, bottom: 25 };
export const TIMES = { turn: 0.28, one: 1.46, two: 2.62, eye: 3.3, plant: 4.02, helm: 4.2, plume: 4.8, snap: 5.16, shut: 5.94, words: 6.35, end: 7.85, still: 5.12 };
const T = TIMES, K = 1.2, FLOOR = 66, X0 = -5, HOLD = 0.18;
export const sounds = [[T.turn * 0.3, "card"], [1.1, "cloth", 0.5], [T.one, "ring", 1], [T.one + 0.24, "plates", 1], [2.2, "cloth", 0.5], [T.two, "ring", 1, 1.335], [T.two + 0.2, "plates", 1], [3.5, "cloth", 1.5], [T.plant, "stone", 1], [T.helm + 0.16, "plates", 0.8], [T.helm + 0.3, "ring", 0.5, 0.75], [T.plume, "plume"], [T.plume, "horn"], [T.snap, "snap"], [5.5, "cloth", 2], [T.shut + 0.08, "ring", 0.6, 1.5]];

// ---------- The hall ----------
const WINDOWS = [[-43, -62, 12], [-22, -70, 13], [0, -78, 14], [22, -70, 13], [43, -62, 12]], SILL = 12;
const arch = ([x, top, w]) => { const a = w / 2, r = w * 0.9; return path(`M${x - a},${SILL} V${top + r} C${x - a},${top + r * 0.4} ${x - a * 0.5},${top + 1} ${x},${top - 2} C${x + a * 0.5},${top + 1} ${x + a},${top + r * 0.4} ${x + a},${top + r} V${SILL}Z`); };
function hall(g) { // from -66 to 66 and -100 to 100
  g.translate(66, 100); const r = rng(4), line = "#aab4c0";
  const s = g.createLinearGradient(0, -100, 0, 40); s.addColorStop(0, "#0e1217"); s.addColorStop(0.6, "#1c242e"); s.addColorStop(1, "#29333f"); g.fillStyle = s; g.fillRect(-66, -100, 132, 132);
  // Stones, only here and there, as an artist would.
  g.strokeStyle = "#47535f"; g.lineWidth = 0.28; for (let i = 0; i < 90; i++) { const y = -98 + Math.floor(r() * 17) * 7.4, x = -64 + r() * 124; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + r() * 7, y); if (r() > 0.5) g.lineTo(x + 5 + r() * 5, y + 7.4); g.stroke(); }
  // Pillars between the windows, running up into ribs.
  for (const x of [-54, -32.5, -11, 11, 32.5, 54]) { g.fillStyle = "#151b22"; g.fill(path(`M${x - 2.6},30 V-58 C${x - 2.6},-80 ${x * 0.7 - 2},-92 ${x * 0.3},-101 H${x * 0.3 + 4} C${x * 0.7 + 3},-92 ${x + 2.6},-80 ${x + 2.6},-58 V30Z`)); for (const o of [-2.6, -0.7, 2.6]) { g.strokeStyle = o === 2.6 ? line : "#5b6876"; g.lineWidth = o === 2.6 ? 0.4 : 0.25; g.stroke(path(`M${x + o},30 V-58 C${x + o},-80 ${x * 0.7 + o},-92 ${x * 0.3 + o * 0.6},-101`)); } g.fillStyle = "#2c3742"; g.fillRect(x - 4.2, 25, 8.4, 6); g.fillStyle = line; g.fillRect(x - 4.2, 25, 8.4, 0.4); }
  for (const w of WINDOWS) { const p = arch(w); g.strokeStyle = "#0b0e12"; g.lineWidth = 3.6; g.stroke(p); g.strokeStyle = line; g.lineWidth = 2.5; g.stroke(p); g.strokeStyle = "#0b0e12"; g.lineWidth = 1.7; g.stroke(p); }
  // Floor: slabs that run to a point, with a pale edge each.
  const f = g.createLinearGradient(0, 30, 0, 100); f.addColorStop(0, "#36424f"); f.addColorStop(0.5, "#27303a"); f.addColorStop(1, "#11151a"); g.fillStyle = f; g.fillRect(-66, 30, 132, 70); g.fillStyle = line; g.fillRect(-66, 30, 132, 0.45);
  g.strokeStyle = "#5f6d7b"; g.lineWidth = 0.3; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(i * 8, 30); g.lineTo(i * 26, 100); g.stroke(); } for (const y of [34, 40.4, 50, 64, 84]) { g.beginPath(); g.moveTo(-66, y); g.lineTo(66, y); g.stroke(); }
  // The windows are holes, with lead in them.
  g.globalCompositeOperation = "destination-out"; for (const w of WINDOWS) g.fill(arch(w)); g.globalCompositeOperation = "source-over";
  for (const [x, top, w] of WINDOWS) { g.save(); g.clip(arch([x, top, w])); g.strokeStyle = "#12171d"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, top - 4); g.lineTo(x, SILL); g.stroke(); g.lineWidth = 0.55; for (let y = SILL - 12; y > top + 4; y -= 12) { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.stroke(); } g.beginPath(); g.arc(x, top + w * 0.7, w * 0.2, 0, TAU); g.lineWidth = 0.9; g.stroke(); g.restore(); }
}
/** What's outside: a morning sky over hills, from -70 to 70 and -100 to 40. */
function sky(g) {
  g.translate(70, 100); const s = g.createLinearGradient(0, -100, 0, 20); for (const [o, c] of [[0, "#b9c9dc"], [0.55, "#dfe8f0"], [0.86, "#fff4e2"], [1, "#ffe7c4"]]) s.addColorStop(o, c); g.fillStyle = s; g.fillRect(-70, -100, 140, 140);
  g.fillStyle = "#f4f8fb"; for (const [x, y, w] of [[-40, -50, 26], [6, -62, 30], [34, -40, 22], [-14, -34, 24], [48, -66, 20]]) for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (i - 1.5) * w * 0.28, y - (i % 2) * 2.2, w * 0.22, 2.6, 0, 0, TAU); g.fill(); }
  for (const [y, c, a] of [[2, "#a9bbcd", 5], [7, "#8299b0", 4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-70, 40); for (let x = -70; x <= 70; x += 4) g.lineTo(x, y + Math.sin(x * 0.11 + y) * a + Math.sin(x * 0.23) * 2); g.lineTo(70, 40); g.fill(); }
}
/** A large red cloth, 200 by 190: a sun around a nib, as on the small one. It passes close by, so nothing on it is bright: bright against dark would flicker. */
function banner(g) {
  g.translate(0, 95); const r = rng(6), gold = "#b98a3e"; let edge = ""; for (let i = 0; i < 12; i++) { const y = -93 + i * 15.5; edge += ` Q${196 + (i % 2) * 2},${y + 7.7} ${184 + Math.sin(i * 0.9) * 2},${y + 15.5}`; }
  const s = path(`M8,-92 C50,-96 120,-88 184,-93${edge} C130,87 60,96 6,92 C0,40 12,-30 8,-92Z`); g.lineJoin = "round"; g.strokeStyle = CREAM; g.lineWidth = 3; g.stroke(s); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(s); g.fillStyle = RED; g.fill(s); g.save(); g.clip(s);
  for (let i = 0; i < 26; i++) { const x = 10 + r() * 168, y = -88 + r() * 130; if (Math.hypot(x - 92, y + 18) < 78) continue; stroke(g, x, y, x + 5 - r() * 10, y + 24 + r() * 34, 0.8 + r() * 1.3, INK, 2 - r() * 4); }
  g.save(); g.translate(92, 0); g.fillStyle = gold; g.strokeStyle = gold;
  for (let i = 0; i < 24; i++) { const long = i % 2 ? 58 : 70, half = i % 2 ? 2 : 3.2; g.save(); g.rotate((i * TAU) / 24); g.beginPath(); g.moveTo(-half, -41); g.quadraticCurveTo(-half * 0.3, -50, 0, -long); g.quadraticCurveTo(half * 0.3, -50, half, -41); g.closePath(); g.fill(); g.restore(); }
  g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 36.5, 0, TAU); g.stroke(); g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, 32.6, 0, TAU); g.stroke();
  g.fill(path("M0,-27 C9,-13 10.5,0 6,13 H-6 C-10.5,0 -9,-13 0,-27Z M-5.4,16 H5.4 V23 H-5.4Z")); g.strokeStyle = RED; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -27); g.lineTo(0, -2); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fill(); g.restore();
  g.fillStyle = gold; for (const y of [-84, 82]) { g.fillRect(0, y - 1, 200, 2); g.fillRect(0, y + (y < 0 ? 3 : -4.2), 200, 0.9); } g.restore();
}
const BOX = [-60, -152, 132, 190], SOFT = 5.2;
export function* make(film, { u, k }) {
  const a = { P: yield* parts(film, clamp(k * K * 1.25, 7, 13)) };
  a.hall = film.picture(sheet(132, 200, k, hall)); yield; a.sky = film.picture(sheet(140, 140, clamp(k * 0.6, 3, 6), sky)); yield; a.banner = film.picture(sheet(200, 190, clamp(k * 0.8, 4, 8), banner)); yield;
  a.edge = film.picture(sheet(100, 168, k, edge, "#000")); yield;
  a.soft = document.createElement("canvas"); a.soft.width = Math.round(BOX[2] * SOFT); a.soft.height = Math.round(BOX[3] * SOFT); a.g = a.soft.getContext("2d"); soft(a, joints(POSES.kneel), 0, {}); a.cloth_ = film.picture(a.soft, { mip: false });
  warmUp(film, a.hall, a.edge); yield; return a;
}
/** Cloak, scarf, plume and pennon: everything that bends. */
function soft(a, J, t, { fall = 0, wind = 0, plume = [], open = 0 }) {
  const g = a.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.soft.width, a.soft.height); g.scale(SOFT, SOFT); g.translate(-BOX[0], -BOX[1]);
  pennon(g, inside(J.pen, [0, -58]), open, t); cloak(g, J, { fall, t, wind }); tails(g, J, t, 0.2 + wind); for (const [grow, lean, i] of plume) feather(g, inside(J.head, [-6 + i * 1.5, -35 + Math.abs(i - 4) * 0.5]), lean, 47 - Math.abs(i - 5) * 1.7, 1.1, grow, i === 0 || i === 8);
}

// ---------- How it moves ----------
const KNEEL = { hip: [-7, -17], lean: 0.36, neck: 0.72, footN: [-10.9, -4.2, 2.95], footF: [13.5, -5, 0], kneeN: -1, kneeF: -1, handN: [13, -21], handF: [14, -20] }, STAND = { hip: [0, -35.5], lean: 0.01, neck: -0.06, footN: [-4, -5, 0], footF: [7, -5, 0], kneeN: -1, kneeF: -1, handN: [22.4, -43], handF: [12, -34] };
export const POSES = { kneel: { ...KNEEL, pen: [27, -88, 0] }, stand: { ...STAND, pen: [24, -80, 0] } };
const pose = (more, base = KNEEL) => ({ ...base, ...more }), even = (v) => v;
const BODY = [
  [0, pose({})], [1.3, pose({})], [T.one, pose({ hip: [-7, -16.6], lean: 0.39, neck: 0.8 }), ease.out], [T.one + HOLD, pose({ hip: [-7, -16.6], lean: 0.39, neck: 0.8 })], [1.95, pose({ lean: 0.33, neck: 0.66 }), ease.both], [T.two - 0.06, pose({ lean: 0.34, neck: 0.68 })], [T.two + 0.02, pose({ hip: [-7, -16.6], lean: 0.38, neck: 0.78 }), ease.out], [T.two + HOLD, pose({ hip: [-7, -16.6], lean: 0.38, neck: 0.78 })],
  [3.18, pose({ lean: 0.3, neck: 0.5 }), ease.both], [3.44, pose({ lean: 0.3, neck: 0.42 }), ease.out], [3.62, pose({ hip: [-5, -16.4], lean: 0.46, neck: 0.34, handN: [25.5, -34] }), ease.both], // the hand takes the pen, and the weight goes forward
  [3.72, pose({ hip: [-2, -20], lean: 0.4, neck: 0.2, footN: [-11, -14.6, 1.4], footF: [12.5, -5, 0], handN: [25, -36], handF: [14, -25] }), even],
  [3.82, pose({ hip: [1, -25], lean: 0.26, neck: 0.1, footN: [-8, -10.8, 0.6], footF: [11, -5, 0], handN: [24, -39], handF: [13, -31] }, STAND), ease.in2], [T.plant, pose({ hip: [0, -36], lean: -0.05, neck: -0.12 }, STAND), ease.out], [4.3, pose({}, STAND), ease.both],
  [T.plume - 0.05, pose({ neck: 0.02 }, STAND)], [T.plume + 0.22, pose({ hip: [0, -35.8], lean: -0.05, neck: -0.2 }, STAND), ease.out], [5.5, pose({ neck: -0.1 }, STAND), ease.both],
];
const PEN = [ // the nib's middle, and how the pen leans
  [0, { p: [27, -88, 0] }], [0.98, { p: [27, -88, 0] }], [1.14, { p: [29, -91, 0.14] }, ease.both], [1.3, { p: [16, -82, -1.1] }, ease.in2], [T.one, { p: [-1.5, -47.5, -1.86] }, ease.out], [T.one + HOLD + 0.32, { p: [-1.5, -47.5, -1.86] }],
  [2.14, { p: [0, -60, -1.78] }, ease.both], [2.34, { p: [7, -79, -1.66] }, ease.both], [T.two, { p: [9, -46, -1.84] }, ease.in2], [T.two + HOLD + 0.2, { p: [9, -46, -1.84] }], [3.12, { p: [32, -74, -0.6] }, ease.both], [3.34, { p: [32, -84, 0.03] }, ease.out], [3.62, { p: [27, -82, 0] }, ease.both], [3.82, { p: [25, -88, -0.03] }, ease.out], [3.9, { p: [24.5, -89, -0.03] }], [T.plant, { p: [24, -80, 0] }, ease.in],
];
const cold = [1.05, 1.6, 2.3], times = (c, k) => c.map((v) => v * k), mixed = (a, b, v) => a.map((x, i) => lerp(x, b[i], v));
const FAR = new Set(["upperF", "foreF", "shoulderF", "thighF", "shinF", "footF"]), ORDER = ["upperF", "foreF", "shoulderF", "thighF", "footF", "shinF", "footN", "thighN", "shinN", "body", "scarf", "head", "helmet", "pen", "upperN", "foreN", "shoulderN"];
const MOTES = (() => { const r = rng(21); return Array.from({ length: 90 }, () => ({ x: (r() - 0.5) * 100, y: (r() - 0.5) * 150, z: r() * 46 - 16, v: 0.4 + r(), s: 0.13 + r() ** 3 * 0.4, w: r() * 9 })); })();
const CHIPS = (() => { const r = rng(5); return Array.from({ length: 70 }, () => ({ a: r() * TAU, v: 8 + r() ** 2 * 62, d: 0.3 + r() * 0.6, s: 0.14 + r() * 0.2, z: r() * 40 })); })();

/** All parts of the figure at their places. `each(name, joint)` answers with how to print it: one or more looks. */
export function show(film, P, J, base, { kind = 0, open = 0, helmet = false, skip = [], each = null } = {}) {
  for (const name of ORDER) {
    if (skip.includes(name) || (name === "helmet" && !helmet)) continue;
    const key = name.replace(/[NF]$/, ""), j = key === "scarf" ? [...J.neck, J.body[2] * 0.6] : key === "helmet" ? J.head : J[name];
    for (const { kind: metal = kind, pop = 1, ...look } of each?.(name, j) ?? [{}]) { const a = key === "head" ? P.head[open ? 1 : 0] : Array.isArray(P[key]) ? P[key][metal] : P[key]; film.print(base.move(j[0], j[1]).rz(j[2]).size(pop), a.box, { ink: a.ink, plate: a.plate, kind: metal ? 2 : 1, detail: 1.5, grain: 5, clip: false, seed: 6, ...look }); }
  }
}

// ---------- One picture ----------
export function frame(film, t, s) {
  const a = s.art, u = s.u, shut = t - T.shut, one = t - T.one - HOLD, two = t - T.two - HOLD, card = [-50, -84, 100, 168], whole = { clip: false, round: [-50, -84, 50, 84, 3.4] };
  const body = track(BODY, t), breath = Math.sin(t * 2.6) * 0.35 * (1 - part(t, 1.3, T.one)), float = Math.sin(t * 2.2) * 0.9 * (1 - part(t, 0.9, 1.1)), p = { ...body, hip: [body.hip[0], body.hip[1] + breath * 0.4], lean: body.lean + breath * 0.012, pen: track(PEN, t).p.map((v, i) => v + (i === 1 ? float : 0)) }, J = joints(p);
  // Camera: to the middle; close to the face when the eyes open; back as the hero stands up.
  const v = s.alone || s.rest ? 0 : ease.both(part(t, 0.1, 1.05)) - ease.both(part(t, T.shut + 0.2, T.shut + 0.7)), close = ease.soft(part(t, 2.8, 3.3)) * (1 - ease.soft(part(t, 3.5, 4.06))), push = 1 + 0.045 * ease.soft(part(t, 0.7, T.one)) * (1 - ease.out(part(t, T.one + HOLD, 2.1))) + 0.3 * close + 0.03 * ease.soft(part(t, 4.3, T.plume)) * (1 - ease.out(part(t, T.plume, 5.1)));
  const jolt = ring(t - T.plant, 8, 9) * 2.6 + ring(one, 9, 10) * 0.8 + ring(two, 9, 10) * 0.8 + ring(t - T.snap, 9, 10) * 1.2; film.cam = s.camera(v, { x: 7 * u * close, y: 14 * u * close - (s.rest ? 0 : jolt), zoom: s.alone || s.rest ? 1 : push });
  // Light: a grey-blue morning that gets warmer once the hero stands.
  const day = ease.soft(part(t, 3.4, 5.1)), sweep = part(t, T.helm, 5.5), air = mixed([0.72, 0.8, 0.93], [1.12, 1.04, 0.9], day), on = part(t, 0.25, 0.9);
  const lamp = [s.card.x + lerp(lerp(-30, 24, ease.soft(part(t, 0.3, 2.4))), lerp(-46, 52, sweep), part(t, T.helm - 0.4, T.helm)) * u, s.card.y - 46 * u, 52 * u]; film.light = { lamp, key: times(mixed([0.95, 1.1, 1.35], [1.35, 1.25, 1.1], day), 0.55 + 0.45 * on), room: times(mixed([0.4, 0.48, 0.6], [0.72, 0.72, 0.72], day), 0.45 + 0.55 * on), reach: 74 * u }; film.glow = 1;
  // The table.
  const cx = (s.card.x - film.cam[0]) * film.cam[2], cy = (s.card.y - film.cam[1]) * film.cam[2], big = film.cam[2] * u, wide = Math.hypot(s.W, s.H) * 0.62, end = ease.soft(part(shut, 0.05, 0.55)), wave = (from_, long, much, y = 0) => { const q = part(t, from_, from_ + long); return q > 0 && q < 1 ? [cx, cy + y * big, 20 * big + wide * (1 - (1 - q) ** 1.7), much * (1 - q) ** 0.8] : [0, 0, 0, 0]; };
  const turn = new Place(s.place(0, 0, s.alone ? 0 : 7 * Math.sin(part(t, 0, 0.9) * Math.PI)).ry(s.spin).m), shine = on * (1 - end);
  if (s.turning) film.frame(s.place().ry((s.turn ** 2 * Math.PI) / 2), [-50, -84, 50, 84], 3.4);
  film.cloth(a.cloth, { cover: s.cover, room: lerp(lerp(1, 0.32, ease.soft(part(t, 0, 0.7))), 0.5, end), rings: [wave(T.plant, 1, 0.9, 50), wave(T.plume, 1.1, 0.7), wave(T.shut, 1, 0.5)], glint: times(air, s.rest ? 0.3 : 0.9), shadow: [cx, cy + 3 * big, 50 * big, 84 * big], shade: [11 * big, 0.75], hole: s.turning ? 1 : 0, slide: s.slide, spill: times(air, 0.26 * shine * (0.7 + 0.5 * day)).map((c, i) => c + [0.035, 0.025, 0.012][i] * end), spillAt: [cx, cy, Math.max(90 * big, s.W * 0.34), 120 * big], light: { key: [0, 0, 0] } });
  if (s.turning) return;
  film.frame(turn, s.alone ? [-50, -84, 50, 84] : [-48.6, -82.4, 48.6, 82.4], s.alone ? 3.4 : 1.2);
  film.print(turn, card, { ...whole, ink: film.plain, flat: [0.03, 0.036, 0.045] });
  if (shut < 0.75) { hallway(film, t, s, a, turn, { air, on, day, cx, cy, big }); film.print(turn, card, { plate: a.edge, kind: 1, detail: 1.6, grain: u, clip: false, light: { room: [0.55, 0.58, 0.64] } }); if (two > 0.3) film.print(turn, card, { plate: a.edge, kind: 2, detail: 1.6, grain: u, clip: false, alpha: part(two, 0.3, 0.8), light: { room: [0.6, 0.63, 0.68] } }); }

  // The hero. The new armour runs out from the two places the pen touched.
  if (t <= T.shut - 0.25) {
    const base = turn.move(X0, FLOOR, 4).size(K), C1 = inside(joints(track(BODY, T.one)).shoulderN, [0, -9.4]), C2 = [9, -44], r1 = one > 0 ? 62 * ease.out(part(one, 0, 0.85)) : 0, r2 = two > 0 ? 66 * ease.out(part(two, 0, 0.8)) : 0;
    // The place that was touched moves with the body.
    const shift = (c, t0) => { const b = joints(track(BODY, t0)).body, q = from(b, c); return inside(J.body, q); }, c1 = shift(C1, T.one), c2 = shift(C2, T.two), hot = (x) => times(cold, 1.15 * (1 - part(x, 0.45, 0.95)));
    const fall = 1.22 * part(t, 3.62, 4.34) + 0 * t, gust = ring(t - T.plume, 1.6, 2.4), wind = 0.16 * part(t, 3.6, 4) + 0.5 * Math.max(0, part(t, T.plume, T.plume + 0.12) - part(t, T.plume + 0.3, 5.7)) + 0.1 * Math.abs(gust);
    const plume = Array.from({ length: 9 }, (_, i) => { const q = t - T.plume - i * 0.045; return [q <= 0 ? 0 : 1 - Math.exp(-12 * q) * Math.cos(10 * q), -0.86 + i * 0.13 + (q > 0 ? 0.72 * Math.exp(-4.2 * q) * Math.cos(6.5 * q) : 0), i]; }), open = t < T.snap ? 0 : ease.spring(part(t, T.snap, T.snap + 0.7), 1.6, 6);
    soft(a, J, t, { fall, wind, plume, open }); film.picture(a.soft, { old: a.cloth_, mip: false });
    film.dot(...turn.point(X0 - 2, FLOOR + 0.5, 1), 5.4 * u, [0, 0, 0], { cover: 0.62, long: 7.4 }); film.flush();
    const boost = lerp(1.75, 1.12, day), rimlight = { x: 0.016, y: -0.012, color: times(air, 0.34 * on + 0.5 * day) }, ink = { rim: rimlight, soak: 0.3 }, behind = t > 2.36 && t < 3.04;
    const penLook = () => { const c = from(J.pen, c2); return two <= 0 ? [{ kind: 0, ...ink, rim: null }] : two < 0.95 ? [{ kind: 0, soak: 0.45, wave: [...c, r2 * 1.5, 5], uncover: -1 }, { kind: 1, soak: 0.45, boost, wave: [...c, r2 * 1.5, 5], uncover: 1, heat: hot(two), glow: 0.4 * (1 - part(two, 0.3, 0.9)) }] : [{ kind: 1, soak: 0.45, boost }]; };
    film.print(base, BOX, { ink: a.cloth_, clip: false, soak: 0.45 });
    if (behind) show(film, a.P, J, base, { skip: ORDER.filter((n) => n !== "pen"), each: penLook });
    const each = (name, j) => {
      if (name === "pen") return penLook(); if (name === "head" || name === "scarf") return [ink];
      if (name === "helmet") { const q = part(t, T.helm, T.helm + 0.34); return [q < 1 ? { kind: 1, ...ink, boost, wave: [-10, -2, 46 * ease.out(q), 4], uncover: 1, heat: times(cold, 1.1), glow: 0.3, pop: 1 + 0.05 * (1 - q) } : { kind: 1, ...ink, boost, heat: cold, wave: [0, 0, 200, 9], glow: 0.3 * (1 - ease.out(part(t, T.helm + 0.34, T.helm + 0.6))), pop: 1 + 0.03 * ring(t - T.helm - 0.34, 4, 9) }]; }
      const far = FAR.has(name), age = far ? two : one, c = from(j, far ? c2 : c1), r = far ? r2 : r1; if (age <= 0) return [{ kind: 0, ...ink }];
      const d = Math.hypot(...c), since = r > d ? age - 0.85 * (1 - (1 - Math.min(0.99, d / 64)) ** (1 / 3)) : -1, pop = 1 + 0.06 * ring(since, 3.4, 8), glow = 0.55 * (1 - part(age, 0.35, 1.05)); if (age > 1.1) return [{ kind: 1, ...ink, boost }];
      return [{ kind: 0, ...ink, wave: [...c, r, 4.5], uncover: -1 }, { kind: 1, ...ink, boost, wave: [...c, r, 4.5], uncover: 1, heat: hot(age), glow, pop }];
    };
    show(film, a.P, J, base, { open: t > T.eye, helmet: t > T.helm, skip: behind ? ["pen"] : [], each });
    // Where the nib lies on the shoulder: a small cold star, and chips of light.
    for (const [q, c, hold] of [[one, c1, HOLD], [two, c2, HOLD]]) { const f = q > -hold && q < 0.3 ? 1 - ease.in2(part(q, 0, 0.3)) : 0, w = base.point(c[0], c[1], 3); if (f) { film.dot(...w, 5.5 * u * f, times(cold, 0.42 * f)); for (let i = 0; i < 4; i++) film.dot(...w, 0.42 * u, times(cold, f), { long: (i % 2 ? 11 : 20) * f * ease.out(part(q, -hold, 0)), turn: 0.18 + (i * Math.PI) / 4 }); } if (q > 0 && q < 0.95) for (let i = 0; i < 46; i++) { const m = CHIPS[i], l = part(q, 0, m.d); if (l >= 1) continue; const d = m.v * (1 - Math.exp(-4 * q)) * 0.5, h = (1 - l) ** 1.5; film.dot(...base.point(c[0] + Math.cos(m.a) * d, c[1] + Math.sin(m.a) * d * 0.8 + 36 * q * q, 3 + m.z * q * 0.4), m.s * u * 1.5, times(cold, h), { long: 1 + 4 * Math.exp(-5 * q), turn: m.a }); } }
    // The pen leaves a line of light when it's quick.
    let old = null; for (let i = 0; i < 16; i++) { const q = track(PEN, t - i * 0.007).p, n = base.point(q[0], q[1], 2), h = 1 - i / 16; if (old) { const d = Math.hypot(n[0] - old[0], n[1] - old[1]) / u; if (d > 0.7) film.dot((n[0] + old[0]) / 2, (n[1] + old[1]) / 2, 4 * u, 1.3 * u * h, times(cold, 0.3 * h * clamp(d * 0.35)), { long: Math.max(1, d * 0.62), turn: Math.atan2(n[1] - old[1], n[0] - old[0]) }); } old = n; }
    if (t > T.plant && t < T.plant + 0.7) { const q = part(t, T.plant, T.plant + 0.7), w = base.point(24, 0, 1); for (let i = 0; i < 26; i++) { const m = CHIPS[i], x = Math.cos(m.a) * m.v * 0.5 * ease.out(q); film.dot(w[0] + x * u, w[1] - Math.abs(Math.sin(m.a)) * 8 * Math.sin(q * Math.PI) * u * 0.6, w[2], (0.5 + 1.1 * q) * u, times(air, 0.16 * (1 - q)), { long: 1.6 }); } }
    film.flush();
  }
  // A red cloth flies past, and behind it stands the new portrait.
  const pass = part(t, 5.42, T.shut + 0.04);
  if (t > T.shut - 0.25) finish(film, shut, s, turn, { come: 1, gap: 1, free: true, far: 0, light: times(air, 1.5), hot: [1.7, 1.65, 1.5] });
  if (pass > 0 && pass < 1) { const n = 56, x = lerp(60, -262, pass * pass * 0.25 + pass * 0.75), size = 1.04; for (let i = 0; i < n; i++) { const q = i / n, h = Math.sin(q * 9 + t * 13), d = Math.cos(q * 9 + t * 13), b = 0.84 + 0.3 * d; film.print(turn.move(x + q * 200 * size, h * 4 - 2, 30).size(size), [0, -95, 200 / n + 0.12, 190], { ink: a.banner, cut: [q, 0, q + 1 / n + 0.0006, 1], clip: false, light: { room: times(mixed([0.9, 0.92, 0.98], [1, 1, 1], 0.5), b), key: [0, 0, 0] } }); } }
}

/** Morning sky, the hall in front of it, and the light that falls in. */
function hallway(film, t, s, a, turn, { air, on, day, cx, cy, big }) {
  const u = s.u, bright = on * (0.74 + 0.1 * day), flat = { key: [0, 0, 0] }, slow = (t - 2) * 0.5;
  film.print(turn.move(-slow * 0.6, 0, -46), [-77, -108, 154, 154], { ink: a.sky, light: { ...flat, room: times(air, 0.25 + bright) } });
  film.print(turn.move(0, 0, -20), [-69, -104, 138, 209], { ink: a.hall, light: { ...flat, room: times(mixed([0.72, 0.82, 0.98], [1.06, 1.02, 0.96], day), 0.4 + 0.6 * on) } });
  film.rays = { on: 0.16 * on * (1 + day), x: cx, y: cy - 46 * big, long: 0.5 };
  for (const [i, [x, top, w]] of WINDOWS.entries()) { const lean = 0.3 - x * 0.0035 + slow * 0.02, alpha = on * (0.15 + 0.1 * day) * (i === 2 ? 1.25 : 1); film.beam(turn.move(x * 1.03, top * 0.62, -12).rz(lean), [-w * 0.62, 0, w * 1.24, 142], { tint: air, alpha, soft: [0.34, 0.75], time: t + i * 3 }); if (Math.abs(x * 1.1 - Math.sin(lean) * 100) < 36) film.dot(...turn.point(x * 1.1 - Math.sin(lean) * 100, 62 + (i % 2) * 6, -6), 2.6 * u, times(air, alpha * 0.9), { long: 4.6 }); }
  for (const m of MOTES) { const f = on * (0.5 + 0.5 * Math.sin(m.w + t * 1.3)) * 0.34; film.dot(...turn.point(m.x + Math.sin(m.w + t * 0.5) * 3, m.y + t * 1.4 * m.v, m.z), m.s * u * 1.5, times(air, f)); } film.flush();
}
