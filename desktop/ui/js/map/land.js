// Where everything is on the map. Nothing here draws, and nothing is saved:
// a finished place only depends on the quests finished before it, so it never moves.
// The next step of every road is pencilled in exactly where it will stand when it's finished.
import * as Q from "../../shared/quests.js";
import { hash, rng, noise2, curve, clamp, lerp } from "./ink.js";
import { kindOf } from "./drawings.js";

const HOME = { x: 0, y: 0 }, START = 205, SET = 22;
// From the north coast to the south coast. "?" is room for groups we don't know yet.
const LANES = ["ai", "leetcode", "read-code", "?", "build", "job", "?", "chinese"];
const AREA = [15500, 23500, 36000]; // land that an easy, a medium and a hard quest open up
const HALF = [46, 64, 92], TALL = [44, 64, 92]; // room a drawing takes
const FAR = 5; // so many steps ahead get a drawing, the rest are dots

/** How wide the country is, north to south, at a given x. It starts as a point and opens up. */
const height = (x) => 430 + 400 * (1 - Math.exp(-Math.max(0, x) / 520)) + 0.13 * Math.max(0, x - 900);
const laneY = (lane, x) => ((lane - 3.5) / 8) * height(x);

/** Finished quests in the order they happened. Older ones only have a date, and keep the board's order. */
const inOrder = (board) => [...board.done].reverse().map((q, i) => [q, i]).sort(([a, i], [b, j]) => a.finished_on.localeCompare(b.finished_on) || (a.finished_at ?? "").localeCompare(b.finished_at ?? "") || i - j).map(([q]) => q);

/** A group gets its band of the country the first time something in it is finished, and keeps it. */
function lanesFor(done, open) {
  const lanes = new Map(), free = new Set(LANES.keys());
  for (const g of new Set([...done, ...[...open].sort((a, b) => a.created_at.localeCompare(b.created_at))].map(Q.group))) {
    const own = LANES.indexOf(g), i = free.has(own) ? own : [...free].find((k) => LANES[k] === "?") ?? [...free][0] ?? hash(g) % LANES.length;
    lanes.set(g, i);
    free.delete(i);
  }
  return lanes;
}

const overlap = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x - a.w, b.x - b.w), h = Math.min(a.y + 14, b.y + 14) - Math.max(a.y - a.h, b.y - b.h);
  return w > 0 && h > 0 ? (w * h) / Math.min(a.w * a.h, b.w * b.h) : 0;
};

/** The best free spot near a target: always the same one for the same quest and the same neighbours. */
function settle(q, tx, ty, others, half, { spread = 1, stay = 0.8 } = {}) {
  const size = q.difficulty - 1, r = rng(hash(q.id)), turn = r() * 6.283, close = others.filter((o) => Math.abs(o.x - tx) < 340);
  let best = null;
  for (let k = 0; k < 46; k++) {
    const d = 15 * Math.sqrt(k), a = turn + k * 2.39996, p = { x: Math.max(tx + Math.cos(a) * d * spread, 120), y: ty + Math.sin(a) * d * 1.5, w: HALF[size], h: TALL[size] };
    let cost = d * stay + Math.max(0, Math.abs(p.y) - half) * 4 + Math.max(0, Math.abs(p.y - ty) - half * 0.13) * 2.2;
    for (const o of close) if (Math.abs(o.x - p.x) < 220) cost += 420 * overlap(p, o);
    if (!best || cost < best.cost) best = { ...p, cost };
  }
  return best;
}

/**
 * `wide` is how wide the paper is for its height: with few quests, the steps ahead use the room there is.
 * `tall` spreads the country north and south for a tall window. Both only depend on the window, never on time.
 */
