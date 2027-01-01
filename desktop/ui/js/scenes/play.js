// The frame around every scene: the card turns, the page goes dark, the scene plays, and its words stay until somebody does something.
import { invoke } from "../../shared/backend.js";
import { role } from "../../shared/quests.js";
import { board } from "../app.js";
import { SCENES, wornAt } from "../legend/data.js";
import { lookAfter } from "../wardrobe/state.js";
import { sound } from "../sound.js";
import { moving as busy, quietly } from "../foil.js";
import { Film, Place, at, clamp, lerp, part, ease } from "./film.js";
import { pictures, portrait } from "./face.js";
import { cardAt } from "./index.js";

/** Only finished scenes. For all others the page turns the card plainly. */
export const MODULES = { drum: () => import("./s10.js"), knight: () => import("./s20.js"), hart: () => import("./s28.js"), almost: () => import("./s40.js"), gate: () => import("./s55.js"), sky: () => import("./s70.js"), stars: () => import("./s85.js"), morning: () => import("./s100.js") };
const style = () => { const href = new URL("../../css/scenes.css", import.meta.url).href; if ([...document.styleSheets].some((s) => s.href === href)) return null; return new Promise((ok, no) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; l.onload = ok; l.onerror = no; document.head.append(l); }); };
const next = () => new Promise((r) => setTimeout(r));

let set = null, playing = null; // what's prepared: one scene at a time. And the one that's playing

/** What the end picture shows: if this changes while a scene waits, it has to be made again. */
const keyOf = (id, c) => (c?.matches(".h-card") ? JSON.stringify([board.player.level, lookAfter(SCENES.find((s) => s.id === id), board), [...c.querySelectorAll(".front .h-numeral, .front .h-title")].map((e) => e.textContent)]) : "");
/** Everything a scene needs, made in small steps. `hurry` makes them follow each other at once. */
class Set_ {
  constructor(id, w, h, from, to) { Object.assign(this, { id, w, h, from, to, hurry: false, dead: false, key: keyOf(id, from) }); this.done = this.make().finally(() => { this.stepped?.(); this.stepped = null; }); this.done.catch(() => {}); }
  async make() {
    // In quiet moments the next step begins right after the one before, if there's still time: the page's queue waits until it's done. In a hurry the page gets its turn every 10 ms.
    let since = 0; const pause = () => { this.stepped?.(); this.stepped = null; if (this.hurry) return performance.now() - since < 10 ? null : next().then(() => { since = performance.now(); }); return new Promise((r) => { this.go = r; quietly(() => { if (this.hurry || this.dead) return; r(); return new Promise((done) => { this.stepped = done; }); }); }); }, [scene, art] = await Promise.all([MODULES[this.id](), pictures(), style()]); if (this.dead) throw 0;
    this.scene = scene; const film = (this.film = new Film(document.createElement("canvas"))); await film.ready(pause, scene.needs);
    const k = Math.min(2.2, Math.max(1.5, (devicePixelRatio || 1) * 1.35)), a = (this.art = { cloth: film.picture(art.cloth, { wrap: true }) }), run = async (steps) => { for (;;) { const s = steps.next(); if (s.done) return s.value; await pause(); if (this.dead) throw 0; } };
    a.face = await run(portrait(film, { ...this.hero(), from: this.from, to: scene.OFF ? null : this.to, w: this.w, h: this.h, k, stock: art.stock }));
    Object.assign(a, await run(scene.make(film, { u: this.w / 100, k: (this.w / 100) * k, board, look: this.hero().look, stock: art.stock, from: this.from })));
    this.ready = true; return this;
  }
  /** On the big card it's the hero of today. Seen again from the wardrobe, it's the hero of that level. */
  hero() { const own = this.from?.matches(".h-card"), scene = SCENES.find((s) => s.id === this.id), look = own ? lookAfter(scene, board) : wornAt(scene.level, {}); return { level: own ? board.player.level : scene.level, look: { ...look, ...this.scene.OFF }, title: `The ${role(board?.skills ?? []).name}` }; }
  /** Somebody is waiting now: no more pauses. */
  rush() { this.hurry = true; this.go?.(); return this.done; }
  free() { this.dead = true; this.go?.(); this.film?.free(); this.film = null; if (set === this) set = null; }
}
const fits = (s, id, c, w = c?.offsetWidth ?? 320) => s && !s.dead && s.id === id && Math.abs(s.w - w) < 2 && s.key === keyOf(id, c);
const cardOn = () => document.querySelector("main.hero .h-card");

