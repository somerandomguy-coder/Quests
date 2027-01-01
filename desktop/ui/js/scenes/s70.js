// Level 70.
import { at, lerp, part, ease, rng, clamp, ring, Place, TAU } from "./film.js";
import { sheet, INK } from "./ink.js";
import { warmUp, finish, edge } from "./s10.js";
import { drawBank, drawPerch, drawGate, pressGate, drawGuard, drawLance } from "./s70-a.js";
import { sheetOnPage, photo, drop, drawTop, drawScrap, drawRest, LINES, way, restLine, long, weave } from "./s70-b.js";
import { standing, standingSteps } from "../hero/pieces.js";
import { gearAt } from "../legend/data.js";

export const needs = ["rift", "flap", "silk", "heaven", "wipe"];
export const WIDE = true;
export const ROOM = { left: 4, top: 6, right: 21, bottom: 8, beside: 22 };
export const TIMES = { turn: 0.28, held: 0.92, twitch: 0.98, again: 1.3, sink: 1.56, push: 1.72, tight: 2.12, rip: 2.34, more: 2.74, free: 2.88, fall: 2.94, gone: 3.56, there: 4.36, rise: 4.26, open: 4.84, lift: 5, join: 4.7, wound: 5.66, change: 5.34, wipe: 5.96, shut: 6.24, clear: 6.2, land: 7.3, words: 6.5, end: 8, still: 5.9 };
const T = TIMES;
export const sounds = [
  [0.02, "card"], [T.twitch, "scratch", 0.6], [T.again, "scratch", 1], [T.push, "creak", 0.6], [T.rip, "rip", 0.42, 0.8], [T.more, "rip", 0.5, 1], [T.fall - 0.04, "gale", 1.3], [T.there - 0.62, "chimes", 1.5, 1], [T.open, "horns"], [T.lift, "cloth", 1], [T.join + 0.1, "cloth", 1.4], [T.change, "ring", 0.9, 1.5], [T.wipe - 0.04, "sail", 0.8], [T.land - 0.5, "chimes", 0.9, 0.4],
];
const day = { lamp: [0, -400, 300], reach: 700, room: [1, 1, 1], key: [0, 0, 0] }, times = (c, k) => c.map((v) => v * k), HOME = [0, 0, 1];
const MAN = [-24, -63, 48, 66], TALL = 52 / 900; // the hero's box in units of the sky, with the feet at 0

export function* make(film, { k, look, stock, from }) {
  const a = { k, stock, from }, U = Math.min(innerWidth / 96, innerHeight / 105), dpr = Math.min(devicePixelRatio || 1, 2), q = clamp(U * dpr, 5, 11); a.q = q;
  a.banks = []; for (const seed of [3, 7, 11, 14]) { a.banks.push(film.picture(sheet(120, 46, q, drawBank(seed)))); yield; }
  a.perch = film.picture(sheet(44, 18, q, drawPerch)); yield; a.gate = film.picture(sheet(150, 198, q * 0.72, drawGate)); yield; a.gold = film.picture(sheet(150, 198, q * 0.72, pressGate, "#000")); yield;
  a.guard = film.picture(sheet(84, 128, q * 0.8, drawGuard)); yield; a.lance = film.picture(sheet(14, 130, q * 0.8, drawLance)); yield;
  // The hero: as until now, and in what's new. The new scarf lies around the neck, its ends are the long band.
  const before = gearAt(69).worn, z = U, opt = { front: true, k: TALL * z, x: (-MAN[0] - 232 * TALL) * z, y: (-MAN[1] - 900 * TALL) * z }, W = MAN[2] * z, H = MAN[3] * z, all = {};
  for (const [name, worn] of [["old", { ...look, companion: null, head: before.head, scarf: before.scarf }], ["tied", { ...look, companion: null }], ["bare", { ...look, companion: null, scarf: null }]]) { for (const step of standingSteps(worn, W, H, opt, [14, 120])) { const all = step(); yield; if (all) break; } all[name] = standing(worn, W, H, opt); }
  a.old = film.picture(all.old.ink); yield; a.oldPlate = all.old.plate && film.picture(all.old.plate); yield; a.fresh = film.picture(around(all.bare.ink, all.tied.ink, opt)); yield; a.freshPlate = all.bare.plate && film.picture(all.bare.plate); yield;
  a.tip = film.picture(sheet(22, 14, 6, (g) => { g.fillStyle = "#8c1f1b"; g.beginPath(); g.moveTo(0.5, 7); g.lineTo(13, 0); g.lineTo(13, 14); g.fill(); }));
  a.rest = restLine(); a.data = null; const art = a; yield;
  warmUp(film, a.perch, a.freshPlate ?? a.gold); film.size(64, 64); film.begin(); film.heaven(at(0, 0), [-9, -9, 18, 18], { now: [1, 0, 1, 50], sun: [0, 0, 9] }); film.rift([0, 0, -9, 9], [1, 5, 1]); film.rift([0, 0, -9, 9], [1, 5, 1], { dim: [0.5, 0.2, 0.3], spot: [0, 0, 9, 9], spill: [1, 1, 1] }); film.flap([0, 0, -9, 9], [1, 5, 1], a.perch, [-9, -9, 18, 18], [0.5, 9, 9, 0], 1, [0, 0, 0], { dim: [0, 0, 1], spot: [0, 0, 1, 1] }); weave(film, [[0, 0, 1, 4], [9, 0, 1, 4]]); film.silk(0, 1, { look: [1, 1, 1, 0] }); film.wipe([9, -9, 1, 1]); film.end(); yield;
  return art;
}
/** The neck of one drawing in another: only where there's cloth in both. */
function around(bare, tied, { k, x, y }) {
  const m = bare.width / (MAN[2] * (k / TALL)), c = document.createElement("canvas"); c.width = bare.width; c.height = bare.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(bare, 0, 0);
  const X = Math.round((x + 96 * k) * m), Y = Math.round((y + 236 * k) * m), w = Math.round(276 * k * m), h = Math.round(128 * k * m), A = g.getImageData(X, Y, w, h); g.clearRect(X, Y, w, h); g.drawImage(tied, 0, 0); const B = g.getImageData(X, Y, w, h); g.clearRect(0, 0, c.width, c.height); g.drawImage(bare, 0, 0);
  for (let i = 0; i < A.data.length; i += 4) if (A.data[i + 3] > 250 && A.data[i] > 90 && A.data[i + 1] > 80 && B.data[i] - B.data[i + 1] > 40) { A.data[i] = B.data[i]; A.data[i + 1] = B.data[i + 1]; A.data[i + 2] = B.data[i + 2]; }
  g.putImageData(A, X, Y); return c;
}

