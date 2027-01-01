// Level 100.
import { at, lerp, part, ease, rng, clamp, ring, TAU } from "./film.js";
import { sheet } from "./ink.js";
import { warmUp, finish, edge } from "./s10.js";
import { studs } from "../hero/portrait.js";
import { trace, drawShape, drawNib } from "./s100-a.js";
import { drawLand } from "./s100-b.js";
import { FEATHER, COUNT, drawFeather, drawHalo, wings } from "./s100-c.js";

export const needs = ["leaf", "stars", "thread", "drop", "dawn"];
/** How far the final picture reaches beyond the card. */
export const ROOM = (w, h) => (w / h > 1.5 ? { left: 70, top: 25, right: 70, bottom: 6, beside: 70 } : { left: 40, top: 31, right: 40, bottom: 6, beside: 40 });
/** What the portrait leaves out, because the scene shows it itself. */
export const OFF = { back: null };
/** Its still picture fills the whole window. */
export const WIDE = true;
export const TIMES = { turn: 0.28, spill: 0.34, first: 0.56, go: 0.74, find: 1.62, stand: 2.56, line: 2.74, drawn: 3.6, let: 4.0, land: 4.44, day: 4.62, up: 5.24, open: 5.46, shut: 5.8, lie: 6.2, words: 6.46, end: 7.98, still: 3 };
const T = TIMES;
export const sounds = [
  [0.02, "card"], [0.3, "breath", 0.9, 0.45], [0.56, "pluck", 5, 1, 0.35], [0.84, "pluck", 2, 0.85, -0.5], [1.02, "pluck", 4, 0.8, 0.5], [1.13, "pluck", 1, 0.75, -0.5], [1.2, "strings", 1.34], [2.74, "thread", 0.86], [3.62, "pluck", 10, 0.9],
  // It falls without a sound.
  [4, "hush"], [4.45, "dawn", 3.3], [5.44, "quills"], [5.8, "drum", 0.5, 1.12], [5.84, "ring", 0.45, 0.595], [6, "studs", 0.95], [7, "bird"],
];
const day = { room: [1, 1, 1], key: [0, 0, 0] }, times = (c, k) => c.map((v) => v * k), mixed = (a, b, v) => a.map((x, i) => lerp(x, b[i], v));