export function layout(board, wide = 1.7, tall = 1) {
  const done = inOrder(board), open = Q.sortBy(Q.openQuests(board), "day"), lanes = lanesFor(done, open), places = new Map(), finished = [];
  const add = (q, { x, y }, extra) => {
    const group = Q.group(q), size = q.difficulty, p = { id: q.id, quest: q, group, kind: kindOf(group), size, seed: hash(q.id), x, y, w: HALF[size - 1], h: TALL[size - 1], ...extra };
    places.set(q.id, p);
    return p;
  };
  // The country moves east with every quest. A road that's walked more often reaches a little further.
  let front = START;
  const reached = new Map(), spot = (q) => {
    const g = Q.group(q), tx = Math.max(front, Math.min((reached.get(g) ?? 0) + 88, front + 300));
    return settle(q, tx, laneY(lanes.get(g), tx), finished, height(tx) / 2);
  };
  for (const q of done) {
    const at = spot(q);
    reached.set(Q.group(q), at.x);
    finished.push(add(q, at, { done: true }));
    front += AREA[q.difficulty - 1] / height(front);
  }

  const roads = Q.roadmaps(board).map((r) => {
    const mine = finished.filter((p) => p.group === r.key).map((p) => p.quest), steps = [...mine, ...r.open];
    return { key: r.key, lane: lanes.get(r.key), done: mine.length, next: r.open[0] ?? null, steps: steps.slice(0, (Math.floor(Math.min(mine.length, steps.length - 1) / SET) + 1) * SET) };
  }).sort((a, b) => a.lane - b.lane);

  // Steps ahead. Only the first of each road is a promise, so the others may spread out.
  const ahead = [];
  for (const r of roads) if (r.next) ahead.push(add(r.next, spot(r.next), { next: true }));
  const last = Math.max(START, ...[...places.values()].map((p) => p.x)), most = Math.max(1, ...roads.map((r) => Math.min(FAR, r.steps.length - r.done - 1)));
  const ys = [...places.values()].map((p) => p.y), span = Math.max(430, Math.max(0, ...ys) - Math.min(0, ...ys) + 190), near = clamp((span * wide * 0.86 - last) / most, 104, 215);
  for (const r of roads) {
    // A short road takes longer steps, so that the country ahead isn't empty on one side.
    const from = r.next && places.get(r.next.id), gap = clamp((near * most) / Math.max(1, Math.min(FAR, r.steps.length - r.done - 1)), near, near * 1.5);
    r.steps.slice(r.done + 1).forEach((q, i) => {
      if (i < FAR) { const x = from.x + (i + 1) * gap; ahead.push(add(q, settle(q, x, laneY(r.lane, x) * 0.96, [...finished, ...ahead], 1e4, { spread: 0.5, stay: 0.7 }))); }
      else { const x = from.x + FAR * gap + (i - FAR + 1) * 30; add(q, { x, y: laneY(r.lane, x) * 0.96 + Math.sin(i * 0.8 + r.lane) * 16 }, { dot: true, w: 12, h: 16 }); }
    });
  }
  for (const p of places.values()) p.y *= 1 + (tall - 1) * (1 - Math.exp(-p.x / 420));
  for (const r of roads) trace(r, places);

  const all = [...places.values()], xs = all.map((p) => p.x), half = height(front) / 2;
  const north = Math.min(-120, ...all.map((p) => p.y - p.h * (p.kind === "lighthouse" ? 1.62 : 1))) - 22, south = Math.max(90, ...all.map((p) => p.y)) + 34;
  return { places, all, finished, roads, front, half, home: HOME, country: [-66, north, Math.max(START + 150, ...xs) + 40, south] };
}