// ---------- Where everything is ----------
const fallen = (t, H) => 3.4 * H * ease.both(part(t, T.fall, T.there)) + H * 0.012 * Math.sin(part(t, T.more, T.fall + 0.1) * Math.PI) * -1;
const unitOf = (s) => (s.alone ? s.u * 0.98 : Math.min(s.W / 96, s.H / 105));
/** The page as paper: the sheet on it, or else the card that has just been turned over. Measured once for every size of the window. */
function pageOf(film, s) {
  const a = s.art, key = `${s.W}x${s.H}`; if (a.page?.key === key) return a.page;
  const sheet_ = sheetOnPage(a.from), page = (a.page = { key, sheet: sheet_ }), z = s.near * s.u;
  if (sheet_) Object.assign(page, { line: sheet_.line, x0: sheet_.x0, x1: sheet_.x1, from: sheet_.x, to: sheet_.x + sheet_.w, big: sheet_.k, deep: sheet_.line + 13 * sheet_.k });
  else Object.assign(page, { line: (LINES[0] - 84) * z, x0: -33 * z, x1: 43 * z, from: -50 * z, to: 50 * z, big: Math.max(0.6, z / 4), deep: (LINES[0] - 84 + 4.4) * z });
  page.up = Math.min(35, (page.line - (sheet_ ? sheet_.y : page.from * 1.68)) / page.big - 9);
  const d = film.k, box = (page.box = [-s.W / 2, -s.H / 2, s.W, page.deep + s.H / 2 + 16 * page.big]), c = photo(sheet_, box, d, a), g = c.getContext("2d"); g.setTransform(d, 0, 0, d, (s.W / 2) * d, (s.H / 2) * d);
  if (!sheet_) { g.save(); g.translate(-50 * z, -84 * z); g.scale(z, z); const p = new Path2D(); p.roundRect(0, 0, 100, 168, 3.4); g.clip(p); drawTop(a.stock, z)(g); g.restore(); a.top = film.picture(sheet(100, 168, a.k, drawTop(a.stock, a.k)), { old: a.top }); a.calm = film.picture(sheet(100, 168, a.k, drawTop(a.stock, a.k, 1 / z)), { old: a.calm }); }
  for (const t of [a.plain, a.lined, a.whole]) film.forgetPicture(t); a.plain = film.picture(c, { mip: false });
  // The line, bent as far as it goes.
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 70; i++) { const q = i / 70, x = lerp(page.x1, page.x0, q); g[i ? "lineTo" : "moveTo"](x, page.line - page.up * page.big * bell(q) - 2.2 * page.big); } g.stroke(); a.lined = film.picture(c, { mip: false });
  a.whole = sheet_ ? film.snap(box, () => { film.print(at(0, 0), box, { ink: a.lined, clip: false, light: day }); empty(film, s, at(s.card.x, s.card.y).size(s.u), true); }) : null;
  return page;
}
/** How hard it pushes: below 0 it takes a run. */
function pushing(t, k) {
  const shy = ring(t - T.twitch, 7, 9) * (t >= T.twitch) * 3 + ring(t - T.again, 7, 8) * (t >= T.again) * 5, down = ease.soft(part(t, T.sink, T.push)) * 7, q = part(t, T.push, T.tight), up = ease.out(q) * 29 + part(t, T.tight, T.rip) * 6 + (t > T.rip ? ring(t - T.rip, 4.2, 7) * 22 : 0);
  return { shift: -Math.abs(shy) * 0.5 + (t < T.push ? down : 7 * (1 - ease.soft(part(t, T.push, T.push + 0.1)))), up: t < T.push ? 0 : up * k, shake: part(t, T.push + 0.1, T.rip) * (t < T.rip ? 1 : 0) };
}
const bell = (q) => Math.sin(clamp(q) * Math.PI) ** 0.62;