// ---------- Where you are, in and behind the stars ----------
/** How far away: 1 is where the picture was meant to be seen from. Close to the pen at first, then back, and back. */
const NEAR = 0.215, back = (t) => { const p = part(t, T.go, T.stand - 0.06); return NEAR ** (1 - (ease.both(p) + ease.soft(p)) / 2) * (1 + 0.03 * ease.soft(part(t, 0.3, T.go + 0.3)) * (1 - p)); };
const eyeAt = (t) => { const e = back(t); return [0, 60 - 60 * e, e]; };
/** And from which side: first across, and at the end straight from the front. Only then it's a picture. */
const turnAt = (t) => { const p = part(t, T.go, T.stand), q = p < 0.55 ? 0.34 * (p / 0.55) ** 1.7 : 1 - 0.66 * (1 - (p - 0.55) / 0.45) ** 2.6; return [1.22 * (1 - q), 0.4 * (1 - q)]; };
/** The first few come up where they're seen, and move to their places while everything else begins to move. */
const loose = (t) => 1 - ease.both(part(t, T.go + 0.54, T.find + 0.34));
const comes = (i, n) => { const first = [T.first, 0.84, 1.02, 1.13, 1.2]; return i < 5 ? first[i] : lerp(1.14, 1.96, ((i - 4) / Math.max(1, n - 5)) ** 0.55); };
function seen({ F, deep, O }, [x, y, e], [a, b], far) {
  const X = F[0] * deep, Y = (F[1] + 30) * deep, Z = (deep - 1) * 170, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), x1 = X * ca + Z * sa, z1 = Z * ca - X * sa, y2 = Y * cb - z1 * sb, z2 = z1 * cb + Y * sb, w = Math.max(0.001, e + z2 / 170);
  const at = [(x1 - x) / w, (y2 - y) / w - 30]; return O ? at.map((v, i) => lerp(v, O[i], far)) : at;
}
/** Every finished quest, the first one first. Up to 150 of them lie on the line. Of the others some are close to it, and the rest are the sky around it. */
function strew(quests, line) {
  const n = quests.length, r = rng(12), data = new Float32Array(n * 12), on = Math.ceil(n / 150), list = [], small = n > 1500 ? 0.8 : 1, faint = clamp(300 / n, 0.2, 0.62);
  quests.forEach((q, i) => {
    const p = n > 1 ? i / (n - 1) : 1, [x, y] = line[Math.round(p * (line.length - 1))], key = i % on === 0 || i === n - 1, born = comes(i, n), a = r() * TAU, off = key ? 0 : 1 + 6 * r() ** 2, hard = clamp(q.difficulty ?? 1, 1, 3), sky = !key && r() < 0.62, seed = r();
    let F = [x + Math.cos(a) * off, y + Math.sin(a) * off]; if (sky) do F = [(r() * 2 - 1) * 176, (r() * 2 - 1) * 100]; while (Math.hypot(F[0] / 46, (F[1] + 32) / 62) < 1);
    const deep = i < 5 ? 1.5 : 0.55 + 1.35 * r() ** 1.25, O = [[42, -30], [-52, -58], [58, 34], [-60, 22], [34, -70]][i];
    data.set([...F, deep, born, ...times([[1.2, 0.56, 0.25], [0.86, 0.96, 1.16], [1.6, 1.06, 0.4]][hard - 1], key ? 1 : sky ? faint * 0.8 : faint), [3.1, 3.7, 4.9][hard - 1] * (key ? 1 : 0.6) * small, p, seed, ...(O ?? [0, 0])], i * 12); list.push({ F, deep, born, O, p, q, hard, key });
  });
  return { data, list };
}
/** Whose names are shown: the first, two of the hard ones on either side, and the newest. */
function choose(list) {
  const last = list.length - 1, near = (X, Y, no) => { let best = null, far = 1e9; list.forEach((s, i) => { if (!s.key || i < 5 || i === last || s === no) return; const d = Math.hypot(s.F[0] - X, s.F[1] - Y) + (3 - s.hard) * 34; if (d < far && s.F[0] * X > 0) { far = d; best = s; } }); return best; };
  const left = near(-36, -6), right = near(28, -12, left); return [{ s: list[0], side: 1, from: T.first + 0.1, to: 1.8 }, left && { s: left, side: -1, from: T.stand - 0.26, to: T.line + 0.5 }, right && { s: right, side: 1, from: T.stand - 0.14, to: T.line + 0.62 }, last > 4 && { s: list[last], side: 1, from: T.drawn - 0.12, to: T.land - 0.1, low: true }].filter(Boolean);
}
function nameTag(name, px) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), k = 2.5, font = `600 ${px}px Brygada`; g.font = font; let text = name.trim(); const limit = 250; if (g.measureText(text).width > limit) { while (text.length > 3 && g.measureText(`${text}…`).width > limit) text = text.slice(0, -1).trimEnd(); text += "…"; }
  const w = Math.ceil(g.measureText(text).width) + 8, h = Math.ceil(px * 1.7); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); g.scale(k, k); g.font = font; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(text, 4, h / 2); return { c, w, h };
}

export function* make(film, { u, k, board }) {
  const a = {}, near = clamp(k * 1.1, 4.5, 7), two = (name, [ink, plate], more) => { a[name] = film.picture(ink, more); a[`${name}Plate`] = film.picture(plate, more); };
  a.line = trace(); film.spin?.(a.line); yield; two("nib", drawNib(30)); yield; a.shape = film.picture(sheet(150, 130, clamp(k * 1.5, 7, 12), drawShape)); yield;
  const land = drawLand(near); let step; while (!(step = land.next()).done) yield; two("land", step.value); yield;
  a.feathers = [[1, 1], [7, 1]].map(([seed]) => film.picture(sheet(20, 90, 7, (g) => drawFeather(g, seed)))); a.halo = film.picture(sheet(20, 90, 3, drawHalo)); yield;
  const time = (q) => `${q.finished_on} ${q.finished_at ?? ""}`; let quests = [...(board?.done ?? [])].sort((p, q) => time(p).localeCompare(time(q))); if (quests.length > 5000) quests = quests.slice(-5000); if (!quests.length) quests = Array.from({ length: 60 }, (_, i) => ({ name: "", difficulty: 1 + (i % 3) }));
  const all = strew(quests, a.line); film.strew?.(all.data); a.list = all.list; a.names = choose(all.list).filter((n) => n.s.q.name).map((n) => { const tag = nameTag(n.s.q.name, 16); return { ...n, w: tag.w, h: tag.h, tag: film.picture(tag.c) }; }); yield;
  a.edge = film.picture(sheet(100, 168, k, edge, "#000")); a.data = new Float32Array(19 * COUNT); warmUp(film, a.shape, a.nibPlate); yield;
  const o = at(0, 0), sun = [0, 0, 9, 1]; film.begin(); film.frame(o, [-9, -9, 9, 9], 1); film.dawn(o, [-9, -9, 18, 18], { sun, sky: [0, 1, 9, 1], front: [9, 1, 1, 1], disc: [1, 1, 1] }); film.stars([0, 0, 1], [0, 0, 1], [3, 1, 1, 1]); film.thread([0, 0, 1], [1, 1, 0, 60], { tint: [1, 1, 1] }); film.drop(o, [0, 0, 2, -4]); wings(a.data, { open: () => 1 }); film.leaves(o, FEATHER, a.data, 2, { plate: a.feathers[0], halo: a.halo }); film.end(); yield; return a;
}