/** The line of a road: exact near its end, and one calm line past the old places, as a surveyor would draw it. */
function trace(road, places) {
  const steps = road.steps.map((q) => places.get(q.id)), last = road.done - 1, r = rng(hash(road.key)), points = [], stopAt = [];
  const stops = [HOME, ...steps.map((p, i) => {
    const k = Math.min(4, i, Math.max(0, last - i));
    if (!k) return p;
    const near = steps.slice(i - k, i + k + 1);
    return { x: near.reduce((n, o) => n + o.x, 0) / near.length, y: near.reduce((n, o) => n + o.y, 0) / near.length };
  })];
  for (let i = 0; i < stops.length; i++) {
    const a = stops[i], b = stops[i + 1];
    stopAt.push(points.length);
    points.push([a.x, a.y + 7]);
    if (!b) break;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, bend = Math.min(60, len * 0.13);
    if (len > 70) for (const t of len > 260 ? [0.25, 0.5, 0.75] : [0.5]) { const k = r.in(-1, 1) * bend; points.push([lerp(a.x, b.x, t) + nx * k, lerp(a.y, b.y, t) + 7 + ny * k]); }
  }
  const path = [], at = [], along = [0];
  for (let i = 0; i < points.length; i++) {
    if (stopAt.includes(i)) at.push(path.length);
    if (i < points.length - 1) path.push(...curve([points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]], 9, 1));
    else path.push(points[i]);
  }
  for (let i = 1; i < path.length; i++) along.push(along[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  Object.assign(road, { path, along, stops: at.map((i) => along[i]), walked: along[at[road.done]] });
}

/** Every finished quest in the order it happened: the way that was walked. */
export function walkedWay(land) {
  const stops = [land.home, ...land.finished], bends = [];
  stops.forEach((s, i) => { const b = stops[i + 1], k = i % 2 ? 0.13 : -0.13; bends.push([s.x, s.y]); if (b) bends.push([(s.x + b.x) / 2 + (b.y - s.y) * k, (s.y + b.y) / 2 + (s.x - b.x) * k]); });
  return curve(bends, 12);
}

// ---------- The coast ----------

const CELL = 6;
const softMax = (a, b, k) => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return lerp(b, a, h) + k * h * (1 - h); };

/** Distance to the coast for every spot: above 0 on land, below 0 at sea. With `old`, only the part around `near` is done again. */
export function coast(land, old, near) { const work = coastInSteps(land, old, near); let r; do r = work.next(); while (!r.done); return r.value; }

