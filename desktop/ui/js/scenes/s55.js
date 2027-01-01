// Level 55.
import { at, lerp, part, ease, rng, clamp, ring, TAU } from "./film.js";
import { INK, CREAM, sheet } from "./ink.js";
import { warmUp, finish, edge } from "./s10.js";
import { drawFish, drawBody, drawTail, drawLeg, drawSide, drawFront, drawLid, drawDot, drawDrop, SIDE_EYE, EYES } from "./s55-a.js";
import { drawRocks, drawGate, drawFoam, drawPool, drawBoat, drawCoat, drawHelm, drawPen, drawSky } from "./s55-b.js";

export const needs = ["falls", "ribbon"];
/** How far the final picture reaches beyond the card. */
export const ROOM = { left: 24, top: 22, right: 27, bottom: 24, beside: 19 };
/** What the portrait leaves out, because the scene shows it itself. */
export const OFF = { companion: null };
export const TIMES = { turn: 0.28, spill: 0.5, jump: 0.96, again: 1.68, dip: 2.24, draw: 2.62, swim: 3.02, over: 3.82, loose: 4.2, burst: 4.54, stop: 5.02, head: 5.1, blink: 5.72, shut: 5.58, lie: 5.96, words: 6.42, end: 7.95, still: 3 };
const T = TIMES;
export const sounds = [
  [0.02, "card"], [0.3, "water", 3.4], [0.98, "hop"], [1.5, "splash", 0.8], [1.7, "hop"], [2.32, "splash", 1.15], [2.4, "wood", 1], [2.62, "pen", 0.3], [3.04, "rise", 0.8],
  // Over the edge: nothing at all.
  [3.84, "hush"], [4.54, "gong"], [4.6, "thunder", 1.9], [4.62, "scales", 0.5], [5.04, "drips", 1.2], [5.32, "breath", 0.5, 0.7], [5.86, "ring", 0.6, 0.5], [6.1, "scales", 0.4],
];
const day = { room: [1, 1, 1], key: [0, 0, 0] }, times = (c, k) => c.map((v) => v * k), mixed = (a, b, v) => a.map((x, i) => lerp(x, b[i], v));

export function* make(film, { u, k }) {
  const a = {}, near = clamp(k * 1.1, 4.5, 7), two = (name, [ink, plate], more) => { a[name] = film.picture(ink, more); a[`${name}Plate`] = film.picture(plate, more); };
  two("fish", drawFish(near * 2)); two("body", drawBody(8), { wrap: true }); yield; two("tail", drawTail(7)); two("leg", drawLeg(7)); two("side", drawSide(7)); yield;
  const front = drawFront(near); let step; while (!(step = front.next()).done) yield; two("front", step.value); two("lid", drawLid(near)); a.dot = film.picture(sheet(20, 20, 9, drawDot)); yield;
  a.rocks = film.picture(sheet(130, 230, 4, drawRocks(3))); yield; a.rocks2 = film.picture(sheet(130, 230, 4, drawRocks(8))); yield;
  a.gate = film.picture(sheet(96, 62, 13, drawGate)); a.foam = film.picture(sheet(120, 46, 6, drawFoam(2))); a.lip = film.picture(sheet(120, 46, 8, drawFoam(6, false))); a.drop = film.picture(sheet(12, 16, 8, drawDrop)); yield; a.pool = film.picture(sheet(360, 46, 4, drawPool)); a.sky = film.picture(sheet(360, 150, 4, drawSky)); yield;
  a.boat = film.picture(sheet(84, 22, 8, drawBoat)); a.coat = film.picture(sheet(56, 52, 8, drawCoat)); a.helm = film.picture(sheet(44, 30, 8, drawHelm)); a.pen = film.picture(sheet(24, 96, 8, drawPen)); a.edge = film.picture(sheet(100, 168, k, edge, "#000")); yield;
  // A wire of gold: round, and the same all along.
  a.wire = film.picture(sheet(8, 16, 2, (g) => { for (let y = 0; y < 16; y++) { g.fillStyle = `rgb(${y < 1 || y > 14 ? 0 : 255},${Math.round(70 + 170 * Math.sin(((y + 0.5) / 16) * Math.PI))},120)`; g.fillRect(0, y, 8, 1); } }, "#000"), { wrap: false });
  a.data = new Float32Array(9 * 2 * 200); a.way = null; warmUp(film, a.gate, a.frontPlate); yield; return a;
}