// ---------- One picture ----------
export function frame(film, t, s) {
  const a = s.art, u = s.u, shut = t - T.shut, still = s.alone || s.rest; if (still) return quiet(film, s, a);
  const v = ease.both(part(t, 0.1, 0.84)) - ease.both(part(t, T.lie, T.lie + 0.56)); film.cam = s.camera(v, { y: -(ring(t - T.land - 0.03, 8, 9) * 1.6 + ring(t - T.open - 0.16, 7, 8) * 3) });
  const z = film.cam[2], view = [(-s.W / 2 / z + film.cam[0] - s.card.x) / u, (-s.H / 2 / z + film.cam[1] - s.card.y) / u, (s.W / 2 / z + film.cam[0] - s.card.x) / u, (s.H / 2 / z + film.cam[1] - s.card.y) / u], cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z, big = z * u, end = ease.soft(part(t, T.open, T.lie + 0.3));
  const turn = new (at(0, 0).constructor)(s.place(0, 0, 7 * Math.sin(part(t, 0, 0.9) * Math.PI)).ry(s.spin).m), base = at(s.card.x, s.card.y).size(u, u, u);
  film.light = { lamp: [s.card.x - 20 * u, s.card.y - 50 * u, 80 * u], key: [1, 1, 1], room: [0.6, 0.6, 0.6], reach: 110 * u }; film.glow = 1;
  if (s.turning) film.frame(s.place().ry((s.turn ** 2 * Math.PI) / 2), [-50, -84, 50, 84], 3.4);
  const wide = ease.both(part(t, T.spill, T.spill + 0.46)) - ease.both(part(t, T.open + 0.02, T.open + 0.36));
  if (wide < 0.999) { const q = part(t, T.open + 0.12, T.open + 1.1); film.cloth(a.cloth, { cover: s.cover, room: t < 2 ? lerp(1, 0.16, ease.soft(part(t, 0, 0.6))) : lerp(0.5, 1, end), rings: [q > 0 && q < 1 ? [cx, cy, 30 * big + Math.hypot(s.W, s.H) * 0.62 * (1 - (1 - q) ** 1.7), 0.5 * (1 - q) ** 0.8] : [0, 0, 0, 0]], glint: [0.22, 0.15, 0.06], shadow: [cx, cy + 3 * big, 50 * big, 84 * big], shade: [13 * big, 0.7], hole: s.turning ? 1 : 0, slide: s.slide, spill: t < 2 ? [0, 0, 0] : mixed([0.62, 0.36, 0.1], [0.095, 0.063, 0.016], ease.soft(part(t, T.shut, T.end - 0.5))), spillAt: [cx, cy, Math.max(120 * big, s.W * 0.42), 150 * big], light: { key: [0, 0, 0] } }); }
  if (s.turning) return;
  const over = (q, i) => lerp([-50, -84, 50, 84][i], view[i] + (i < 2 ? -3 : 3), q), box = [0, 1, 2, 3].map((i) => over(wide, i)), plane = wide > 0 ? base : turn; film.frame(plane, box, 3.4 * (1 - wide));
  if (shut < 0.8) t < T.land ? night(film, t, s, a, { u, plane, box, cx, cy, big, view }) : morning(film, t, s, a, { u, base, plane, box, cx, cy, big, view });
  const gone = ease.soft(part(wide, 0.15, 0)); if (gone > 0 && shut < 0.8) film.print(plane, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, alpha: gone, light: { room: times([0.9, 0.9, 0.9], t < 2 ? part(t, T.turn, 0.5) : 1) } });
  if (t > T.open) open(film, t, s, a, { u, base, turn, shut, cx, cy, big, view });
}