/** The same in steps, for quiet moments. */
export function* coastInSteps(land, old = null, near = []) {
  const shapes = [{ a: [HOME.x + 6, HOME.y - 8], b: [HOME.x + 6, HOME.y - 8], r: 62 }];
  for (const p of land.finished) {
    const r = [56, 76, 102][p.size - 1], sea = p.kind === "harbour" ? -r * 0.72 - (p.size === 1 ? 26 : 0) : p.kind === "lighthouse" ? r * 0.35 : -r * 0.2, j = rng(p.seed + 5);
    const c = [p.x + j.in(-10, 10), p.y + sea];
    shapes.push({ a: [c[0] - r * 0.35, c[1] + j.in(-9, 9)], b: [c[0] + r * 0.35, c[1] + j.in(-9, 9)], r });
    // Every finished quest also pushes the shore a little further east, so each one wins some land.
    shapes.push({ a: [c[0] + r * 0.6, c[1]], b: [c[0] + r * 0.95, c[1] + j.in(-0.35, 0.35) * r], r: r * 0.58 });
  }
  for (const road of land.roads) for (let i = 0; i < road.done; i++) {
    if (road.stops[i + 1] - road.stops[i] > 420) continue;
    const pts = road.path.filter((_, k) => road.along[k] >= road.stops[i] && road.along[k] <= road.stops[i + 1]);
    for (let k = 0; k < pts.length - 1; k += 5) shapes.push({ a: pts[k], b: pts[Math.min(pts.length - 1, k + 5)], r: 30 });
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of shapes) { x0 = Math.min(x0, s.a[0] - s.r, s.b[0] - s.r); y0 = Math.min(y0, s.a[1] - s.r, s.b[1] - s.r); x1 = Math.max(x1, s.b[0] + s.r, s.a[0] + s.r); y1 = Math.max(y1, s.b[1] + s.r, s.a[1] + s.r); }
  const pad = 190;
  x0 = Math.floor((x0 - pad) / 60) * 60; y0 = Math.floor((y0 - pad) / 60) * 60;
  let w = Math.ceil((x1 + pad - x0) / CELL), h = Math.ceil((y1 + pad - y0) / CELL);
  const whole = { rect: [x0, y0, w * CELL, h * CELL], w, h }, part = old && near.length && w * h > 40000;
  if (part) { // a window around what's new, with room for its effect on the shore
    const snap = (v, o) => o + Math.round((v - o) / CELL) * CELL, a = Math.max(x0, snap(Math.min(...near.map((p) => p.x)) - 560, x0)), b = Math.max(y0, snap(Math.min(...near.map((p) => p.y)) - 560, y0));
    w = Math.min(w - Math.round((a - x0) / CELL), Math.ceil((Math.max(...near.map((p) => p.x)) + 560 - a) / CELL)); h = Math.min(h - Math.round((b - y0) / CELL), Math.ceil((Math.max(...near.map((p) => p.y)) + 560 - b) / CELL));
    x0 = a; y0 = b;
  }
  const f = new Float32Array(w * h).fill(-170);
  let n = 0;
  for (const { a, b, r } of shapes) {
    if (!(++n % 20)) yield;
    const m = r + 130, dx = b[0] - a[0], dy = b[1] - a[1], ll = dx * dx + dy * dy || 1;
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m - x0) / CELL)), i1 = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0]) + m - x0) / CELL));
    const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m - y0) / CELL)), j1 = Math.min(h - 1, Math.ceil((Math.max(a[1], b[1]) + m - y0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + i * CELL - a[0], py = y0 + j * CELL - a[1], t = clamp((px * dx + py * dy) / ll), d = r - Math.hypot(px - dx * t, (py - dy * t) * 1.06), k = j * w + i;
      f[k] = softMax(f[k], d, 34);
    }
  }
  yield;
  // Harbours open to the south and lighthouses stand on the north shore, so the sea comes up to them.
  for (const p of land.finished) {
    if (p.kind !== "harbour" && p.kind !== "lighthouse") continue;
    const south = p.kind === "harbour", r = south ? [36, 44, 62][p.size - 1] : [20, 26, 34][p.size - 1], from = south ? p.y + [-4, 58, 78][p.size - 1] : p.y - [42, 54, 70][p.size - 1], way = south ? 1 : -1;
    const near = land.finished.filter((o) => o !== p && Math.abs(o.x - p.x) < 260 && (o.y - p.y) * way > -30);
    for (let j = 0; j < h; j++) {
      const y = y0 + j * CELL, past = (y - from) * way;
      if (past < -r - 40 || past > 330) continue;
      for (let i = Math.max(0, Math.floor((p.x - r * 3 - 60 - x0) / CELL)); i < Math.min(w, (p.x + r * 3 + 60 - x0) / CELL); i++) {
        const x = x0 + i * CELL, wide = r + Math.max(0, past) * 0.45, cut = Math.hypot(past < 0 ? past : 0, x - p.x) - wide;
        const keep = near.reduce((m, o) => Math.max(m, 58 - Math.hypot((x - o.x) / 1.2, y - o.y + 10)), -999);
        f[j * w + i] = Math.max(-softMax(-f[j * w + i], -cut, 14), keep);
      }
    }
  }
  yield;
  // Bays, capes and small nicks. The land never gives way under a place.
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!i && j % 30 === 29) yield;
    const x = x0 + i * CELL, y = y0 + j * CELL, k = j * w + i;
    if (f[k] > 75 || f[k] < -90) continue;
    f[k] += noise2(x / 118, y / 118, 1) * 25 + noise2(x / 46, y / 46, 2) * 12 + noise2(x / 19, y / 19, 3) * 5.5;
  }
  yield;
  tidy(f, w, h);
  yield;
  const d = yield* distance(f, w, h);
  if (!part) return { ...whole, data: d };
  // Put the window into what was already known. Its outer edge can't be trusted, except at the edge of the map.
  const data = new Float32Array(whole.w * whole.h).fill(-400), W = whole.w, dx = Math.round((old.rect[0] - whole.rect[0]) / CELL), dy = Math.round((old.rect[1] - whole.rect[1]) / CELL), ox = Math.round((x0 - whole.rect[0]) / CELL), oy = Math.round((y0 - whole.rect[1]) / CELL);
  for (let j = 0; j < old.h; j++) { const to = j + dy; if (to >= 0 && to < whole.h) { const a = Math.max(0, -dx), b = Math.min(old.w, W - dx); if (b > a) data.set(old.data.subarray(j * old.w + a, j * old.w + b), to * W + a + dx); } }
  const safe = 42, i0 = ox ? safe : 0, i1 = ox + w < W ? w - safe : w, j0 = oy ? safe : 0, j1 = oy + h < whole.h ? h - safe : h;
  for (let j = j0; j < j1; j++) data.set(d.subarray(j * w + i0, j * w + i1), (j + oy) * W + ox + i0);
  return { ...whole, data };
}