export async function prepare(id) { const c = cardOn(); if (playing || !MODULES[id] || !c || fits(set, id, c)) return; set?.free(); set = new Set_(id, c.offsetWidth, c.offsetHeight, c); await set.done; }
/** For tests: at once. */
export async function prepareNow(id, c) { playing = "test"; set?.free(); set = new Set_(id, c.offsetWidth, c.offsetHeight, c); return set.rush(); }
export function forget() { if (!playing) set?.free(); }

const HOME = [0, 0, 1];
/** What a scene knows about the window and the card: all in window pixels around the window's middle. */
function stage(w, h, card) {
  const s = { W: w, H: h, card, u: card.w / 100 };
  // In the middle of the scene the card stands in the middle of the window, as large as fits.
  s.near = clamp(Math.min((h * 0.9) / card.h, (w * 0.86) / card.w), 0.6, 1.35);
  // At 0 it stands in `rest`: where the card lies on the page at the beginning, and at the end wherever there's room for the whole picture.
  s.camera = (v, { x = 0, y = 0, zoom = 1 } = {}, rest = HOME) => [lerp(rest[0], card.x, v) + x, lerp(rest[1], card.y, v) + y, lerp(rest[2], s.near, v) * zoom];
  s.place = (x = 0, y = 0, z = 0) => at(card.x + x, card.y + y, z).size(s.u);
  return s;
}