/** The pen, the stars, the line and the drop. */
function night(film, t, s, a, { u, plane, box, cx, cy, big, view }) {
  const dim = ease.soft(part(t, T.turn, 0.6)), eye = eyeAt(t), e = eye[2], fall = part(t, T.let, T.land), cam = fallView(t);
  film.dawn(plane, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { sun: [0, 500, 0, 0], sky: [140, 0, 100, dim], front: [0, 0, 0, 0], disc: [0, 0, 0] });
  const place = [cx, cy - cam.y * cam.zoom * big, big * cam.zoom], calm = 1 - ease.soft(part(t, T.drawn - 0.3, T.drawn)), line = lineAt(t), far = loose(t), turn = turnAt(t);
  film.stars(place, eye, [t, line > 0 ? line : -1, calm, 1 + 0.9 * (1 - ease.soft(part(t, T.find, T.stand))) - 0.4 * ease.soft(part(t, T.line, T.drawn)) + 0.55 * ease.out(part(t, T.stand - 0.12, T.stand)) * (1 - ease.soft(part(t, T.stand, T.stand + 0.5)))], { loose: [far, far], turn });
  film.thread(place, [line, 1, 2.4, 60], { tint: [0.95, 0.8, 0.5], tint2: [1.15, 0.36, 0.24], wide: 0.62, least: 1.3 / (big * cam.zoom) });
  // The real pen. What the stars have lit already shows on it.
  const near = 1 / e, world = plane.size(cam.zoom).move(0, -cam.y), pen = world.move(0, 30).size(near * 0.75), lit = lerp(0.62, 1, part(t, T.first, 2)) * dim, lamp = pen.point(-22 + 20 * part(t, 0.3, 2.6), -30 + 10 * part(t, 0.3, 2.6), 0);
  film.print(pen, [-13, -45, 26, 46], { ink: a.nib, plate: a.nibPlate, kind: 3, detail: 1.5, grain: 14, clip: false, light: { lamp: [lamp[0], lamp[1], 20 * u * near], key: times([1.9, 1.6, 1.15], lit), room: times([0.74, 0.68, 0.6], lit), reach: 26 * u * near } });
  const gold = ease.soft(part(line, 0.985, 1)), r0 = 1.95, wob = ring(t - 0.3, 3, 2.4) * 0.05 + ring(t - T.first, 4, 5) * 0.05, heavy = ease.soft(part(t, T.drawn - 0.05, T.let)), R = r0 * (1 + 0.09 * heavy), hang = 30.1 + R * (1.3 + 0.2 * heavy + wob), gone = t > T.let, y = gone ? dropAt(t, hang) : hang;
  const P = world.move(0, 30).size(near).move(0, -30), stretch = gone ? 1 - 0.13 * part(fall, 0.15, 0.8) + ring(t - T.let, 7, 9) * 0.1 : 1 - wob;
  if (gold > 0) { const g = P.point(0, y); film.dot(g[0], g[1], 1, 9 * u, times([0.5, 0.3, 0.1], gold * (0.7 + 0.5 * fall))); film.flush(); }
  film.drop(P, [0, y, R, gone ? y - R * lerp(1.9, 1.35, part(t, T.let, T.let + 0.16)) : 29.3], { neck: gone ? 0.03 : lerp(0.42, 0.2, heavy), flat: stretch, alpha: dim, inside: times([2.4, 1.5, 0.5], gold), shine: times([1, 0.95, 0.86], lerp(0.55, 1, part(t, 0.35, 0.9))) });
  names(film, t, s, a, eye, { cam, far, turn });
}
const lineAt = (t) => { const p = part(t, T.line, T.drawn); return p <= 0 ? 0 : p >= 1 ? 1 : ease.soft(p) * 0.55 + p * 0.45; };
/** Falling: slow, then not any more. */
const DEEP = 80, dropAt = (t, from) => lerp(from, DEEP, part(t, T.let, T.land) ** 2);
/** The camera goes down with it, a little late. */
function fallView(t) { const q = part(t, T.let + 0.05, T.land + 0.03); return { y: 58 * ease.in2(q), zoom: 1 + 1.1 * ease.soft(q) }; }
/** Where a name stands, seen from its star. Beside it, or under it and as far out as it goes if the window ends there. It stays like that while the star moves. */
function beside(n, s) {
  const t = n.side > 0 && !n.low ? n.from + 0.2 : T.stand, x = (n.low ? 2.4 : seen(n.s, eyeAt(t), turnAt(t), loose(t))[0]) * s.near * s.u + s.W / 2, left = n.side > 0 ? 17 : -15 - n.w, room = (v) => x + v >= 12 && x + v + n.w <= s.W - 12;
  return room(left) ? [left, -n.h / 2] : [n.side > 0 ? s.W - 12 - n.w - x : 12 - x, 11];
}
function names(film, t, s, a, eye, { cam, far, turn }) {
  for (const n of a.names) {
    const on = ease.soft(part(t, n.from, n.from + 0.22)) * (1 - ease.soft(part(t, n.to, n.to + 0.25))); if (on <= 0) continue; const [x, y] = n.low ? [2.4, 32.4] : seen(n.s, eye, turn, far), k = film.cam[2], px = (v, o) => (v - o) * cam.zoom * s.u;
    const X = s.card.x + px(x, 0), Y = s.card.y + px(y, cam.y), [left, top] = beside(n, s), place = at(X, Y).size(1 / k); film.print(place, [left, top, n.w, n.h], { ink: n.tag, clip: false, alpha: on, tint: n.s.hard === 3 ? [1, 0.84, 0.5] : n.s.hard === 2 ? [0.84, 0.9, 1] : [1, 0.74, 0.54], light: day });
  }
}