// ---------- The small one ----------
const LIP = -52, FOOT = 62, SUN = -104, way = (y) => { const q = clamp((58 - y) / 134); return lerp(16, 0, q) + Math.sin(q * TAU) * 12 * (1 - q); };
/** Where the fish is in the world of the falls, which way it looks, how long it is, and how strongly it swims. */
function fishAt(t) {
  const leap = (t0, t1, x0, x1, h) => { const p = part(t, t0, t1), y = (q) => FOOT + 4 - h * 4 * q * (1 - q), x = lerp(x0, x1, p); return { x, y: y(p), h: [(x1 - x0) * 1.5, -h * 4 * (1 - 2 * p)], L: 25, wag: 0.1 + 0.1 * Math.abs(1 - 2 * p), beat: 17 }; };
  if (t < T.jump) return { x: 37, y: FOOT + lerp(9, 3, ease.soft(part(t, 0.5, T.jump))), h: [-0.25, -1], L: 25, wag: 0.16, beat: 15 };
  if (t < T.jump + 0.56) return leap(T.jump, T.jump + 0.56, 37, 27, 46);
  if (t < T.again) { const q = part(t, T.jump + 0.56, T.again); return { x: lerp(27, 36, ease.soft(q)), y: FOOT + 4 + Math.sin(q * Math.PI) * 9 - q * 2, h: [-0.25, lerp(1, -1, ease.both(part(q, 0.1, 0.7)))], L: 25, wag: 0.14, beat: 15 }; }
  if (t < T.again + 0.66) return leap(T.again, T.again + 0.66, 36, 23, 78);
  if (t < T.swim) { const q = part(t, T.again + 0.66, T.swim), up = ease.soft(part(q, 0.25, 0.75)); return { x: lerp(23, 16.5, up), y: FOOT + 4 + Math.sin(Math.min(1, q * 2) * Math.PI) * 9 - up * 8, h: [-0.1, lerp(1, -1, ease.both(part(q, 0.05, 0.5)))], L: 25, wag: 0.1, beat: 11 }; }
  const y = (v) => (v < T.over ? 58 - 134 * part(v, T.swim, T.over) ** 2.1 : -76 - 28 * (1 - Math.exp(-12 * (v - T.over)))), Y = y(t), up = part(t, T.over - 0.1, T.over + 0.2); const long = ease.in2(part(t, T.loose - 0.1, T.loose + 0.03)); return { x: way(Y) * (1 - up), y: Y, h: [(way(Y - 2) - way(Y)) * (1 - up), -2], slim: 1 - 0.45 * long, L: lerp(25, 11, ease.soft(up)) * (1 + 0.25 * long), wag: lerp(0.15, 0.03, up), beat: 24 };
}
/** Lays a curve down as two rows of corners. Gives the points back with their directions. */
function strip(film, data, P, wide, { u, tile = 48, shade = null, flip = 1 }) {
  let long = 0, tx = 1, ty = 0; const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 0.01 * u) { tx = dx / l; ty = dy / l; } if (i) long += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) / u;
    const w = wide(i / (n - 1), long) * u, nx = -ty * flip, ny = tx * flip, s = shade ? shade(p[2], i / (n - 1)) : 1, x = tile ? long / tile : i / (n - 1); out.push({ x: p[0], y: p[1], z: p[2], tx, ty, nx, ny, w, long });
    for (const v of [-1, 1]) { const o = (i * 2 + (v > 0 ? 1 : 0)) * 9; data[o] = p[0] + nx * w * v; data[o + 1] = p[1] + ny * w * v; data[o + 2] = p[2]; data[o + 3] = x; data[o + 4] = v; data[o + 5] = tx; data[o + 6] = ty; data[o + 7] = long; data[o + 8] = s; }
  }
  film.lay(data, n * 2); return out;
}
function fish(film, t, f, place, a, { light, clip, eyes = 0, alpha = 1 }) {
  const l = Math.hypot(...f.h) || 1, hx = f.h[0] / l, hy = f.h[1] / l, P = [], o = place.point(0, 0), ux = place.point(1, 0), size = ux[0] - o[0];
  for (let i = 0; i <= 18; i++) { const q = i / 18, back = (q - 0.4) * f.L, side = Math.sin(t * f.beat - q * 4.6) * f.L * f.wag * (0.12 + 1.1 * q ** 1.6); P.push(place.point(f.x - hx * back - hy * side, f.y - hy * back + hx * side)); }
  const pts = strip(film, (a.small ??= new Float32Array(9 * 2 * 20)), P, () => f.L * 0.3 * (f.slim ?? 1), { u: size, tile: 0 }); film.ribbon(0, 18, { boost: 1.45, soak: 0, ink: a.fish, plate: a.fishPlate, tube: 0, detail: 1.4, grain: 0.6, clip, light, alpha });
  if (eyes > 0) for (const [q, v] of [[0.153, -0.13], [0.307, -0.15]]) { const p = pts[Math.round(q * 18)], k = f.L / 60; film.print(at(p.x + p.nx * p.w * v, p.y + p.ny * p.w * v, p.z).size(size * k), [-4.9, -4.9, 9.8, 9.8], { ink: film.plain, round: [-4.9, -4.9, 4.9, 4.9, 4.9], light: day, alpha: eyes, clip, tint: [0.965, 0.933, 0.859] }); film.print(at(p.x + p.nx * p.w * v, p.y + p.ny * p.w * v, p.z).size(size * k), [-2.9, -3, 5.8, 5.8], { ink: a.dot, light: day, alpha: eyes, clip }); }
}