/** The way of the long line: first it lies on the page, then it flies, and then it hangs around the hero. In window pixels, on the page's own height. */
function pathOf(s, page, U, hero) {
  const a = s.art, key = `${page.key}|${hero}`; if (a.path?.key === key) return a.path; const { W, H } = s, w = Math.min(W, H * 1.3), p = [], n0 = 60, D = fallen(9, H);
  for (let i = 0; i <= n0; i++) { const q = i / n0; p.push([lerp(page.x1, page.x0, q), page.line - page.up * page.big * bell(q), 1, 0, 0]); }
  const first = a.rest[0], x0 = page.x0, y0 = page.line, keys = [[T.free, x0, y0], [T.free + 0.13, x0 - 0.09 * w, y0 - 0.024 * H], [3.18, x0 - 0.13 * w, y0 - 0.075 * H], [3.34, x0 + 0.03 * w, y0 - 0.08 * H], [3.5, 0.24 * w, -0.2 * H], [3.7, 0.21 * w, 0.1 * H], [3.92, -0.2 * w, 0.06 * H], [4.14, -0.25 * w, -0.22 * H], [4.36, 0.08 * w, -0.4 * H], [4.56, 0.45 * w, -0.24 * H], [T.join, first[0] * U * Math.min(1, (W / 2 / U - 5) / 46), first[1] * U + hero]], n1 = 900, t1 = [];
  for (let i = 1; i < n1; i++) { const t = lerp(T.free, T.join, i / n1), [x, y] = way(keys, t); p.push([x, y - fallen(t, H), 2, 0, 0]); t1.push(t); }
  const start = p.length; const tight = Math.min(1, (W / 2 / U - 5) / 46); for (const [x, y, side, back] of a.rest) p.push([x * U * tight, y * U + hero - D, side, 1, back]);
  const l = long(p), lap = l[n0], all = l.at(-1), join = l[start], head = (t) => { if (t <= T.free) return lap; if (t >= T.join) { const q = part(t, T.join, T.wound); return lerp(join, all, 1 - (1 - q) ** 1.9); } const q = (t - T.free) / (T.join - T.free) * n1, i = Math.min(n1 - 1, Math.floor(q)), A = l[n0 + i], B = l[Math.min(l.length - 1, n0 + i + 1)]; return lerp(A, B, q - i); };
  return (a.path = { key, p, l, lap, all, join, hang: all - join, head, start });
}
/** All points of the line at a time, from its tail to its head. */
function lineAt(t, s, page, path, U, offset) {
  const { p, l } = path, head = path.head(t), length = lerp(path.lap, path.hang, ease.both(part(t, T.free + 0.1, T.join + 0.05))), tail = Math.max(0, head - length), D = fallen(t, s.H), out = [], n = 320, wide = lerp(2.6, 5.4 * U, ease.soft(part(t, T.free + 0.06, 3.5))), slack = ease.soft(part(t, T.free, T.free + 0.2)), loose = part(t, T.free + 0.05, 3.3), calm = part(t, T.wound - 0.3, T.wound + 0.1); let i = 1;
  for (let j = 0; j <= n; j++) {
    const d = lerp(tail, head, j / n); while (i < l.length - 1 && l[i] < d) i++; const A = p[i - 1], B = p[i], v = clamp((d - l[i - 1]) / (l[i] - l[i - 1] || 1)), on = d > path.join ? 1 : 0, from = d - tail, to = head - d, near = part(d, path.join - 12 * U, path.join);
    const side = on ? lerp(A[2], B[2], v) : lerp(Math.cos((path.join - d) / (25 * U)) * 1.3, -1, near), dx = B[0] - A[0], dy = B[1] - A[1], m = Math.hypot(dx, dy) || 1, sway = loose * lerp(1.9, 0.42, calm) * U * Math.sin(d / (lerp(12, 7.5, calm) * U) - t * lerp(11, 2.6, calm)) * part(to, 0, 14 * U);
    const taper = Math.min(1, 0.12 + from / (9 * U)) * Math.min(1, lerp(1, 0.2 + to / (7 * U), part(t, 3.5, 4.2))), w = Math.max(2.6 * (1 - part(t, 3.5, 4)), lerp(2.6, wide * taper, loose)), q = (i - 1 + v) / 60, lax = i <= 60 ? page.up * page.big * slack * (bell(q) - 0.5 * Math.sin(q * Math.PI) ** 2) : 0;
    out.push([lerp(A[0], B[0], v) - (dy / m) * sway, lerp(A[1], B[1], v) + lax + D + (dx / m) * sway + (on ? offset : 0), clamp(lerp(1, side, loose * part(w, 4, 14) * part(t, 3.14, 3.5)), -1, 1), w, 1, on && lerp(A[4], B[4], v) > 0.5 ? 1 : 0]);
  }
  return out;
}

// ---------- The picture ----------
const STREAM = (() => { const next = rng(72), out = []; for (let i = 0; i < 7; i++) { const par = 0.5 + (i % 4) * 0.28 + next() * 0.1, side = i % 2 ? 1 : -1; out.push({ bank: i % 4, x: side * (0.55 + next() * 0.5), par, y: par * (46 + (i / 7) * 290), size: 0.34 + par * 0.36, flip: next() < 0.5 ? -1 : 1 }); } return out.sort((a, b) => a.par - b.par); })();
const SHORE = [[2, -0.95, 33, 0.5, 0.5, 1, 0.92], [0, 0.98, 31, 0.48, 0.5, -1, 0.92], [1, -0.5, 42, 0.5, 0.62, -1, 1], [3, 0.55, 43, 0.52, 0.64, 1, 1], [0, 0.1, 53, 0.66, 0.9, 1, 1], [2, -0.9, 52, 0.74, 0.95, -1, 1], [1, 0.95, 53, 0.78, 1, 1, 1]]; // bank, x in half windows, y, size, how fast, flip, alpha