/** Where everything is once the day begins: how the camera comes up again, how the sun climbs, and how the one made of stars comes down to the land. All in the card's own units. */
const LAND = 62, SUN = [0, -15.5, 38.5];
function rise(t) {
  const p = ease.both(part(t, T.land + 0.06, T.up)), c = fallView(Math.min(t, T.land + 0.03)), zoom = lerp(c.zoom, 1, p), low = lerp((DEEP - c.y) * c.zoom, LAND, p), q = ease.both(part(t, T.land + 0.02, T.up - 0.02)), big = ease.soft(part(t, T.land, T.up));
  return { zoom, low, sun: [0, lerp(low + 13, SUN[1], q), lerp(9, SUN[2], big)], figure: { size: lerp(c.zoom, 0.85, ease.both(part(t, T.land, T.up - 0.04))), tip: lerp((30 - c.y) * c.zoom, LAND - 0.5, ease.both(part(t, T.land, T.up - 0.04))) } };
}
function morning(film, t, s, a, { u, base, plane, box, cx, cy, big, view }) {
  const R = rise(t), since = t - T.land, far = Math.hypot(Math.max(-view[0], view[2]), view[3] - view[1]) * 1.15, gold = part(t, T.day, T.up - 0.06) ** 1.6 * far, glow = ease.soft(part(since, 0, 0.26)), push = ease.in2(part(t, T.open + 0.04, T.shut - 0.1)), sunAt = plane.point(R.sun[0], R.sun[1], 0);
  const light = { lamp: [sunAt[0], sunAt[1] - 10 * u, 90 * u], key: [1.75, 1.45, 1.02], room: [0.84, 0.79, 0.7], reach: 165 * u };
  film.dawn(plane, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { sun: [...R.sun, ease.soft(part(since, 0.04, 0.16))], sky: [R.low, glow * 1.25, lerp(40, 130, ease.out(part(since, 0, 0.5))), 1], front: [gold, 1 - part(t, T.up - 0.1, T.up + 0.1), 0.5, 1], disc: mixed([2.6, 2.1, 1.3], [2.0, 1.6, 0.98], part(t, T.day, T.up)), disc2: [1.9, 1.15, 0.4], calm: 1 - 0.5 * part(t, T.up, T.shut), grain: u, light });
  // The land. The light runs over it from the place where the drop came down.
  const land = plane.move(0, R.low).size(lerp(1.25, 1, ease.soft(part(since, 0, T.up - T.land)))), run = ease.out(part(since, 0.05, 0.72)) * 230; film.print(land, [-180, -46, 360, 100], { ink: a.land, plate: a.landPlate, kind: 3, detail: 1.2, grain: u, wave: [0, 0, run, 16], after: [0.02, 1], heat: times([1.5, 0.8, 0.25], 1 - part(since, 0.4, 0.8)), light: { lamp: [sunAt[0], sunAt[1], 70 * u], key: [2.2, 1.75, 1.15], room: times([0.72, 0.66, 0.56], ease.soft(part(since, 0.05, 0.5))), reach: 140 * u } });
  // The line where the drop came down.
  const q = ease.out5(part(since, 0, 0.3)), on = (1 - ease.soft(part(since, 0.16, 0.56))) * part(since, 0, 0.03), line = plane.point(0, R.low + 0.4, 1); film.dot(line[0], line[1], 1, lerp(1.5, 0.8, q) * u, times([2.6, 1.9, 0.9], on), { long: 4 + (q * far * 0.75) / lerp(1.5, 0.8, q) }); film.dot(line[0], line[1], 1, 11 * u, times([1.5, 0.9, 0.34], on * (1 - part(since, 0.05, 0.4)))); film.flush();
  if (t > T.open) spread(film, t, s, a, { u, base });
  // The one made of stars comes down to the land, and is a dark shape in front of the sun.
  const f = R.figure, size = f.size * lerp(1, 2.55, push), head = -64, hy = lerp(f.tip + (head - 30) * f.size, 8, push), oy = hy - head * size, sun = [0, (R.sun[1] - oy) / size, gold / size, 26 / size], place = [cx, cy + oy * big, big * size], dark = part(t, T.land + 0.18, T.day + 0.2);
  if (dark > 0 && t < T.shut - 0.02) film.print(plane.move(0, oy).size(size), [-76, -92, 150, 130], { ink: a.shape, flat: [0.013, 0.011, 0.011], alpha: dark, clip: push > 0, rim: { x: 0, y: -0.008, color: times([2.2, 1.3, 0.45], part(t, T.day, T.up) * 0.7) } });
  if (push <= 0) { const nib = plane.move(0, oy).size(size).move(0, 30).size(0.75); film.print(nib, [-13, -45, 26, 46], { ink: a.nib, plate: a.nibPlate, kind: 3, detail: 1.5, grain: 14, clip: false, light: { ...light, key: [1, 0.8, 0.5], room: [0.35, 0.3, 0.25] } }); }
  film.stars(place, [0, 0, 1], [t, -1, 0, 0.6], { sun }); film.thread(place, [1, 1, 0, 60], { tint: [0.95, 0.8, 0.5], tint2: [1.15, 0.36, 0.24], wide: 0.62, least: 1.3 / (big * size), sun });
}