busy(() => playing !== null); // the page's own quiet work waits until the scene is over
/** How wide the longest word of a name is, in letters' heights. */
function longest(name) { const g = new OffscreenCanvas(8, 8).getContext("2d"); g.font = "700 100px Brygada"; return Math.max(...name.toUpperCase().split(" ").map((w) => g.measureText(w).width / 100 + w.length * 0.055)) + 0.1; }
/** One showing. `seek(t)` draws the picture at t seconds and nothing else, so tests can look at every moment. */
export class Show {
  constructor(id, { from, set, moving = true, covered }) { Object.assign(this, { id, from, set, moving, covered, pose: { size: 1, turn: 0.3 }, info: SCENES.find((s) => s.id === id), t: -1, look: [0, 0], back: 0 }); this.scene = set.scene; this.film = set.film; }
  open(hold = true) {
    const box = (this.box = document.createElement("div")), info = this.info; box.className = "scene"; box.tabIndex = -1; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", this.moving ? "A scene. Any key ends it." : "A scene");
    this.film.canvas.className = "scene-film"; this.film.canvas.setAttribute("aria-hidden", "true");
    const words = (this.words = document.createElement("div")); words.className = "scene-words"; words.hidden = true;
    const h = document.createElement("h2"), p = document.createElement("p"), b = (this.button = document.createElement("button")); h.textContent = info.name; p.textContent = info.line; b.type = "button"; b.textContent = "Continue"; words.append(h, p, b); this.parts = [h, p, b];
    if (!this.moving && this.scene.WIDE) words.dataset.still = ""; // its still picture lies behind the words too
    box.append(this.film.canvas, words); document.body.append(box);
    if (hold) this.hold();
    this.measure();
  }
  /** From now on the card turns with the scene. The turn starts where the card is now. If it was flat, a hair's breadth turned: so the browser gets ready for a turned card before it begins. */
  hold(pose = this.pose) { this.pose = pose; if (this.moving && this.from) { this.turn = this.from.animate([{ transform: cardAt(pose) }, { transform: cardAt({ size: 1, turn: 90 }) }], { duration: 1000, fill: "both" }); this.turn.pause(); } }
  measure() {
    const W = innerWidth, H = innerHeight, r = this.rect(), c = { x: r.x + r.w / 2 - W / 2, y: r.y + r.h / 2 - H / 2, w: r.w, h: r.h }; this.stage = stage(W, H, c); this.film.size(W, H);
    // The words go where there's room: beside the card, under it, or over the foot of the window. What reaches beyond the card, the hero and what a scene says with ROOM (or STILL, for its still picture), gets its place too: in hundredths of the card's width.
    const right = W - (r.x + r.w), under = H - (r.y + r.h), box = this.words, w = box.style, side = right >= 290, over = !side && under <= 150, u = r.w / 100, m = clamp(W * 0.02, 14, 38);
    const room = this.moving ? this.scene.ROOM : this.scene.STILL, own = (typeof room === "function" ? room(W, H) : room) ?? {}, [l, o, e, f] = this.moving ? this.set.art.face.reach : [0, 0, 0, 0], L = Math.max(own.left ?? 0, l), O = Math.max(own.top ?? 0, o), R = Math.max(own.right ?? 0, e), U = Math.max(own.bottom ?? 0, f), N = own.beside ?? R;
    let x = r.x + r.w / 2, y = r.y + r.h / 2, k = 1, gap = clamp(right * 0.09, 26, 90), wide = side ? Math.min(right - gap * 1.6, 720) : Math.min(W - 32, 560), left = r.x + r.w + gap;
    const tight = r.x - L * u < 10 || r.y - O * u < 10 || r.y + r.h + U * u > H - 10 || N * u > gap - 12;
    if (side && tight) {
      gap = clamp(W * 0.035, 26, 64); k = Math.min(1, (H - m * 2) / (r.h + (O + U) * u), (W * 0.6 - m - gap) / ((100 + L + N) * u));
      x = Math.max(x, m + (50 + L) * u * k); y = clamp(y, m + (r.h / 2 + O * u) * k, H - m - (r.h / 2 + U * u) * k); left = x + (50 + N) * u * k + gap; wide = Math.min(W - m - left, 720);
    }
    const size = over ? clamp(wide / 16, 24, 32) : clamp(Math.min(wide / Math.max(7.6, longest(this.info.name)), H / 9), 26, 78);
    box.dataset.at = side ? "side" : under > 150 ? "under" : "over"; w.width = `${wide}px`; w.fontSize = `${size}px`; w.left = `${side ? left : (W - wide) / 2}px`; w.top = side ? `${clamp(y - r.h * 0.06 * k, 90, H - 130)}px` : under > 150 ? `${r.y + r.h + under / 2}px` : ""; w.bottom = side || under > 150 ? "" : "0";
    // Under or over: the picture ends above the words.
    if (!side && !(box.dataset.still === "")) {
      const was = box.hidden; box.hidden = false; const end = box.getBoundingClientRect().top + (over ? 12 : -10); box.hidden = was;
      k = Math.min(1, (end - m) / (r.h + (O + U) * u), (W - m * 2) / ((100 + L + R) * u)); x = clamp(x, m + (50 + L) * u * k, W - m - (50 + R) * u * k); y = clamp(y, m + (r.h / 2 + O * u) * k, end - (r.h / 2 + U * u) * k);
    }
    this.final = [c.x - (x - W / 2) / k, c.y - (y - H / 2) / k, k]; this.away = this.moving && (Math.abs(k - 1) > 0.002 || Math.hypot(this.final[0], this.final[1]) > 0.5);
  }
  /** Where the card lies, without its turn. */
  rect() { const c = this.from, o = c?.offsetParent ?? null; if (!c?.isConnected) return { x: innerWidth / 2 - this.set.w / 2, y: innerHeight / 2 - this.set.h / 2, w: this.set.w, h: this.set.h }; let x = 0, y = 0; for (let e = c; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x: x - scrollX, y: y - scrollY, w: c.offsetWidth, h: c.offsetHeight }; }