/** How fast everything comes down, in units per picture at 60 a second, and half of that is what an eye sees as one. */
const speed = (t, H, U) => Math.max(0, fallen(t + 0.006, H) - fallen(t - 0.006, H)) / U;
/** One bank, and blurred while it flies past. */
function bank(film, a, b, p, [size, flip], fast, { tint = [1, 1, 1], alpha = 1, clip }) { const k = Math.min(28, fast / size), m = ease.soft(part(fast, 0.4, 2.6)); film.print(p.size(size * flip, size), [-60, -24 - k, 120, 46 + 2 * k], { ink: a.banks[b], light: day, cut: [0, -k / 46, 1, 1 + k / 46], smear: k > 0.3 ? k / 46 : 0, tint: tint.map((v, i) => v * lerp(1, [1.18, 1.16, 1.08][i], m)), alpha: alpha * lerp(1, 0.33, m), clip }); }
/** Above the page. `c` is the middle of the picture, `hw` and `hh` are half its size in units of `U`. */
function sky(film, t, s, { U, hw, hh, far, c = [0, 0], box }) {
  const a = s.art, still = s.rest || s.alone, fast = still ? 0 : speed(t, s.H, U), base = at(c[0], c[1]).size(U, U, U), gate = still ? 1 : ease.soft(part(t, T.open + 0.05, T.open + 0.6)), bright = lerp(still ? 1 : lerp(0.75, 0.6, part(t, T.fall, T.there)), 1.12, gate), glow = [s.W ? 0 : 0, 0, 0];
  film.light = { lamp: [c[0] - 20 * U, c[1] - 90 * U, 90 * U], reach: 130 * U, key: [0.75, 0.66, 0.5], room: [0.98, 0.95, 0.88] };
  film.heaven(base, box ?? [-hw - 1, -hh - 1, hw * 2 + 2, hh * 2 + 2], { now: [t, far, bright, hh], sun: [0, -hh * 0.3, 27, fast] });
  const put = (b, x, y, size, flip, alpha, par, tint = [1, 1, 1]) => { if (y > hh + 30 || y < -hh - 60 * size) return; bank(film, a, b, base.move(x, y), [size, flip], fast * par, { alpha, tint, clip: Boolean(s.alone) }); };
  for (const q of STREAM) if (q.par < 0.9) put(q.bank, q.x * hw, q.y - far * q.par, q.size, q.flip, 0.92, q.par, [0.93, 0.95, 0.94]);
  const y0 = 47 - far * 0.55; if (y0 > -hh - 20) {
    film.beam?.(base.move(0, y0 - 24), [-16, -28, 32, 40], { tint: times([1.5, 1.15, 0.6], 0.5 + gate * 0.9), alpha: 1, soft: [0.4, 1], clip: Boolean(s.alone) });
    film.print(base.move(0, y0).size(0.66), [-75, -194, 150, 198], { ink: a.gate, plate: a.gold, alpha: 1 - 0.68 * ease.soft(part(fast, 0.4, 2.4)), smear: fast > 0.3 ? (fast * 0.55) / 0.66 / 198 : 0, kind: 3, detail: 1.5, grain: U, clip: Boolean(s.alone), tint: [0.97, 0.97, 0.95] });
  }
  const gx = Math.min(hw - 17, 47), gy = 54 - far * 0.66 + (still ? 0 : ring(t - T.there, 1.2, 4) * 1.5), swing = still ? 1 : ease.over(part(t, T.open, T.open + 0.42), 1.3), held = still ? 0 : -0.05 * Math.sin(part(t, T.open - 0.16, T.open) * Math.PI);
  const pale = [0.87, 0.94, 0.93], there = ease.soft(part(-fast, -2.2, -0.5)); if (gy > -hh - 40) for (const m of [-1, 1]) {
    const p = base.move(m * gx, gy + (still ? 0 : 0.35 * Math.sin(t * 1.7 + m))).size(-m * 0.8, 0.8), clip = Boolean(s.alone); film.print(p, [-42, -128, 84, 128], { ink: a.guard, clip, tint: pale, light: day, alpha: there });
    const g = lerp(0.62, -0.15, swing) + held; film.print(p.move(28.6, -53).rz(g), [-7, -76, 14, 130], { ink: a.lance, clip, tint: pale, light: day, alpha: there }); film.print(p.move(28.6, -53), [-7.6, -8, 15, 15], { ink: a.guard, cut: [(70.6 - 7.6) / 84, (75 - 8) / 128, (70.6 + 7.4) / 84, (75 + 7) / 128], clip, tint: pale, light: day, alpha: there });
  }
  for (const [b, x, y, size, par, flip, al] of SHORE.slice(0, 4)) put(b, x * hw, y - far * par, size, flip, al, par);
}
function hero(film, t, s, { U, c, y, ribbon, base }) {
  const a = s.art, still = s.rest || s.alone, change = still ? 1 : part(t, T.change, T.change + 0.045), clip = Boolean(s.alone), hot = still ? 0 : ease.in2(part(t, T.change - 0.2, T.change)) * (1 - ease.out(part(t, T.change + 0.03, T.change + 0.56))), stretch = still ? 0 : -0.035 * Math.sin(part(t, T.lift - 0.2, T.lift) * Math.PI) + 0.03 * Math.sin(part(t, T.lift, T.lift + 0.34) * Math.PI);
  const p = base.move(0, y).size(1 - stretch * 0.6, 1 + stretch), how = { kind: 1, worn: true, detail: 1.5, grain: U, soak: 0, clip, light: { lamp: [c[0] - 14 * U, c[1] - 60 * U, 50 * U], room: [1, 0.99, 0.95], key: times([1, 0.9, 0.7], 1 + hot), reach: 90 * U }, rim: null };
  const back = ribbon.filter((q) => q[5]), n = weave(film, ribbon), look = [Math.max(0.55, 0.075 * U) * 1.1, 1.3, 1, 0], first = ribbon.findIndex((q) => q[5]), last = ribbon.findLastIndex((q) => q[5]);
  if (first >= 0) film.silk(Math.max(0, first - 1), Math.min(n - 1, last + 1), { look, time: t });
  if (hot > 0.01) { film.glow = 0.55 + hot * 0.9; film.beam(base.move(0, y - 50), [-13, -70, 26, 78], { tint: times([2.1, 1.5, 0.72], hot), alpha: 1, soft: [0.55, 1], clip: false }); } if (change < 1) film.print(p, MAN, { ...how, ink: a.old, plate: a.oldPlate, heat: times([2.6, 1.7, 0.7], hot) }); if (change > 0) film.print(p, MAN, { ...how, ink: a.fresh, plate: a.freshPlate, alpha: ease.soft(change), heat: times([2.6, 1.7, 0.7], hot) });
  if (hot > 0.01 || (t > T.change && t < T.change + 0.72)) for (let i = 0; i < 30; i++) { const w = i * 2.4 + 1, q = part(t, T.change + (i % 5) * 0.02, T.change + 0.4 + (i % 7) * 0.05), r = (5 + (9 + (i * 7) % 11) * ease.out(q)) * U, [x, Y, z] = base.point(0, y - 46, 3); film.dot(x + Math.cos(w) * r, Y + Math.sin(w) * r * 0.9, z, (t > T.change ? 0.62 : 0) * U * (1 - q), times([2.2, 1.6, 0.7], 1), { long: 2.4, turn: w }); } film.flush();
  if (first < 0) film.silk(0, n - 1, { look, time: t }); else { film.silk(0, first, { look, time: t }); film.silk(last, n - 1, { look, time: t }); }
}