/** The wings. They open behind the dark shape, and stay behind the card. */
function spread(film, t, s, a, { u, base }) {
  const q = t - T.open, rest = ease.both(part(t, T.lie, T.lie + 0.62)), calm = s.W / s.H > 1.5 ? 0.8 : 1, n = wings(a.data, { open: (w) => ease.over(part(q, w * 0.1, 0.4 + w * 0.12), 1.5), rest: rest * calm, size: lerp(0.4, 1.22, ease.out(part(q, 0, 0.3))) * lerp(1, 0.8, rest), time: t, heat: (1 - part(q, 0.1, 0.6)) * 0.9, tone: lerp(1.5, 1, part(q, 0.1, 0.8)) });
  film.leaves(base.move(0, -6), FEATHER, a.data, n, { plate: a.feathers[0], halo: a.halo, heat: [2.4, 1.5, 0.5], detail: 1.5, grain: 5, light: { lamp: [s.card.x - 30 * u, s.card.y - 70 * u, 90 * u], key: [1.1, 1.04, 0.9], room: times([0.84, 0.82, 0.78], lerp(1, 1.22, rest)), reach: lerp(130, 190, rest) * u } });
}

/** Everything at once. */
function open(film, t, s, a, { u, base, turn, shut, cx, cy, big, view }) {
  const q = t - T.open; if (shut >= 0.8) spread(film, t, s, a, { u, base });
  const fly = ease.out(part(q, 0.04, 1.5)), fade = 1 - ease.soft(part(q, 0.5, 2.2)); film.stars([cx, cy, big * (1 + 0.5 * fly)], [0, 0, 1], [t, -1, 1, 1.3 * fade * part(q, 0.02, 0.1)], { turn: [-1.1 * fly, -0.3 * fly] });
  film.rays.on = 0.55 * ease.out(part(q, 0, 0.2)) * (1 - ease.soft(part(t, T.shut + 0.1, T.lie + 0.5))); film.rays.x = cx; film.rays.y = cy - 15 * big; film.rays.long = 0.62;
  if (shut > -0.16) finish(film, shut, s, turn, { come: part(shut, -0.16, 0.02), gap: 1, far: 30, light: [2.2, 1.5, 0.6], hot: [2.8, 1.9, 0.7] });
  // All hundred studs of the frame light up, once around like a clock.
  const run = part(t, T.shut + 0.2, T.shut + 1.15); if (run > 0 && run < 1) { a.studs ??= studs(100, 168); const head = ease.soft(run) * 118; a.studs.forEach(([x, y], i) => { const d = head - i, on = d < 0 ? 0 : Math.exp(-d / 7); if (on < 0.02) return; const p = turn.point(x - 50, y - 84, 1); film.dot(p[0], p[1], 1, 2.1 * u * (0.7 + on), times([2.4, 1.9, 1], on)); film.dot(p[0], p[1], 1, 0.9 * u, times([2, 1.8, 1.3], on)); }); film.flush(); }
}