// ---------- The falls ----------
const DROPS = (() => { const r = rng(17); return Array.from({ length: 250 }, () => [r(), r(), r(), r(), r()]); })();
function falls(film, t, s, a, place, { clip, lit, line, rush = 0, rain = 1, hero = true, f = fishAt(t) }) {
  const night = ease.soft(part(t, T.burst - 0.06, T.burst + 0.22)), dusk = mixed([1, 1, 1], [0.44, 0.27, 0.1], night), flow = 92 * t, clear = ease.soft(part(t, T.swim + 0.1, T.over)), dull = mixed([0.5, 0.58, 0.55], [1, 0.99, 0.94], clear), tone = (k = 1) => ({ room: times(mixed([0.78, 0.86, 0.83], [1, 1, 0.97], clear), lit * k).map((v, i) => v * dusk[i]), key: [0, 0, 0] });
  film.print(place, [-180, -236, 360, 186], { ink: a.sky, clip, light: { room: times(dull, lit * 0.94).map((v, i) => v * dusk[i]), key: [0, 0, 0] } });
  film.print(place.move(0, SUN), [-13.4, -13.4, 26.8, 26.8], { ink: film.plain, round: [-13.4, -13.4, 13.4, 13.4, 13.4], flat: mixed(times(mixed([0.5, 0.56, 0.5], [1.12, 1.04, 0.82], clear), lit), [0.98, 0.6, 0.2], night), clip, alpha: 0.25 + 0.75 * clear });
  film.falls(place, [-100, LIP - 6, 200, 130], { body: [LIP, 74, 92], flow, rush, line, clip, tint: tone(1 - 0.27 * part(t, T.swim, T.swim + 0.14) * (1 - part(t, T.over - 0.28, T.over - 0.04))).room, sun: times([0.16, 0.14, 0.07], clear * lit) });
  film.print(place, [-192, -106, 130, 230], { ink: a.rocks, clip, light: tone() }); film.print(place.size(-1, 1), [-192, -104, 130, 230], { ink: a.rocks2, clip, light: tone() });
  // Spray where the water leaves the edge, half in front of the gate.
  film.print(place, [-26.5, LIP - 31.5, 53, 34.2], { ink: a.gate, clip, light: tone() }); for (const [x, w, m, d] of [[-76, 74, 1, 0], [2, 78, -1, 2.1], [-34, 62, 1, 4]]) { const y = Math.sin(t * 2.2 + d) * 0.7; film.print(place.move(x + w / 2, LIP + 1.5 + y).size(m, 1), [-w / 2, -w * 0.25, w, w * 0.383], { ink: a.lip, clip, light: { room: tone().room.map((v, i) => v * lerp(0.84, [0.48, 0.58, 0.545][i], part(t, T.swim, T.swim + 0.14))), key: [0, 0, 0] } }); }
  if (t < T.loose + 0.03) { const ink = { clip, light: { lamp: [s.card.x - 40 * s.u, s.card.y - 60 * s.u, 90 * s.u], room: times([1, 1, 0.98], lit), key: times([0.9, 0.86, 0.74], lit), reach: 120 * s.u } }, dark = ease.soft(part(t, T.over - 0.06, T.over + 0.12)); if (dark > 0) ink.light = { room: times(ink.light.room, 1 - dark * 0.97), key: times(ink.light.key, 1 - dark) }; fish(film, t, f, place, a, { ...ink, eyes: dark }); }
  const bob = (d) => Math.sin(t * 2.6 + d) * 0.8;
  film.print(place, [-180, FOOT + 3, 360, 50], { ink: a.pool, clip, light: tone() }); for (const [x, y, w, m, d] of [[-92, FOOT + 4, 84, 1, 0], [-20, FOOT + 3, 78, -1, 1.7], [34, FOOT + 5, 66, 1, 3.4]]) film.print(place.move(x + w / 2, y + bob(d)).size(m, 1), [-w / 2, -w * 0.25, w, w * 0.36], { ink: a.foam, clip, light: tone() });
  // Where it fell back in.
  for (const [t0, x, n, k] of [[T.jump + 0.55, 27, 26, 0.8], [T.again + 0.65, 23, 38, 1.15], [T.jump, 37, 12, 0.5], [T.again, 36, 14, 0.6]]) { const age = t - t0; if (age < 0 || age > 0.8) continue; for (let i = 0; i < n; i++) { const [q, r, w, d] = DROPS[i], vx = (q - 0.5) * 62 * k, vy = -(38 + r * 62) * k, p = place.point(x + (q - 0.5) * 9 + vx * age, FOOT + vy * age + 190 * age * age), size = (0.55 + w * 0.9) * s.u; if (vy * age + 190 * age * age > 6) continue; film.dot(p[0], p[1], 0, size * 1.5, times([0.06, 0.09, 0.09], lit), { cover: 1 }); film.dot(p[0], p[1], 0, size, times([1.1, 1.14, 1.05], lit), { cover: 1, long: 1 + d * 0.5, turn: Math.atan2(vy + 380 * age, vx) }); } }
  if (hero) boat(film, t, s, a, place, { clip, tone });
  for (let i = 0; i < 70; i++) { const [q, r, w, d] = DROPS[i + 60], y = ((r + t * (1.5 + w)) % 1) * 200 - 100, p = place.point((q - 0.5) * 360 + y * 0.08, y); film.dot(p[0], p[1], 2, (0.16 + d * 0.14) * s.u, times([0.5, 0.56, 0.53], lit * (1 - clear) * rain), { long: 26, turn: 1.49 }); } film.flush();
}
/** The boat, and the one in it with the pen. */
function boat(film, t, s, a, place, { clip, tone }) {
  const rock = Math.sin(t * 2.4) * 0.025 + ring(t - T.draw - 0.1, 2, 4) * 0.05, P = place.move(-24, 69 + Math.sin(t * 2.4 + 0.6) * 0.8).rz(rock), k = 0.72, up = ease.both(part(t, T.again + 0.05, T.again + 0.4)), low = ease.both(part(t, T.dip, T.dip + 0.26)) - ease.out(part(t, T.draw - 0.03, T.draw + 0.2)), wind = ease.soft(part(t, T.draw - 0.1, T.draw)) * (1 - part(t, T.draw, T.draw + 0.1)), turn = 0.24 + 1.98 * low + wind * 0.12 - 0.12 * ring(t - T.draw - 0.2, 3, 6), lean = low * 0.16;
  const how = { clip, light: tone(1.1) }, body = P.rz(lean), arm = body.move(7, -25.2).rz(turn).size(k), head = body.move(1.4, -28.6).rz(-0.34 * up + 0.3 * low).size(k); film.print(arm, [-12, -62, 24, 96], { ...how, ink: a.pen }); film.print(body.size(k), [-26, -50, 56, 52], { ...how, ink: a.coat }); film.print(head, [-22, -27, 44, 30], { ...how, ink: a.helm }); film.print(P.size(k), [-42, -11, 84, 22], { ...how, ink: a.boat });
}