export function frame(film, t, s) {
  const a = s.art, u = s.u, U = unitOf(s), still = s.rest || s.alone; film.light = day; film.glow = 0.55; film.rays.on = 0;
  if (still) return quiet(film, s);
  if (t >= T.gone || t < 0.02) drop(null);
  if (t >= T.shut) return end(film, t, s, U);
  const H = s.H, D = fallen(t, H), hw = s.W / 2 / U, hh = H / 2 / U, far = (fallen(9, H) - D) / U, page = pageOf(film, s), A = page.sheet, z = A ? 1 : lerp(1, s.near, ease.both(part(t, 0.1, 0.9)));
  // ---- High above ----
  const torn = t >= T.rip; film.cam = t > T.rise ? [0, 0, 1 + 0.05 * ease.soft(part(t, T.rise, 6.3))] : HOME;
  if (torn) {
    sky(film, t, s, { U, hw, hh, far });
    if (t > T.free) {
      const rest = 31, up = still ? 1 : ease.over(part(t, T.lift, T.lift + 0.5), 1.1), fast = speed(t, H, U), come = ease.over(part(t, T.rise, T.rise + 0.56), 0.9), bob = Math.sin((t - T.lift) * 2.3) * 0.5 * part(t, T.lift + 0.3, T.lift + 0.8), ground = rest + 5 + (1 - come) * 60 + ring(t - T.lift, 2.4, 5) * (t > T.lift ? 1.6 : 0), y = ground - 1 - up * 6 + bob, base = at(0, 0).size(U, U, U), path = pathOf(s, page, U, 0), line = lineAt(t, s, page, path, U, (y - rest) * U);
      if (t > T.rise) { const sh = 1 - 0.55 * up; film.print(base.move(0, ground), [-22, -7, 44, 18], { ink: a.perch, light: day }); film.dot(...base.point(0, ground - 1.6, 1), 11 * U * (1 - 0.25 * up), [0.25, 0.2, 0.12], { cover: 0.3 * sh, long: 1 }); film.dots.length = 0; hero(film, t, s, { U, c: [0, 0], y, ribbon: line, base }); }
      for (const [b, x, Y, size, par, flip, al] of SHORE.slice(4)) { const yy = Y - far * par; if (yy > -hh - 60) bank(film, a, b, base.move(x * hw, yy), [size, flip], fast * par, { alpha: al, clip: false }); }
      for (const q of STREAM) { const yy = q.y - far * q.par; if (q.par >= 0.9 && yy < hh + 30 && yy > -hh - 60) bank(film, a, q.bank, base.move(q.x * hw, yy), [q.size, q.flip], fast * q.par, { clip: false }); }
      if (t <= T.rise) flying(film, t, line, U, a); else tip(film, t, line, U, a);
    }
  }
  film.cam = HOME; if (t < T.gone) paper(film, t, s, page, { D, z, torn });
  if (t >= T.wipe) curtain(film, t, s);
}
function flying(film, t, line, U, a) { const n = weave(film, line); film.silk(0, n - 1, { look: [Math.max(0.55, 0.075 * U) * 1.1, 1.3, 1, 0], time: t }); tip(film, t, line, U, a); }
/** The head of the arrow, as long as it is one. */
function tip(film, t, line, U, a) {
  const k = 1 - ease.soft(part(t, 3.5, 4.3)); if (k <= 0) return; const p = line.at(-1), q = line.at(-6), big = lerp(1, U * 0.3, ease.soft(part(t, T.free, 3.4))) * k; film.print(at(p[0], p[1], 1).rz(Math.atan2(p[1] - q[1], p[0] - q[0]) + Math.PI).size(big), [-11, -7, 22, 14], { ink: a.tip, light: day, clip: false });
}