  seek(t) {
    const { film, scene, stage: s } = this, T = scene.TIMES; this.t = t = clamp(t, 0, T.end);
    const q = part(t, 0, T.turn), cover = ease.soft(part(t, 0.02, T.turn * 1.5));
    if (this.turn) { this.turn.currentTime = Math.min(999, ease.in2(q) * 1000); if (q >= 1 && !this.hidden) { this.hidden = true; this.from.style.visibility = "hidden"; } else if (q < 1 && this.hidden) { this.hidden = false; this.from.style.visibility = ""; } }
    if ((T.gone ? t >= T.gone : cover >= 1) && !this.told) { this.told = true; this.covered?.(); }
    const rest = this.moving && t < T.end / 2 ? HOME : this.final.map((v, i) => lerp(v, HOME[i], this.back));
    // While the card turns, the hole in the dark lies exactly over it.
    const { size, turn: a } = this.pose, w0 = ease.in2(q), big = lerp(size, 1, w0), held = q < 1 ? { place: (x = 0, y = 0, z = 0) => at(s.card.x + x, s.card.y + y, z).size(s.u * big) } : {}, turned = q < 1 ? Math.sqrt(lerp(a, 90, w0) / 90) : 1;
    film.begin(); film.dots.length = 0; film.rays.on = 0; film.glow = 1;
    scene.frame(film, t, { ...s, ...held, camera: (v, more) => s.camera(v, more, rest), cover, look: this.look, slide: [scrollX, scrollY], turning: q < 1, rest: !this.moving, art: this.set.art, turn: turned, spin: this.moving ? (1 - ease.over(part(t, T.turn, T.turn * 2.6), 1.1)) * -Math.PI / 2 : 0 });
    film.end();
    const w = (i) => ease.out(part(t, T.words + i * 0.16, T.words + 0.5 + i * 0.16)); this.words.hidden = t < T.words; this.words.style.opacity = this.back ? (1 - this.back).toFixed(3) : "";
    this.parts.forEach((e, i) => { const v = this.moving ? w(i * (i === 2 ? 2 : 1)) : 1; e.style.opacity = v.toFixed(3); e.style.transform = v < 1 ? `translateY(${((1 - v) * 10).toFixed(2)}px)` : ""; });
    this.parts[0].style.letterSpacing = `${(0.05 + (1 - (this.moving ? w(0) : 1)) * 0.09).toFixed(4)}em`;
  }
  close() { this.scene.leave?.(); this.turn?.cancel(); if (this.from) this.from.style.visibility = ""; this.box.remove(); }
}

/** Right after the page starts there's other work going on. Waits for three smooth pictures in a row, but not long. */
async function calm() { const t0 = performance.now(); let last = 0; for (let good = 0; good < 3 && performance.now() - t0 < 450; ) { const now = await new Promise(requestAnimationFrame); good = last && now - last < 24 ? good + 1 : 0; last = now; } }

