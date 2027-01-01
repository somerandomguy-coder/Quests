// Keeps the sheet in step with the quests: moves the camera, plays the moment a finished quest becomes land,
// and asks for a frame only when something has changed.
import { Stage } from "./stage.js";
import { layout, coast, coastInSteps, tufts, walkedWay } from "./land.js";
import { matrix, project, unproject, blend } from "./camera.js";
import { clamp, lerp } from "./ink.js";
import { lamp } from "../foil.js";
import { motion } from "../../shared/motion.js";

const ease = (t) => 1 - (1 - t) ** 3.2, glide = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class Table {
  constructor(canvas) {
    this.stage = new Stage(canvas);
    this.tweens = [];
    this.asked = 0;
    this.awake = false;
    this.stale = true;
    this.lit = [0, 0, 0];
    this.corner = [0, 0]; // where the sheet's corner is in the window, because the lamp is measured in the window
    this.coastKey = null;
  }

  // ---------- Time ----------

  /** Ask for one frame. `full` is for anything on the paper, and without it only the light is done again. */
  redraw(full = true) {
    if (full) this.stale = true;
    if (!this.asked && this.awake && this.camera && !document.hidden) this.asked = requestAnimationFrame(() => this.frame());
  }

  frame() {
    const now = performance.now(), S = this.stage;
    this.asked = 0;
    for (const t of [...this.tweens]) {
      const p = clamp((now - t.start) / t.ms);
      if (now >= t.start) { t.step(t.ease(p), p); this.stale = true; }
      if (p >= 1) { this.tweens = this.tweens.filter((o) => o !== t); t.done?.(); }
    }
    if (this.work && !this.shore(4)) this.stale = true;
    const painted = S.paintSome(this.tweens.length ? 5 : 9);
    if (this.stale) this.m = S.drawPlain(this.camera);
    S.drawLight(this.camera, this.m, { x: lamp.x - this.corner[0], y: lamp.y - this.corner[1], z: lamp.z, power: lamp.power }, [innerWidth / 2 - this.corner[0], innerHeight / 2 + 60 - this.corner[1], 1000]);
    this.stale = !painted;
    this.lit = [lamp.x, lamp.y, lamp.power];
    if (this.tweens.length || !painted) this.redraw(!painted);
    else if (Math.hypot(lamp.tx - lamp.x, lamp.ty - lamp.y) > 0.4) this.redraw(false);
  }

  /** The lamp has moved: new light on the same picture. */
  light() { this.redraw(false); }

  wake() { this.awake = true; this.redraw(); }
  sleep() {
    this.awake = false;
    cancelAnimationFrame(this.asked); this.asked = 0;
    for (const t of this.tweens.splice(0)) { t.step(1, 1); t.done?.(); }
  }

  /** Runs `step(0..1)` over time, or jumps to the end when movement is off. A name replaces the last one with that name. */
  play(ms, step, { delay = 0, ease: e = ease, done, name } = {}) {
    if (name) this.tweens = this.tweens.filter((t) => t.name !== name);
    if (!motion.on || !this.awake || document.hidden) { step(1, 1); done?.(); this.redraw(); return; }
    this.tweens.push({ start: performance.now() + delay, ms, step, ease: e, done, name });
    this.redraw();
  }

  // ---------- Camera ----------

  resize(w, h, corner) { this.size = [w, h]; this.corner = corner; this.stage.resize(w, h); this.redraw(); }

  fly(pose, { ms = 620, now = false, delay = 0 } = {}) {
    this.goal = pose;
    if (!this.camera || now) { this.tweens = this.tweens.filter((t) => t.name !== "fly"); this.camera = { ...pose }; this.redraw(); return; }
    let from = null;
    this.play(ms, (t) => { from ??= { ...this.camera }; this.camera = blend(from, pose, t); }, { name: "fly", ease: glide, delay });
  }

  /** Where a spot on the map will be on the sheet, for a camera that may still be on its way. */
  at(x, y, pose = this.goal) { return project(matrix(pose, ...this.size), x, y); }
  /** How much of the coast and the roads will run through a box on the sheet, in square pixels. */
  strong([x0, y0, x1, y1]) {
    const m = matrix(this.goal, ...this.size), { rect, w, h, data } = this.field, cell = rect[2] / w, near = 5 / this.goal.zoom, step = 8;
    let n = 0;
    for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) { const [a, b] = unproject(m, x, y), i = Math.round((a - rect[0]) / cell), j = Math.round((b - rect[1]) / cell); if (i >= 0 && j >= 0 && i < w && j < h && Math.abs(data[j * w + i]) < near) n++; }
    for (const r of this.land.roads) r.path.forEach(([a, b], i) => { const [x, y] = project(m, a, b); if (x > x0 && x < x1 && y > y0 && y < y1) n += r.along[i] <= r.walked ? 0.8 : 0.3; });
    return n * step * step;
  }
  under(x, y) { return unproject(matrix(this.camera, ...this.size), x, y); }

  // ---------- Quests to land ----------

  /** Puts this board on the map. Quests finished since last time are returned, and wait to be drawn. */
  sync(board, wide, tall, field) {
    this.shore();
    const S = this.stage, land = (this.land = layout(board, wide, tall)), fresh = [], from = [];
    for (const d of S.places.values()) d.live = false;
    for (const p of land.all) {
      if (p.dot) continue;
      const old = S.places.get(p.id), was = old && { x: old.x, y: old.y }, isNew = p.done && this.started && !old?.done;
      const d = S.place(p.id, p.kind, p.size, p.seed, { x: p.x, y: p.y, fade: old?.fade ?? 0, done: Boolean(p.done) });
      if (isNew) { fresh.push(p); d.shown = 0; d.pencil = 0.5; } else { d.shown = p.done ? 2 : 0; d.pencil = p.done ? 0 : p.next ? 0.8 : 0.55; }
      if (was && !isNew && !p.done && Math.hypot(was.x - p.x, was.y - p.y) > 1) from.push([d, was, p]);
    }
    S.setRoads(land.roads);
    S.place("home", "landing", 1, 5, { x: 0, y: 0 });
    const key = `${tall}|${land.finished.map((p) => p.id).join()}`, same = this.tall === tall;
    if (key !== this.coastKey) {
      const next = same && fresh.length && fresh.length === land.finished.length - this.known;
      this.coastKey = key; this.tall = tall; this.known = land.finished.length;
      // After a finish the old shore stays until the new one is ready, a few milliseconds of work in each frame.
      if (next && motion.on && this.awake) this.work = coastInSteps(land, this.field, fresh);
      else this.setShore(field ?? coast(land, next ? this.field : null, fresh), fresh.length ? 0 : 1);
    }
    for (const t of this.tufts) S.place(t.id, "tuft", 1, t.seed, { x: t.x, y: t.y });
    // Steps ahead move on with the coast.
    if (from.length) this.play(520, (t) => { for (const [d, a, b] of from) { d.x = lerp(a.x, b.x, t); d.y = lerp(a.y, b.y, t); } }, { name: "ahead" });
    if (from.length && this.started) { S.ahead = 0; this.play(420, (t) => (S.ahead = t), { name: "dots", delay: 200 }); }
    S.pins = land.roads.filter((r) => r.next).map((r) => { const p = land.places.get(r.next.id); return { key: r.key, id: p.id, x: p.x, y: p.y + 7, r: 6.5, on: 1 }; });
    this.started = true;
    this.redraw();
    return fresh;
  }

  setShore(field, grow) {
    this.field = field; this.work = null;
    this.stage.setCoast(field); this.stage.grow = grow;
    this.tufts = tufts(this.land, field);
  }
  /** Goes on with the new shore for at most `ms`. Returns whether it's ready. */
  shore(ms = Infinity) {
    if (!this.work) return true;
    const end = performance.now() + ms;
    for (let r; performance.now() < end; ) if ((r = this.work.next()).done) {
      this.setShore(r.value, 0);
      for (const t of this.tufts) this.stage.place(t.id, "tuft", 1, t.seed, { x: t.x, y: t.y }).live = true;
      return true;
    }
    return false;
  }
  grow(t) { this.shore(); this.stage.grow = t; }

  /** The first picture costs the graphics card more than all later ones, so one is drawn before anybody looks. */
  rehearse(w, h) { const S = this.stage, c = { zoom: 0.6, x: 0, y: 0, pitch: 0, yaw: 0, ox: 0, oy: 0 }; if (this.awake || this.camera) return; this.size = [w, h]; S.resize(w, h); S.drawLight(c, S.drawPlain(c), { x: 0, y: 0, z: 300, power: 1 }, [w / 2, h / 2, 1000]); }
  /** The first time, in quiet moments: the coast takes a while when there's a lot of it. */
  async begin(board, wide, tall, rest) {
    const work = coastInSteps(layout(board, wide, tall));
    let r;
    while (!(r = work.next()).done) { await rest(); if (this.started) return; }
    if (!this.started) this.sync(board, wide, tall, r.value);
  }

  /** The finish: gold runs along the road, the shore draws back, and the place draws itself in gold that dries to ink. */
  ink(place, { delay = 0, size = place.size, done } = {}) {
    const S = this.stage, hold = [60, 130, 240][size - 1], ms = [380, 560, 860][size - 1], d = S.places.get(place.id), road = () => S.roads.find((r) => r.key === place.group), info = this.land.roads.find((r) => r.key === place.group);
    const step = info.steps.findIndex((q) => q.id === place.id), end = info.stops[step + 1] ?? info.walked, from = info.stops[Math.max(0, step)] ?? 0, gold = road()?.gold ?? 0;
    const tip = (s) => { let i = info.along.findIndex((v) => v >= s); if (i < 0) i = info.path.length - 1; return info.path[i]; };
    if (!this.work) S.grow = 0;
    d.shown = 0;
    if (road()) road().walked = from;
    this.play(ms * 0.6, (t) => { const r = road(), s = lerp(from, end, t); if (r) { r.walked = t >= 1 ? info.walked : s; r.gold = Math.max(gold, 1); } S.spark = [...tip(s), 80 + 40 * size, Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.04))]; }, { delay, ease: glide, name: `run${place.id}` });
    this.play(ms * 0.85, (t) => this.grow(t), { delay: delay + hold, name: "grow" });
    this.play(ms, (t) => { d.shown = t >= 1 ? 2 : t * 1.35; if (t >= 1) d.pencil = 0; }, { delay: delay + hold, ease: (t) => t ** 0.85, done: () => { S.spark[3] = 0; if (!gold) this.play(400, (t) => { const r = road(); if (r && this.followed !== r.key) r.gold = 1 - t; }, { name: `dry${place.id}` }); done?.(); } });
  }

  /** Several at once, when quests were finished on another page. */
  inkAll(list, delay = 260) {
    const S = this.stage, all = list.map((p) => S.places.get(p.id));
    if (!this.work) S.grow = 0;
    this.play(900, (t) => { this.grow(Math.min(1, t * 1.15)); for (const d of all) { d.shown = t >= 1 ? 2 : t * 1.35; if (t >= 1) d.pencil = 0; } }, { delay, ease: (t) => t, name: "grow" });
  }

  /** Gold on one road, and the rest of the country paler. null shows them all the same. */
  follow(key, now = false) {
    const S = this.stage, mine = new Set(this.land.all.filter((p) => p.group === key).map((p) => p.id));
    this.followed = key;
    const roads = S.roads.map((r) => [r, r.gold, r.fade]), places = [...S.places].map(([id, d]) => [d, d.fade, key && !mine.has(id) && id !== "home" ? 1 : 0]), pins = S.pins.map((p) => [p, p.on, key && p.key !== key ? 0 : 1]);
    this.play(now ? 1 : 320, (t) => {
      for (const [r, g, f] of roads) { r.gold = lerp(g, r.key === key ? 1 : 0, t); r.fade = lerp(f, key && r.key !== key ? 1 : 0, t); }
      for (const [d, f, to] of places) d.fade = lerp(f, to, t);
      for (const [p, o, to] of pins) p.on = lerp(o, to, t);
    }, { name: "follow" });
  }

  /** Gold on a road while it's pointed at. Nothing else changes. */
  glance(key) {
    const roads = this.stage.roads.map((r) => [r, r.gold]);
    this.play(160, (t) => { for (const [r, g] of roads) r.gold = lerp(g, r.key === key ? 1 : 0, t); }, { name: "follow" });
  }

  /** Points a place out, or none: a gold ring around a finished one, and a darker pencil and a bigger pin for one ahead. */
  pointAt(place) {
    const S = this.stage, ring = Boolean(place && (place.done || place.dot)), from = S.ring[3], pins = S.pins.map((p) => [p, p.r, p.id === place?.id ? 9.5 : 6.5]);
    const pencils = this.land.all.filter((p) => !p.done && !p.dot).map((p) => [S.places.get(p.id), p.id === place?.id ? 1 : p.next ? 0.8 : 0.55]).map(([d, to]) => [d, d.pencil, to]);
    if (ring) S.ring = [place.x, place.y - 3, place.dot ? 15 : place.w * 0.95 + 8, from];
    this.play(150, (t) => { S.ring[3] = lerp(from, ring ? 1 : 0, t); for (const [d, a, b] of pencils) d.pencil = lerp(a, b, t); for (const [p, a, b] of pins) p.r = lerp(a, b, t); }, { name: "point" });
  }

  /** Held up to the lamp, the walked way shows through the paper. */
  hold(on) {
    const S = this.stage, was = S.lift, route = on && walkedWay(this.land);
    if (on) { S.setRoute(route); S.reveal = 0; this.play(900, (t) => (S.reveal = t >= 1 ? 1e9 : t * route.length), { name: "walk", delay: 240, ease: glide }); }
    this.play(on ? 360 : 260, (t) => { S.lift = lerp(was, on ? 1 : 0, t); }, { name: "lift" });
  }
}