/** What's still page: dark around the line, the sheet with the line that bends, the tear and what rolls up above it. */
function paper(film, t, s, page, { D, z, torn }) {
  const a = s.art, u = s.u, A = page.sheet, big = page.big, mid = (page.x0 + page.x1) / 2, W = s.W, half = (page.to - page.from) / 2 + 3, c0 = (page.from + page.to) / 2;
  const run = ease.out(part(t, T.rip, T.rip + 0.26)), on = ease.in2(part(t, T.more, T.more + 0.22)), reach = lerp(0, 1, run), xa = lerp(lerp(mid, c0 - half, reach), -W / 2 - 200, on), xb = lerp(lerp(mid, c0 + half, reach), W / 2 + 200, on), tear = torn ? [page.deep, D, xa, xb] : [page.deep, 0, 9e4, 9e4 + 1], rag = [1, 5.4, big];
  const turned = new Place(s.place(0, 0, 0).ry(t < T.turn * 2.7 ? s.spin : 0).m), card = new Place(turned.m), m = [...card.m]; m[13] += D; const lies = new Place(m);
  if (torn) film.rift(tear, rag);
  film.under(true); film.cam = HOME;
  if (!s.turning) {
    if (A) { empty(film, s, lies); patch(film, page, torn ? a.lined : a.plain, D); }
    else {
      if (torn) patch(film, page, a.lined, D); film.cam = s.camera(ease.both(part(t, 0.1, 0.9))); const q = [...card.m]; q[13] += D / film.cam[2]; film.print(new Place(q), [-50, -84, 100, 168], { ink: t < T.held ? a.calm : a.top, clip: false, round: [-50, -84, 50, 84, 3.4], light: day });
    }
  }
  if (!A) { const v = film.cam, Z = v[2]; film.cloth(a.cloth, { cover: s.cover, room: lerp(1, 0.62, ease.soft(part(t, 0.2, 1))), shadow: [(s.card.x - v[0]) * Z, (s.card.y - v[1]) * Z + D + 3 * u * Z, 50 * u * Z, 84 * u * Z], shade: [11 * u * Z, 0.72], hole: s.turning ? 1 : 0, slide: [s.slide[0], s.slide[1] - D], light: { key: [0, 0, 0] } }); }
  film.under(false); film.cam = HOME;
  // The lamp goes from the card to the line, and everything else gets dark.
  const dusk = ease.soft(part(t, 0.06, 0.9)), go = ease.both(part(t, 0.5, 1.02)), open = torn ? ease.out(part(t, T.rip, T.rip + 0.4)) : 0, cx = A ? lerp(s.card.x, mid, go) : 0, cy = A ? lerp(s.card.y, page.line + 20, go) : page.line, rx = lerp(s.card.w * 0.8, half * 1.25, go), ry = lerp(s.card.h * 0.62, 150 * big, go);
  const lamp = { dim: [(A ? 0.66 : 0.34) * dusk, 0.1 * dusk, 0.55], spot: [cx, cy + D, rx, ry] }; film.rift(tear, rag, { ...lamp, spill: times([1, 0.74, 0.36], open * 0.55), ...(A && !s.turning ? { shadow: [0.5, 9 * u / 4, 5], card: [s.card.x - 50 * u, s.card.y - 84 * u + D, s.card.x + 50 * u, s.card.y + 84 * u + D] } : {}) });
  if (A && t > 0.3 && D > 0) drop(D); else if (A && t > 0.3) drop(0);
  if (torn) {
    const high = page.deep + s.H / 2, roll = 0.62 * ease.over(part(t, T.rip, T.rip + 0.34), 1.5) + 0.8 * ease.in2(part(t, T.more - 0.04, T.more + 0.5)); const [bx, by, bw, bh] = page.box; film.flap(tear, rag, a.whole ?? a.lined, a.whole ? [bx, by + bh, bw, -bh] : page.box, [roll, clamp(high * 0.15, 11, 40), 130 * big, 0.3], t, times([0.5, 0.36, 0.14], open), lamp); scraps(film, t, page, mid, half, D);
  }
  if (t < T.free && (A ? t > 0.06 : t >= T.held)) strain(film, t, s, page, torn);
}
/** The top of the sheet, without the line, or with it. It lies exactly over the real one. */
function patch(film, page, ink, D) { const [x, y, w, h] = page.box, top = page.sheet ? page.sheet.y : page.from * 1.68, r = [page.from, Math.max(y, top), page.to - page.from, 0]; r[3] = page.deep + 1 - r[1]; film.print(at(0, D), r, { ink, cut: [(r[0] - x) / w, (r[1] - y) / h, (r[0] + r[2] - x) / w, (r[1] + r[3] - y) / h], clip: false, light: day }); }
/** The card, and nobody is in it. Its front layer first, if it goes under what's there. */
function empty(film, s, p, over) {
  const f = s.art.face, card = [-50, -84, 100, 168], how = { clip: false, round: [-50, -84, 50, 84, 3.4], light: day }, all = [{ ...how, ink: f.paper }, { ...how, ink: f.over, plate: f.gold, kind: 3, worn: true, detail: 1.5, grain: s.u, soak: 0, seed: 9, light: { lamp: [s.card.x - 15 * s.u, s.card.y - 40 * s.u, 90 * s.u], key: [0.9, 0.9, 0.9], room: [1, 1, 1], reach: 130 * s.u } }, { ...how, ink: f.text }];
  for (const one of over ? all : all.reverse()) film.print(p, card, one);
}
/** The line and the arrow under it, and how the paper holds against them. */
function strain(film, t, s, page, torn) {
  const P = pushing(t, page.up / 35), { x0, x1, line, big } = page, n = 70, arrow = [], black = [], j = P.shake * 0.9;
  for (let i = 0; i <= n; i++) { const q = i / n, x = lerp(x1, x0, q), b = bell(q), jig = j * big * Math.sin(t * 92 + q * 9) * b * 0.5, y = line + P.shift * big - P.up * big * b + jig; arrow.push([x, y, 1, 2.6, 1]); black.push([x, Math.min(line, y - 2.2 * big * part(P.up, 0, 3)), 1, 2, 1]); }
  const a = s.art; if (!torn) {
    // Creases run away from where it pushes.
    for (let i = 0; i < 9; i++) { const q = 0.14 + 0.09 * i + 0.02 * Math.sin(i * 7), b = bell(q), x = lerp(x1, x0, q), y = line - P.up * big * b - 5 * big, L = Math.min(part(P.up, 5 + (i * 5) % 9, 30) * (26 + (i * 13) % 21) * big, y - (page.sheet ? page.sheet.y : page.from * 1.68) - 3); if (L < 2) continue; const lean = (0.5 - q) * 0.9; for (const [o, tone] of [[0, [0.56, 0.5, 0.4]], [1.3, [1, 0.98, 0.93]]]) film.print(at(x + o, y).rz(lean), [-0.55 * big, -L, 1.1 * big, L], { ink: film.plain, flat: tone, alpha: 0.62, clip: false }); }
    weave(film, black); film.silk(0, n, { look: [30, 0, 0.13, 0] });
  }
  weave(film, arrow); film.silk(0, n, { look: [30, 0, 0.92, 0] });
  const e = arrow.at(-1), f = arrow.at(-3); film.print(at(e[0], e[1], 1).rz(Math.atan2(f[1] - e[1], f[0] - e[0]) * 0.6), [-11, -7, 22, 14], { ink: a.tip, light: day, clip: false });
}
const BITS = (() => { const next = rng(17); return Array.from({ length: 34 }, () => ({ q: next() * 2 - 1, vx: (next() - 0.5) * 260, vy: -160 - next() * 420, s: 0.8 + next() * 2.4, r: next() * 9, late: next() * 0.06 })); })();
function scraps(film, t, page, mid, half, D) { for (const b of BITS) { const age = t - T.rip - Math.abs(b.q) * 0.2 - b.late; if (age < 0 || age > 0.9) continue; film.dot(mid + b.q * half + b.vx * age * page.big, page.deep + D * 0.7 + (b.vy * age + 640 * age * age) * page.big, 3, b.s * page.big, [1, 0.97, 0.9], { cover: 1 - age / 0.9, long: 1 + Math.abs(Math.sin(b.r + age * 12)) * 1.6, turn: b.r + age * 9 }); } film.flush(); }