/** Makes sure everything is there, then plays. */
export async function play(id, { from = cardOn(), to, covered, moving = true, lifted = null } = {}) {
  if (playing) return; playing = id;
  const before = document.activeElement; let show = null, speaker = null;
  try {
    if (!MODULES[id]) throw new Error(`No scene "${id}"`);
    const w = from?.offsetWidth || 320, h = from?.offsetHeight || 538; if (!fits(set, id, from)) { set?.free(); set = new Set_(id, w, h, from, to); }
    const asked = performance.now(); if (lifted && !set.ready) { for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame); } /* the card's answer comes before all other work */ await set.rush(); const slow = performance.now() - asked > 300;
    show = new Show(id, { from, set, moving, covered }); show.open(!lifted?.pose); const T = show.scene.TIMES;
    if (sound.on && moving) speaker = new (await import("./tones.js")).Speaker();
    if (speaker) import("../music.js").then((m) => m.duck?.(T.end - 1)).catch(() => {});
    show.seek(moving ? 0 : T.still); show.box.focus({ preventScroll: true });
    if (moving) await Promise.all([calm(), lifted?.up?.()]);
    if (lifted?.pose) show.hold(lifted.pose()); lifted?.drop();
    await new Promise((done) => {
      const began = performance.now(); // who waited and clicked once more meant the card, not the scene
      let t = moving ? 0 : T.end, last = 0, going = true, leaving = 0, home = 0, aim = [0, 0];
      // Some scenes look at the pointer.
      const point = (e) => { aim = [clamp((e.clientX / innerWidth) * 2 - 1, -1, 1), clamp((e.clientY / innerHeight) * 2 - 1, -1, 1)]; };
      const end = () => { if (leaving) return; if (t < T.end) { t = T.end; speaker?.fade(); } else leaving = 0.0001; wake(); };
      const key = (e) => { if (["Control", "Shift", "Alt", "Meta", "AltGraph"].includes(e.key) || e.ctrlKey || e.altKey || e.metaKey) return; if (t >= T.end && e.key === "Tab") { e.preventDefault(); show.button.focus(); return; } e.preventDefault(); e.stopPropagation(); if (!e.repeat && e.timeStamp - began > (slow ? 700 : 250)) end(); };
      const click = (e) => { e.stopPropagation(); if (e.timeStamp - began > (slow ? 700 : 400) || t >= T.end) end(); }, resize = () => { show.measure(); show.seek(moving ? t : T.still); if (!moving) show.words.hidden = false; }, gone = () => { leaving = 1; t = T.end; frame(performance.now()); };
      const frame = (now) => {
        const step = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
        // First the card goes back to where it lies on the page, and then the page comes back.
        if (leaving && leaving < 1 && show.away && home < 1) { home = Math.min(1, home + step / 0.34); show.back = ease.both(home); show.seek(t); } else if (leaving) { leaving = Math.min(1, leaving + step / (moving ? 0.3 : 0.001)); show.box.style.opacity = (1 - ease.soft(leaving)).toFixed(3); if (leaving >= 1) { going = false; off(); return done(); } } else { t = Math.min(T.end, t + step); show.look = show.look.map((v, i) => v + (aim[i] - v) * (1 - Math.exp(-9 * step))); speaker?.follow(show.scene.sounds, t); show.seek(t); if (t >= T.end) { finish(); going = false; last = 0; return; } }
        requestAnimationFrame(frame);
      };
      const wake = () => { if (going) return; going = true; last = 0; requestAnimationFrame(frame); };
      const finish = () => { if (show.ended) return; show.ended = true; show.box.setAttribute("aria-label", show.info.name); show.button.focus({ preventScroll: true }); invoke("keep", { key: `scene.${id}`, value: "seen" }).catch(() => {}); };
      const off = () => { removeEventListener("keydown", key, true); removeEventListener("pointermove", point); show.box.removeEventListener("click", click); removeEventListener("resize", resize); removeEventListener("hashchange", gone); };
      addEventListener("keydown", key, true); addEventListener("pointermove", point, { passive: true }); show.box.addEventListener("click", click); addEventListener("resize", resize); addEventListener("hashchange", gone);
      if (moving) requestAnimationFrame(frame); else { going = false; show.words.hidden = false; finish(); }
    });
  } finally {
    speaker?.stop(); show?.close(); set?.free(); playing = null;
    if (show) (before?.isConnected && before !== document.body ? before : from)?.focus?.({ preventScroll: true });
  }
}

/** The still picture, for the wardrobe. */
export async function still(id, w, h) {
  const made = new Set_(id, w, h, null, null); 
  try {
    await made.rush(); const { film, scene, art } = made, k = scene.SHARP ?? 2; film.size(w, h); const s = stage(w, h, { x: 0, y: 0, w, h }); s.near = 1;
    film.begin(); scene.frame(film, scene.TIMES.still, { ...s, cover: 0, slide: [0, 0], art, turn: 1, spin: 0, alone: true }); film.end();
    const c = document.createElement("canvas"); c.width = film.canvas.width; c.height = film.canvas.height; c.getContext("2d").drawImage(film.canvas, 0, 0); return c;
  } finally { made.free(); }
}