export function frame(film, t, s) {
  const a = s.art, u = s.u, shut = t - T.shut, still = s.alone || s.rest, v = still ? 0 : ease.both(part(t, 0.1, 0.9)) - ease.both(part(t, T.lie + 0.08, T.lie + 0.6));
  if (still) return quiet(film, s, a);
  const land = t - T.head - 0.36; film.cam = s.camera(v, { y: -(ring(t - T.burst - 0.06, 9, 9) * 2 + ring(land, 7, 9) * 3) });
  const z = film.cam[2], view = [(-s.W / 2 / z + film.cam[0] - s.card.x) / u, (-s.H / 2 / z + film.cam[1] - s.card.y) / u, (s.W / 2 / z + film.cam[0] - s.card.x) / u, (s.H / 2 / z + film.cam[1] - s.card.y) / u], cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z, big = z * u, end = ease.soft(part(t - T.lie, 0, 0.7));
  const turn = new (at(0, 0).constructor)(s.place(0, 0, still ? 0 : 7 * Math.sin(part(t, 0, 0.9) * Math.PI)).ry(s.spin).m), base = at(s.card.x, s.card.y).size(u, u, u), card = [-50, -84, 100, 168];
  film.light = { lamp: [s.card.x - 20 * u, s.card.y - 50 * u, 80 * u], key: [1, 1, 1], room: [0.6, 0.6, 0.6], reach: 110 * u }; film.glow = 1;
  if (s.turning) film.frame(s.place().ry((s.turn ** 2 * Math.PI) / 2), [-50, -84, 50, 84], 3.4);
  const wide = still ? 0 : ease.both(part(t, T.spill, T.spill + 0.46)) - ease.both(part(t, T.burst - 0.02, T.burst + 0.34));
  if (wide < 0.999) { const q = part(t, T.lie - 0.12, T.lie + 0.88); film.cloth(a.cloth, { cover: s.cover, room: t < 2 ? lerp(1, 0.3, ease.soft(part(t, 0, 0.6))) : lerp(0.34, 0.5, end), rings: [q > 0 && q < 1 ? [cx, cy, 30 * big + Math.hypot(s.W, s.H) * 0.62 * (1 - (1 - q) ** 1.7), 0.6 * (1 - q) ** 0.8] : [0, 0, 0, 0]], glint: [0.9, 0.75, 0.4], shadow: [cx, cy + 3 * big, 50 * big, 84 * big], shade: [11 * big, 0.75], hole: s.turning ? 1 : 0, slide: s.slide, spill: t < 2 ? times([0.1, 0.16, 0.14], part(t, 0.3, 0.6)) : mixed([0.34, 0.27, 0.12], [0.05, 0.035, 0.012], end), spillAt: [cx, cy, Math.max(90 * big, s.W * 0.34), 120 * big], light: { key: [0, 0, 0] } }); }
  if (s.turning) return;
  const over = (q, i) => lerp([-50, -84, 50, 84][i], view[i] + (i < 2 ? -3 : 3), q), box = [0, 1, 2, 3].map((i) => over(wide, i)), frame_ = wide > 0 ? base : turn; film.frame(frame_, box, 3.4 * (1 - wide));
  const D = t > T.loose - 0.02 ? dragon(film, t, s, a, base, view, wide < 0.3) : null;
  D?.behind();
  if (shut < 0.75) {
    // The world of the falls: first as large as the card, then right behind the one who swims.
    const f = fishAt(t), go = ease.both(part(t, T.swim + 0.02, T.swim + 0.46)), top = ease.soft(part(t, T.over - 0.12, T.over + 0.14)), Z = lerp(1 + 0.04 * ease.soft(part(t, T.dip, T.draw)), 3.3, go), F = [lerp(0, f.x * 0.55, go) * (1 - top), lerp(lerp(0, f.y - 5, go), SUN, top)], rush = part(t, T.swim + 0.24, T.swim + 0.5) * (1 - part(t, T.over - 0.04, T.over + 0.04));
    const place = frame_.size(Z).move(-F[0], -F[1]), ink = ease.in2(part(t, T.draw, T.draw + 0.22)), line = [lerp(64, -90, ink), lerp(3.1, 2.3, go), 3.4, t > T.draw ? 1 : 0]; falls(film, t, s, a, place, { clip: true, lit: part(t, T.turn, 0.5), line: t > T.draw ? line : [1e4, 0, 0, 0], rush, rain: wide, hero: Z < 3.2, f });
  }
  const gone = ease.soft(part(wide, 0.15, 0)); if (gone > 0 && shut < 0.75) film.print(frame_, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, alpha: gone, light: { room: [0.85, 0.85, 0.85] } });
  // All of this happens behind the head, so the portrait is there when it moves away.
  if (t > T.shut - 0.3) finish(film, shut, s, turn, { come: part(t, T.shut - 0.3, T.shut), gap: 1, far: 70, light: [1.6, 1.3, 0.7], hot: [2.6, 1.7, 0.5] });
  D?.front();
}