/** No ponds and no rocks that are too small to look meant. */
function tidy(f, w, h) {
  const seen = new Uint8Array(w * h), stack = [], part = [];
  for (let s = 0; s < f.length; s++) {
    if (seen[s]) continue;
    const wet = f[s] <= 0;
    stack.push(s); seen[s] = 1; part.length = 0;
    while (stack.length) {
      const k = stack.pop(), i = k % w;
      part.push(k);
      for (const n of [i ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w]) if (n >= 0 && n < f.length && !seen[n] && f[n] <= 0 === wet) { seen[n] = 1; stack.push(n); }
    }
    if (part.length < 130) for (const k of part) f[k] = wet ? 9 : -9;
  }
}

/** Turns the field into true distances, so that lines along the coast keep their gaps. */
function* distance(f, w, h) {
  const d = new Float32Array(w * h).fill(1e4), fixed = new Uint8Array(w * h);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const k = j * w + i, v = f[k], a = f[k - 1], b = f[k + 1], c = f[k - w], e = f[k + w], s = v > 0;
    if (a > 0 !== s || b > 0 !== s || c > 0 !== s || e > 0 !== s) { d[k] = Math.min(CELL * 1.2, Math.abs(v) / (Math.hypot(b - a, e - c) / (2 * CELL) || 1)); fixed[k] = 1; }
  }
  const visit = (i, j) => {
    const k = j * w + i;
    if (fixed[k]) return;
    const a = Math.min(i ? d[k - 1] : 1e4, i < w - 1 ? d[k + 1] : 1e4), b = Math.min(j ? d[k - w] : 1e4, j < h - 1 ? d[k + w] : 1e4);
    const v = Math.abs(a - b) >= CELL ? Math.min(a, b) + CELL : (a + b + Math.sqrt(2 * CELL * CELL - (a - b) ** 2)) / 2;
    if (v < d[k]) d[k] = v;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) visit(i, j);
  yield;
  for (let j = 0; j < h; j++) for (let i = w - 1; i >= 0; i--) visit(i, j);
  yield;
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) visit(i, j);
  yield;
  for (let j = h - 1; j >= 0; j--) for (let i = 0; i < w; i++) visit(i, j);
  for (let k = 0; k < d.length; k++) d[k] = Math.min(400, d[k]) * (f[k] > 0 ? 1 : -1);
  return d;
}

export function heightAt(field, x, y) {
  const i = clamp((x - field.rect[0]) / CELL, 0, field.w - 1.01), j = clamp((y - field.rect[1]) / CELL, 0, field.h - 1.01), a = Math.floor(i), b = Math.floor(j), k = b * field.w + a, d = field.data;
  return lerp(lerp(d[k], d[k + 1], i - a), lerp(d[k + field.w], d[k + field.w + 1], i - a), j - b);
}

/** Grass and stones in the open parts of the country, away from every place and road. */
export function tufts(land, field) {
  const out = [], [x0, y0, w, h] = field.rect;
  for (let j = Math.floor(y0 / 74); j < (y0 + h) / 74; j++) for (let i = Math.floor(x0 / 92); i < (x0 + w) / 92; i++) {
    const seed = hash(`${i}:${j}`), r = rng(seed), x = (i + r()) * 92, y = (j + r()) * 74;
    if (r() > 0.75 || heightAt(field, x, y) < 24) continue;
    if (land.finished.some((p) => Math.abs(p.x - x) < p.w + 8 && y - p.y < 22 && p.y - y < p.h + 4) || Math.hypot(x, y) < 60) continue;
    out.push({ id: `tuft${i}:${j}`, x, y, seed });
  }
  return out;
}