/** The band comes past the lens. */
function curtain(film, t, s) { const u = Math.hypot(s.W, s.H) / 200, far = 128; film.wipe([lerp(-far, far + 14, ease.soft(part(t, T.wipe, T.shut))), lerp(-far - 20, far + 20, ease.both(part(t, T.clear, T.clear + 0.56))), t, u]); }

/** The table again, and the card comes down to it. */
function end(film, t, s, U) {
  const a = s.art, u = s.u, q = ease.both(part(t, T.shut, T.land)), high = (1 - q) * 9 + Math.sin(part(t, T.shut, T.end - 0.1) * TAU * 1.25) * 1.3 * (1 - part(t, T.shut, T.end - 0.1)), lean = Math.sin(part(t, T.shut, T.end - 0.1) * TAU) * 0.014 * (1 - q); film.cam = s.camera(0); const z = film.cam[2], cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z;
  film.cloth(a.cloth, { room: lerp(1.12, 1, q), shadow: [cx, cy + (3 + high * 0.9) * u * z, 50 * u * z, 84 * u * z], shade: [(11 + high * 1.6) * u * z, 0.72 - high * 0.02], slide: s.slide, light: { key: [0, 0, 0] } });
  scrap(film, t, s);
  finish(film, 1, s, at(s.card.x, s.card.y).size(u).move(0, -high, high * 2).rz(lean), { come: 1, free: true });
  if (t < T.clear + 0.6) curtain(film, t, s);
}
/** The top line of the sheet: now it's a scrap of paper. */
function scrap(film, t, s) {
  const a = s.art, u = s.u, q = part(t, T.shut + 0.1, T.land + 0.3), b = 1 - ease.out(q), swing = Math.sin(q * TAU * 1.6) * (1 - q), x = 55.5 + swing * 13 + b * 9, y = 74 - b * 190, r = 0.17 + swing * 0.8; a.scrap ??= film.picture(sheet(46, 22, a.k, drawScrap(a.stock, a.k, rng(5))));
  const p = at(s.card.x, s.card.y).size(u), box = [-23, -11, 46, 22]; film.print(p.move(x + 1 + b * 5, y + 1.6 + b * 11).rz(r).size(0.72), box, { ink: a.scrap, flat: [0.01, 0.02, 0.016], alpha: 0.42 * (1 - b * 0.8), clip: false }); film.print(p.move(x, y, b * 4).rz(r).rx(swing * 0.9).size(0.72), box, { ink: a.scrap, clip: false, light: day });
}