/** The still version: the small one below, the long one above, and the line of ink that joins them. */
function quiet(film, s, a) {
  const u = s.u, t = 2.96, place = at(s.card.x, s.card.y).size(u, u, u), box = [-50, -84, 50, 84]; film.cam = s.camera(0); const [X, Y, Z] = film.cam; film.glow = 1; film.light = { lamp: [s.card.x - 20 * u, s.card.y - 50 * u, 80 * u], key: [1, 1, 1], room: [0.9, 0.9, 0.9], reach: 110 * u };
  if (!s.alone) film.cloth(a.cloth, { cover: s.cover, room: 0.5, shadow: [(s.card.x - X) * Z, (s.card.y + 3 * u - Y) * Z, 50 * u * Z, 84 * u * Z], shade: [11 * u * Z, 0.75], slide: s.slide, spill: [0.05, 0.05, 0.03], spillAt: [s.card.x, s.card.y, 90 * u, 120 * u], light: { key: [0, 0, 0] } });
  film.frame(place, box, 3.4); falls(film, t, s, a, place, { clip: true, lit: 1, rain: 0, line: [-90, 3.1, 3.4, 1], f: { x: way(38), y: 38, h: [way(36) - way(38), -2], L: 30, wag: 0.14, beat: 15 } });
  const K = [[-17, -25], [-30, -33], [-43, -47], [-38, -66], [-20, -73], [2, -66], [22, -58], [40, -63], [47, -48], [36, -35], [20, -37], [6, -45]], P = [], n = 90; for (let i = 0; i < n; i++) { const v = (i / (n - 1)) * (K.length - 1), j = Math.min(K.length - 2, Math.floor(v)), q = v - j, c = [-1, 0, 1, 2].map((o) => K[clamp(j + o, 0, K.length - 1)]); P.push(place.point(...[0, 1].map((d) => 0.5 * (2 * c[1][d] + (c[2][d] - c[0][d]) * q + (2 * c[0][d] - 5 * c[1][d] + 4 * c[2][d] - c[3][d]) * q * q + (3 * c[1][d] - c[0][d] - 3 * c[2][d] + c[3][d]) * q ** 3)), 2)); }
  const light = { lamp: [s.card.x - 34 * u, s.card.y - 62 * u, 84 * u], key: [1.2, 1.1, 0.95], room: [1, 0.98, 0.94], reach: 130 * u }, metal = { kind: 3, detail: 1.3, grain: 0.6, boost: 1.4, soak: 0, light }, pts = strip(film, a.data, P, (q) => 7.4 * (0.8 + 0.2 * part(q, 0, 0.1)) * lerp(1, 0.35, part(q, 0.5, 1) ** 1.2), { u, tile: 24, flip: -1 }), e = pts.at(-1), h = pts[0], k = (1.25 * h.w) / 16;
  film.print(at(e.x, e.y, e.z).rz(Math.atan2(e.ty, e.tx)).size((e.w / 15) * 2.1), [-4, -32, 54, 64], { ...metal, ink: a.tail, plate: a.tailPlate }); film.ribbon(0, n - 1, { ink: a.body, plate: a.bodyPlate, tube: 0.62, detail: 1.1, grain: 0.6, boost: 1.4, soak: 0, light });
  const head = at(h.x, h.y, h.z).rz(Math.atan2(h.ty, h.tx)).size(k, -k), [x, y, r] = SIDE_EYE; film.print(head, [-74, -42, 88, 82], { ...metal, ink: a.side, plate: a.sidePlate }); film.print(head, [x - r, y - r, r * 2, r * 2], { ink: film.plain, round: [x - r, y - r, x + r, y + r, r], tint: [0.965, 0.933, 0.859], light: day }); film.print(head, [x - 4.6, y - 3, 6, 6], { ink: a.dot, light: day });
  film.print(place, [-50, -84, 100, 168], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, light: { room: [0.9, 0.9, 0.9] } });
}