/** The still version: the one made of stars above, the sun on the edge of the land below. It stands where the card was. */
function quiet(film, s, a) {
  const u = s.u, base = at(s.card.x, s.card.y).size(u, u, u); film.cam = s.camera(0); const z = film.cam[2], view = [(-s.W / 2 / z + film.cam[0] - s.card.x) / u, (-s.H / 2 / z + film.cam[1] - s.card.y) / u, (s.W / 2 / z + film.cam[0] - s.card.x) / u, (s.H / 2 / z + film.cam[1] - s.card.y) / u], box = s.alone ? [-50, -84, 50, 84] : view.map((v, i) => v + (i < 2 ? -3 : 3)), foot = !s.alone && s.W / 2 - s.card.x - s.card.w / 2 < 290, low = s.alone ? 57 : foot ? view[3] - 150 / (u * z) : Math.max(57, view[3] - 50), cx = (s.card.x - film.cam[0]) * z, cy = (s.card.y - film.cam[1]) * z, big = z * u;
  film.glow = 1; film.light = { lamp: [s.card.x, s.card.y + 50 * u, 60 * u], key: [1.5, 1.2, 0.8], room: [0.5, 0.46, 0.4], reach: 100 * u }; film.frame(base, box, s.alone ? 3.4 : 0);
  film.dawn(base, [box[0], box[1], box[2] - box[0], box[3] - box[1]], { sun: [0, low, 15, 1], sky: [low, 1.15, 90, 1], front: [0, 0, 0, 0], disc: [2, 1.6, 0.98], disc2: [1.9, 1.15, 0.4] });
  // In a wide window the land and the sky go on to the side. The land is turned around there, so that its edges meet.
  const size = Math.min(0.84, (low - 20 - box[1] - 7) / 124), oy = Math.min(-4, low - 20 - 30 * size), tall = Math.max(1, (box[3] - low) / 53), line = { tint: [0.95, 0.8, 0.5], tint2: [1.15, 0.36, 0.24], wide: 0.62, least: 1.3 / (big * size) };
  for (const i of [-1, 0, 1]) {
    if (i && (i < 0 ? view[0] > -140 : view[2] < 140)) continue; film.stars([cx + i * 236 * big, cy + oy * big, big * size], [0, 0, 1], [60, -1, 0, 0.9], i ? { sun: [0, -32, 74, 4] } : {});
    film.print(base.move(i * 360, low).size(i ? -1 : 1, tall), [-180, -46, 360, 100], { ink: a.land, plate: a.landPlate, kind: 3, detail: 1.2, grain: u });
  }
  film.thread([cx, cy + oy * big, big * size], [1, 1, 0, 60], line); film.print(base.move(0, oy).size(size).move(0, 30).size(0.75), [-13, -45, 26, 46], { ink: a.nib, plate: a.nibPlate, kind: 3, detail: 1.5, grain: 14, light: { lamp: [s.card.x - 20 * u, s.card.y - 10 * u, 30 * u], key: [1.2, 1, 0.7], room: [0.6, 0.55, 0.48] } });
  if (s.alone) film.print(base, [-50, -84, 100, 168], { plate: a.edge, kind: 3, detail: 1.6, grain: u, clip: false, light: { room: [0.9, 0.9, 0.9] } });
}