/** Nothing moves: above the torn edge, with the feet in the air. */
function quiet(film, s) {
  const a = s.art, t = T.still, alone = s.alone, W = alone ? 100 * s.u : s.W, H = alone ? 168 * s.u : s.H, mx = alone ? s.card.x : 0, my = alone ? s.card.y : 0, aside = alone ? 0 : Math.abs(s.card.x), low = alone ? 0.96 : s.W < 640 || aside < 60 ? 0.78 : 1;
  const U = alone ? s.u * 1.1 : Math.min(s.W / 96, s.H / 105, (s.W / 2 - aside) / 33), foot = my + H / 2 * low, c = [alone ? s.card.x : aside > 60 ? s.card.x : 0, Math.max(my, foot - 58 * U)], hw = (W / 2 + aside) / U, hh = H / 2 / U; a.below ??= film.picture(sheet(200, 40, clamp(U * 1.2, 4, 9), drawRest(a.stock, 9, rng(3)))); film.cam = HOME;
  if (alone) { film.cam = s.camera(0); film.frame(at(s.card.x, s.card.y).size(s.u), [-50, -84, 50, 84], 3.4); }
  sky(film, t, s, { U, hw, hh, far: 0, c, box: [(mx - W / 2 - c[0]) / U, (my - H / 2 - c[1]) / U, W / U, H / U] });
  const base = at(c[0], c[1]).size(U, U, U), y = 24, l = long(a.rest), tight = Math.min(1, ((alone ? 49 * s.u : s.W / 2 - aside) / U - 3) / 46), line = a.rest.map(([x, Y, side, back], i) => [c[0] + x * U * tight, c[1] + (Y + y - 31) * U, side, 5.4 * U * Math.min(1, 0.12 + l[i] / 9) * Math.min(1, 0.2 + (l.at(-1) - l[i]) / 7), 1, back]);
  film.print(base.move(0, 37), [-22, -7, 44, 18], { ink: a.perch, light: day, clip: Boolean(alone) }); hero(film, t, s, { U, c, y, ribbon: line, base });
  for (const [b, x, Y, size, , flip] of SHORE.slice(4)) film.print(base.move(x * Math.min(hw, 60), Y - 1).size(size * flip, size), [-60, -24, 120, 46], { ink: a.banks[b], light: day, clip: Boolean(alone) });
  // And under it the edge of the sheet.
  const wide = W * 1.02 / 200, k = Math.max(wide, U * 0.75), top = foot - (alone ? 20 : 11) * k * 0.8; film.print(at(mx, top).size(k), [-100, -4, 200, 40], { ink: a.below, light: day, clip: Boolean(alone) });
  const sx = alone ? mx - 38 * s.u : Math.max(mx - W / 2 + 22, c[0] - 30 * U), ly = top + 7.5 * k; film.print(at(sx, ly).size(k * 0.5), [-4, -4, 8, 8], { ink: (a.letter ??= film.picture(sheet(8, 8, 16, (g) => { g.font = "700 7px Brygada"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.fillText("A", 4, 4.5); }))), light: day, clip: Boolean(alone) });
  film.print(at(sx + 4 * k, ly), [0, -0.25 * k, W, Math.max(1.5, 0.45 * k)], { ink: film.plain, flat: [0.085, 0.072, 0.062], light: day, clip: Boolean(alone) });
  if (alone) { film.clip(false); a.edge ??= film.picture(sheet(100, 168, a.k, edge, "#000")); film.print(at(s.card.x, s.card.y).size(s.u), [-50, -84, 100, 168], { plate: a.edge, kind: 3, worn: true, detail: 1.4, grain: s.u, clip: false, light: { lamp: [s.card.x - 20 * s.u, s.card.y - 70 * s.u, 60 * s.u], key: [1.2, 1.1, 0.95], room: [0.9, 0.86, 0.78], reach: 120 * s.u } }); }
}
export function leave() { drop(null); }