// ---------- The long one ----------
const LONG = 600, N = 150, CLOSE = 1.34;
/** The way it takes: out of the middle, twice around the card, out at the top, and down again right in front of you. Each point with its distance from the start, in units. */
function route(a, film, view, u) {
  const X = clamp((view[2] - view[0]) * 0.4, 60, 124), Y = clamp((view[3] - view[1]) * 0.385, 58, 76), key = [X, Y, u, film.cam[2]].map((v) => Math.round(v * 20)).join(); if (a.way?.key === key) return a.way;
  const list = [], Zc = (film.far * (1 - 1 / CLOSE)) / film.cam[2] / u, curve = (q, p) => { const m = 1 - q; return p[0] * m ** 3 + 3 * p[1] * m * m * q + 3 * p[2] * m * q * q + p[3] * q ** 3; }, spin = (q) => { const g = 1 - (1 - clamp(q / 0.42)) ** 1.7, th = -Math.PI / 2 - q ** 1.3 * 2 * TAU, r = g * (1 + 0.12 * Math.sin(th * 1.5 + 0.8) * q); return [Math.cos(th) * X * r, Math.sin(th) * Y * r, Math.sin(th + 0.5) * 34 * g, th]; };
  const last = spin(1); for (let i = 0; i <= 320; i++) { const p = i / 320; if (p <= 0.78) { const [x, y, z, th] = spin(p / 0.78); list.push([x, y, z, th]); } else { const q = (p - 0.78) / 0.22, x = curve(q, [last[0], -74, -52, 0]), y = curve(q, [last[1], last[1] - 14, -230, -6]), z = curve(q, [last[2], -10, Zc * 0.9, Zc]); list.push([x, y, z, -Math.PI / 2 - 2 * TAU + Math.atan2(x, -y)]); } }
  let long = 0; list.forEach((p, i) => { if (i) { const o = list[i - 1]; long += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); } p.push(long); }); const top = list[Math.round(320 * 0.86)][4]; return (a.way = { key, list, all: long, top });
}
function onRoute(R, d) { if (d <= 0) return [0, -d, 0, -Math.PI / 2]; const L = R.list; let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m][4] < d) lo = m; else hi = m; } const q = clamp((d - L[lo][4]) / (L[hi][4] - L[lo][4] || 1)); return [0, 1, 2, 3].map((i) => lerp(L[lo][i], L[hi][i], q)); }
const HOME = -Math.PI / 2 - 2 * TAU - 3.71;
function dragon(film, t, s, a, base, view, apart) {
  const u = s.u, R = route(a, film, view, u), leadAt = (v) => lerp(lerp(15 + ease.soft(part(v, T.loose, T.burst + 0.06)) * 66, R.top, ease.both(part(v, T.burst - 0.14, T.stop + 0.03)) * 0.97 + 0.03 * part(v, T.stop, T.head + 0.1)), R.all, ease.over(part(v, T.head, T.head + 0.4), 0.9)), lead = leadAt(t), body = Math.min(LONG, 16 + lead * 1.02), grow = 0.34 + 0.06 * part(t, T.loose, T.burst - 0.1) + 0.6 * ease.soft(part(t, T.burst - 0.1, T.burst + 0.24)), flat = ease.both(part(t, T.lie, T.lie + 0.5));
  const P = []; for (let i = 0; i < N; i++) {
    const q = i / (N - 1), [x, y, z, th] = onRoute(R, lead - q * body), m = ease.both(part(t, T.lie + q * 0.1, T.lie + 0.44 + q * 0.14)), sway = Math.sin(t * 2.4 - q * 15) * 1.6 * (1 - m) * part(q, 0.02, 0.2); let px = x, py = y, pz = z;
    if (m > 0) { const h = HOME + q * TAU * 1.015, c = Math.cos(h), n = Math.sin(h), rr = 1 / (Math.abs(c / 61.5) ** 5 + Math.abs(n / 95.5) ** 5) ** 0.2, r0 = Math.hypot(x, y), th2 = lerp(th, h, m), r2 = lerp(r0, rr, m) + Math.sin(m * Math.PI) * 14; px = Math.cos(th2) * r2; py = Math.sin(th2) * r2; pz = r0 < 64 && m < 0.97 ? -12 : lerp(z, 3 + 3 * (1 - q), m); } else if (t > T.head + 0.3 && Math.hypot(x, y) < 64 && q > 0.3) pz = -12;
    P.push(base.point(px + sway, py, pz));
  }
  const size = lerp(15.5, 10.5, flat), wide = (q) => size * (0.13 + 0.87 * grow) * (0.78 + 0.22 * part(q, 0, 0.1)) * lerp(1, 0.28, part(q, 0.5, 1) ** 1.2), data = strip(film, a.data, P, wide, { u, shade: (z) => lerp(apart ? 0.5 : 0.85, 1, part(z, -34 * u, 6 * u)) });
  // First it's all a dark shape. Then the gold begins where the head is, and everything that streams past that place is gold.
  const soft_ = 1 - 0.45 * Math.sin(flat * Math.PI), lit = T.burst + 0.1, front = t < lit ? -20 : lead - lerp(leadAt(lit), Math.min(120, R.top - LONG - 80), ease.both(part(t, lit, T.stop + 0.04))) + 4, calm = ease.soft(part(t, T.stop, T.stop + 0.5)), look = s.look ?? [0, 0];
  const light = { lamp: [s.card.x - 34 * u, s.card.y - 62 * u, 84 * u], key: times(mixed([1.5, 1.35, 1], [1.2, 1.12, 0.96], calm), soft_), room: times([0.94, 0.93, 0.9], soft_), reach: 130 * u }, skin = { ink: a.body, plate: a.bodyPlate, gold: [front, 12, 60], dark: [0.02, 0.018, 0.02], heat: times([1.7, 0.95, 0.22], 1 - part(t, T.stop - 0.1, T.stop + 0.2)), tube: 0.62, detail: 1.1, grain: 1, boost: 1.4, soak: 0, light };
  const STEP = 5, parts = []; for (let i = 0; i < N - 1; i += STEP) { const e = Math.min(N - 1, i + STEP); parts.push([i, e, (P[i][2] + P[e][2]) / 2]); } parts.sort((x, y) => x[2] - y[2]);
  const gold = ease.soft(part(t, lit - 0.02, lit + 0.06)), dress = (far) => { const g = ease.soft(part(front - far, 0, 20)); return { clip: false, kind: 3, detail: 1.3, grain: 1, boost: 1.4, soak: 0, tint: times([1, 1, 1], Math.max(0.03, g)), light }; };
  const LEGS = [[0.15, 0], [0.19, 1.9], [0.6, 3.1], [0.645, 4.6]], leg = (q, d) => { const i = Math.round(q * (N - 1)), p = data[i], k = (p.w / 15) * lerp(0.86, 0.72, flat); film.print(at(p.x + p.nx * p.w * 0.42, p.y + p.ny * p.w * 0.42, p.z + 1).rz(Math.atan2(p.ty, p.tx) + (1 - flat) * (0.5 + 0.35 * Math.sin(t * 9 + d)) + flat * 0.1).size(k), [-13, -9, 40, 50], { ink: a.leg, plate: a.legPlate, ...dress(p.long) }); };
  const piece = ([from, to]) => { film.ribbon(from, to, skin); for (const [q, d] of LEGS) { const i = Math.round(q * (N - 1)); if (i >= from && i < to) leg(q, d); } if (to === N - 1 && grow > 0.2) { const p = data[N - 1], k = (p.w / 15) * 2.1; film.print(at(p.x, p.y, p.z).rz(Math.atan2(p.ty, p.tx) + Math.sin(t * 4) * 0.1).size(k), [-4, -32, 54, 64], { ink: a.tail, plate: a.tailPlate, ...dress(p.long) }); } if (from === 0 && lead < R.top - 1) side(); };
  const ball = (place, x, y, r, d, lid = 0, dim = 1) => { film.print(place, [x - r, y - r, r * 2, r * 2], { ink: film.plain, round: [x - r, y - r, x + r, y + r, r], tint: times([0.92, 0.885, 0.805], dim), light: day, clip: false }); film.print(place, [x - d + look[0] * (r - d) * 0.8, y - d + look[1] * (r - d) * 0.8, d * 2, d * 2], { ink: a.dot, light: day, clip: false }); if (lid > 0) film.print(place, [x - r * 1.17, y - r * 1.17, r * 2.34, r * 2.34 * lid], { ink: a.lid, plate: a.lidPlate, cut: [0, 0, 1, lid], kind: 3, boost: 2.5, soak: 0, clip: false, light }); };
  const wire = (pts, w, dim = 1) => { const d = strip(film, a.spare ??= new Float32Array(9 * 2 * 30), pts, (q) => w * (1 - q * 0.72) * Math.min(1, 0.25 + q * 9), { u, tile: 0 }); film.ribbon(0, pts.length - 1, { ink: film.blank, plate: a.wire, tube: 0.9, detail: 0.2, boost: 1.5, gold: [1e4, 1, 1], light: { ...light, room: times(light.room, Math.max(0.04, gold) * dim), key: times(light.key, gold * dim) } }); const e = d.at(-1); film.print(at(e.x, e.y, e.z).size(u * w * 0.52), [-4.5, -3, 9, 12], { ink: a.drop, light: day, clip: false }); };
  /** The head from the side, as long as it flies. */
  const side = () => { const p = data[0], k = (1.25 * p.w) / 16, up = p.ny < -0.12 ? -1 : 1, place = at(p.x, p.y, p.z + 0.5).rz(Math.atan2(p.ty, p.tx)).size(k, k * up); film.print(place, [-74, -42, 88, 82], { ink: a.side, plate: a.sidePlate, ...dress(0), tint: times([1, 1, 1], Math.max(0.03, gold)) }); ball(place, SIDE_EYE[0], SIDE_EYE[1], SIDE_EYE[2], SIDE_EYE[2] * 0.52); };
  return {
    behind() { if (flat > 0.3) film.ribbon(0, N - 1, { ...skin, flat: [0, 0, 0, 0.5 * part(flat, 0.3, 1)], shift: [3 * u, 5 * u, 0] }); if (apart) for (const q of parts) if (q[2] < 0) piece(q); },
    front() {
      film.lay(a.data, N * 2); for (const q of parts) if (q[2] >= 0 || !apart) piece(q);
      drops(film, t, s, a, base, view); if (lead < R.top - 1) return;
      // And then from close by. It comes out of the dark.
      const near_ = lerp(0.22, 1, ease.soft(part(t, T.head + 0.12, T.head + 0.36))) * (1 - 0.42 * Math.sin(flat ** 0.7 * Math.PI));
      const p = data[0], k = lerp(1, 0.285, flat) * u, place = at(p.x + flat * 2 * u, p.y - flat * 11 * u, p.z + 2).rz(-0.05 * ring(t - T.head - 0.3, 2.2, 5) + 0.1 * flat * (1 - 0) - 0.5 * Math.sin(flat * Math.PI)).size(k), blink = (from) => Math.min(ease.soft(part(t, from, from + 0.08)), 1 - ease.soft(part(t, from + 0.12, from + 0.25)));
      const hang = (m, h) => { const pts = []; for (let i = 0; i < 24; i++) { const q = i / 23, l = q * (h ? 74 : 104); pts.push(place.point(m * (20 + Math.sin(q * 2.5) * (h ? 40 : 62)) + Math.sin(t * 2.6 - q * 5 + m + h) * 5 * q, (h ? 36 : 26) + l * 0.34 - Math.sin(q * 3.1) * (h ? 10 : 26) + Math.sin(t * 2.1 - q * 4 + h) * 4 * q, 3)); } return pts; };
      film.print(place, [-90, -84, 180, 170], { ink: a.front, plate: a.frontPlate, clip: false, kind: 3, detail: 1.7, grain: 1, boost: 1.5, soak: 0, light, tint: [near_, near_, near_] }); for (const [x, y, r] of EYES) ball(place, x, y, r, r * 0.52, Math.max(blink(T.blink), blink(T.end - 0.75)), lerp(0.5, 1, ease.soft(part(t, T.head + 0.16, T.head + 0.32))) * (1 - 0.36 * Math.sin(flat ** 0.7 * Math.PI)));
      for (const m of [-1, 1]) for (const h of [1, 0]) wire(hang(m, h), h ? 1.5 * k / u : 2.1 * k / u, near_);
    },
  };
}
/** Water that nobody has caught yet: it flies, it stops, it turns to gold, and in the end it falls. */
function drops(film, t, s, a, base, view) {
  const w = view[2] - view[0], h = view[3] - view[1], gold = ease.soft(part(t, T.stop - 0.04, T.stop + 0.18)), fall = Math.max(0, t - T.lie - 0.05);
  for (const [q, r, v, d, k] of DROPS) {
    const from = T.burst + k * 0.3, go = 1 - Math.exp(-5.5 * Math.max(0, t - from)); if (go <= 0) continue; const x = lerp(0, view[0] + q * w, go), y = lerp(-6, view[1] + r * h, go) + (t - from) * 1.5 + fall * fall * (190 + d * 120), on = 1 - part(fall, 0.3, 0.75); if (on <= 0 || y > view[3] + 8) continue;
    const p = base.point(x, y, lerp(0, d * 60 - 12, go)), size = (0.9 + v * v * 2.1) * s.u, speed = (1 - go) * 5 + fall * 5, turn = fall > 0 ? Math.PI / 2 : Math.atan2(y + 6, x), twinkle = 0.75 + 0.25 * Math.sin(t * 5 + q * 30);
    film.dot(p[0], p[1], p[2], size * 1.35, [0.05 * on, 0.05 * on, 0.04 * on], { cover: 0.9 * on, long: 1 + speed, turn }); film.dot(p[0], p[1], p[2], size, times(mixed([0.75, 0.85, 0.82], [1.25, 0.8, 0.28], gold), on), { cover: on, long: 1 + speed, turn }); film.dot(p[0] - size * 0.25, p[1] - size * 0.3, p[2] + 1, size * 0.42, times(mixed([1.1, 1.15, 1.1], [2.6, 2.1, 1.1], gold), on * twinkle));
  }
  film.flush();
}
