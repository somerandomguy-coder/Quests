// SPOILERS. Nam, please close this file: it dresses the hero in what waits for you on the hero page.
//
// For the other parts of the app. All of these give back a canvas of w by h CSS pixels, transparent around the drawing.
//   piece(id, w, h)                one piece of gear on its own
//   figure(look, w, h)             front and back beside each other, standing on the lower edge. { front: true } or { back: true }: only that one
//   portrait(look, w, h)           the whole front of the big card. { hero: true }: only the hero, in the same place, with nothing behind
//   DRAWN                          the ids that exist. wearable(look) changes the others to the newest one that does
// `look` is what wornAt() gives: { slot: piece or null }. Ink is there at once, metal as soon as the metal is ready (`.ready` is a promise).
// To add a piece: an entry with its id in one of the gear files, one function for each view (front, back, face) and layer (see `dress`
// for the order), and for a card picture an entry in sights.js. Then it's in DRAWN by itself. Look at it with SPOILERS-do-not-open/tools/try.mjs, and at the whole
// page with seen.mjs. tools/mix-hero/same.mjs says if level 1 is still the same. What has no entry yet isn't shown anywhere, and the hero keeps the piece before it.
// For metal that answers the lamp: canvas.parts = { ink, plate }, where plate is for foil(c, { plate, w, h, metal: 1, mixed: true }), and ink lies on top.
import { GEAR, SLOTS } from "../legend/data.js";
import { INK, CREAM, load, loaded, picture } from "./ink.js";
import { Desk, P, poly, wedge, join, through, share } from "./brush.js";
export { PACE } from "./brush.js";
import { press } from "../foil.js";
import { A, EYES } from "./gear-a.js";
import { B } from "./gear-b.js";
import { C } from "./gear-c.js";
import { D } from "./gear-d.js";
import { E } from "./gear-e.js";
import { F } from "./gear-f.js";
import { G } from "./gear-g.js";
import { H } from "./gear-h.js";
import { J, sky } from "./gear-j.js";
import { K } from "./gear-k.js";
import { L, DAY, isDay } from "./gear-l.js";
export { sky };
import { shape, CARDS } from "./portrait.js";
import { SIGHTS } from "./sights.js";

Object.assign(CARDS, SIGHTS);
const DRAW = { ...A, ...B, ...C, ...D, ...E, ...F, ...G, ...H, ...J, ...K, ...L }, FIRST = Object.fromEntries(GEAR.filter((g) => g.level === 1).map((g) => [g.slot, g.id]));
export const DRAWN = new Set([...Object.values(FIRST), ...Object.keys(DRAW), ...Object.keys(CARDS)]);
export const ready = load;
const levelOf = new Map(GEAR.map((g) => [g.id, g.level]));
/** The same look with only things that can be seen: what isn't drawn yet becomes the newest earlier piece of that slot that is. */
export function wearable(look) {
  const out = {};
  for (const s of SLOTS) {
    const g = look[s]; if (!g || DRAWN.has(g.id)) { out[s] = g ?? null; continue; }
    const at = levelOf.get(g.id), last = GEAR.filter((x) => x.slot === s && x.level <= at && DRAWN.has(x.id)).at(-1) ?? null; out[s] = last?.later && at >= last.later.from ? { ...last, ...last.later } : last;
  }
  return out;
}

const SEEN = { card: ["head", "scarf", "cloak", "body", "back", "companion", "light"], sheet: SLOTS.filter((s) => s !== "card") };
/** Is the hero still as in the old drawings, on the card or on the sheet? */
export const plain = (look, where) => SEEN[where].every((s) => (look[s]?.id ?? undefined) === FIRST[s]);
/** How much higher than the head something reaches, in units of the drawing. */
export const tallest = (look) => Math.max(0, DRAW[look.head?.id]?.above ?? 12, DRAW[look.pen?.id]?.above ?? 0, DRAW[look.light?.id]?.above ?? 0) + lift(look);
/** How far above the ground the hero is. */
const lift = (look) => DRAW[look.limbs?.id]?.lift ?? 0;

/** How far the companion stands out on the left, in the same units. */
export const reach = (look) => Math.max((DRAW[look.companion?.id]?.reach ?? 0) + (look.companion ? aside(look) : 0), DRAW[look.cloak?.id]?.reach ?? 0);
/** How far something stands out on the right of the back figure. */
export const beyond = (look) => Math.max(0, ...Object.values(look).map((g) => DRAW[g?.id]?.beyond ?? 0));
/** A wide cloak needs the companion's place, so it stands this much further to the left on the sheet. */
const aside = (look) => (DRAW[look.companion?.id]?.wraps ? 0 : DRAW[look.cloak?.id]?.aside ?? 0);

// ---------- The old drawings, in parts ----------
const SCARF = {
  front: "M138 241 C160 254 200 264 240 263 C275 262 303 251 323 237 L352 262 L349 300 C320 332 270 339 232 339 C180 339 125 328 112 296 L112 266Z",
  back: "M88 222 L362 222 L364 262 C350 276 320 285 300 289 C270 294 240 297 220 297 C190 296 165 291 148 286 L134 293 L118 310 L116 322 L123 342 L129 364 L128 392 L114 427 L101 446 L94 442 L92 421 L70 427 L68 420 L98 388 L104 368 L96 345 L88 318 L94 298 L110 276 L96 270 L86 255Z",
  face: "M283 543 C400 578 560 590 640 573 C700 557 745 535 786 510 L790 506 L812 530 L833 560 L845 590 L847 620 L845 660 L835 690 C760 792 560 802 460 794 C330 782 262 740 250 728 L262 742 L262 768 L224 814 L176 842 L106 842 L96 752 L190 756 L238 706 L222 640 C190 700 140 704 90 692 L-4 646 L-4 620 L40 610 L50 534 L156 604 C180 560 200 536 236 534 L246 560 L262 560Z",
};
const TOP = { // head and scarf: they lie over shoulders and straps
  front: "M90 100 L90 185 L117 200 L118 262 L112 285 L122 310 L145 327 L185 335 L235 338 L290 335 L325 320 L344 299 L351 275 L347 240 L350 190 L376 172 L376 90 L300 30 L160 30Z",
  face: "M150 230 L150 372 L212 366 L226 520 L236 534 C200 536 180 560 156 604 L50 534 L40 610 L-4 620 L-4 646 L90 692 C140 704 190 700 222 660 L240 712 L190 758 L96 752 L106 842 L176 842 L224 814 L264 765 C330 790 400 800 530 795 C640 792 740 780 800 745 C822 730 836 712 844 690 L852 660 L854 620 L850 590 L841 566 L830 548 L832 522 L841 507 L846 400 L846 320 L935 312 L935 190 L820 190 C780 60 640 0 500 0 C340 0 250 90 226 230Z",
};
const VISOR = { front: "M90 180 L104 124 L356 118 L374 170Z", back: "M78 78 L112 74 L112 130 L76 130Z M338 74 L372 78 L374 130 L338 130Z", face: "M158 364 L192 236 L868 190 L936 312Z" };
const HOOD = { front: "M116 190 C116 150 122 128 134 104 L332 104 C342 128 348 150 347 190 L330 176 L300 172 L160 172 L134 178Z", face: "M212 372 C212 300 222 240 250 190 L812 190 C838 240 846 290 847 330 L742 334 L330 356Z" };
const PEN = poly(398, -5, 470, -5, 470, 130, 455, 190, 446, 380, 440, 900, 415, 900, 412, 380, 412, 190, 400, 130), HAND = "M399 378 L470 372 L474 440 L430 446 L402 440 L396 410Z";

/** The face without the board behind the right shoulder. */
const NO_BOARD = "M-20 -20 L1000 -20 L1000 320 L846 316 L846 400 L841 507 L832 522 L830 548 L841 566 L850 590 L854 620 L852 660 L844 690 L880 728 L921 780 L944 830 L960 864 L1000 984 L-20 984Z";

/** The same without the two ends of the scarf on the left. */
const LEFT_EDGE = "L-20 984 L-20 900 L230 900 L262 765 L252 728 L236 640 L244 566 L236 520 L-20 520Z", NO_ENDS = `M-20 -20 L1040 -20 L1040 984 ${LEFT_EDGE}`, NEITHER = NO_BOARD.replace(/L-20 984Z$/, LEFT_EDGE), STUMP = "M262 740 L320 900 L96 900 C130 850 190 800 262 740Z";
const NECKLACE = "M283 543 C400 578 560 590 640 573 C700 557 745 535 786 510 L790 506 L812 530 L833 560 L845 590 L847 620 L845 660 L835 690 C760 792 560 802 460 794 C330 782 262 740 250 728 L236 640 L246 560 L262 560Z", TOP_BARE = "M150 230 L150 372 L212 366 L226 520 L246 540 L236 640 L252 728 L264 765 C330 790 400 800 530 795 C640 792 740 780 800 745 C822 730 836 712 844 690 L852 660 L854 620 L850 590 L841 566 L830 548 L832 522 L841 507 L846 400 L846 320 L935 312 L935 190 L820 190 C780 60 640 0 500 0 C340 0 250 90 226 230Z";

const cache = new Map();
/** Is there something behind the hero that opens? */
export const opens = (look, view = "face") => !!DRAW[look.back?.id]?.[view]?.beside;
/** One view of the hero on a desk, layer by layer. `front`: another desk for what comes after things that open behind the hero (layer `beside`). */
function* dress(d, view, look, live = false, front = d) {
  const id = (s) => look[s]?.id, worn = SLOTS.map((s) => look[s]).filter(Boolean), old = picture(`${view}-cut`), tint = DRAW[id("scarf")]?.tint;
  const day = isDay(look), on = function* (layer, which = null) { for (const g of worn) { if (which && !which(g)) continue; const draw = DRAW[g.id]?.[view]?.[layer]; if (!draw) continue; if (day && g.slot !== "companion") d.tint = DAY; d.push(view === "front" && g.slot === "companion" ? -aside(look) : 0, 0, 0, 1); const more = draw(d, look, live); if (more?.next) yield* more; d.pop(); d.tint = null; yield; } };
  const top = () => { const bare = view === "face" && DRAW[id("scarf")]?.bare; d.old(old, bare ? TOP_BARE : TOP[view]); if (tint) d.old(tinted(view, tint), bare ? NECKLACE : SCARF[view]); if (id("head") !== FIRST.head && VISOR[view]) { if (view === "back") d.erase(VISOR.back); else d.erase(VISOR[view]).ink(HOOD[view]); } };
  yield* on("light0"); yield* on("light"); const open = opens(look, view), late = (g) => open && (g.slot === "pen" || g.slot === "companion") && !DRAW[g.id]?.[view]?.by; yield* on("behind", (g) => !late(g)); yield* on("beside"); d = front; yield* on("behind", late); yield* on("by");
  const board = id("back") === FIRST.back, bare = DRAW[id("scarf")]?.bare; if (bare && view === "face") d.ink(STUMP); // a scarf whose ends are somewhere else
  d.old(old, view !== "face" ? null : bare ? (board ? NO_ENDS : NEITHER) : board ? null : NO_BOARD); if (tint && view === "face") d.old(tinted(view, tint), bare ? NECKLACE : SCARF.face);
  if (view === "back" && !board) d.ink("M122 284 L312 284 L312 528 L122 528Z").ink(join(wedge(176, 330, 160, 420, 166, 520, 6), wedge(262, 320, 274, 420, 262, 516, 6)), CREAM);
  yield* on("legs"); yield* on("body"); yield* on("cloak"); yield* on("shoulders"); yield* on("strap"); if (view === "back" && board && id("cloak") !== FIRST.cloak) d.old(old, "M134 292 L302 286 L302 524 L134 524Z"); yield* on("back");
  if (view !== "back") top(); else { const over = DRAW[id("back")]?.overHead && id("head") !== FIRST.head; if (over) d.clip(AROUND_VISOR, () => d.old(old, BACKTOP), "evenodd"); else d.old(old, BACKTOP); if (tint) d.old(tinted(view, tint), SCARF.back); if (id("head") !== FIRST.head && !over) d.erase(VISOR.back); }
  yield* on("scarf"); yield* on("head");
  if (view === "front") { d.old(old, PEN); yield* on("pen"); d.old(old, HAND); }
  yield* on("hand"); yield* on("near"); yield* on("rim");
}
/** Everything but the old visor from behind, for when something large on the back shows beside it. */
const AROUND_VISOR = `M-400 -400 L900 -400 L900 1200 L-400 1200Z ${VISOR.back}`;
const BACKTOP = "M78 0 L372 0 L374 130 L345 180 L364 222 L364 262 C350 276 320 285 300 289 C270 294 240 297 220 297 C190 296 165 291 148 286 L134 293 L118 310 L116 322 L123 342 L129 364 L128 392 L114 427 L101 446 L94 442 L92 421 L70 427 L68 420 L98 388 L104 368 L96 345 L88 318 L94 298 L110 276 L96 270 L86 255 L86 222 L104 180 L76 130Z";
/** The old drawing in another colour: black stays black. `stripes` are lines that keep the colour of the paper. */
function tinted(view, { color, stripes = {} }) {
  const key = view + color; if (cache.has(key)) return cache.get(key);
  const p = picture(`${view}-cut`), fresh = () => { const c = document.createElement("canvas"); c.width = p.width; c.height = p.height; return c.getContext("2d", { willReadFrequently: true }); }, g = fresh(), dye = fresh();
  dye.fillStyle = color; dye.fillRect(0, 0, p.width, p.height); dye.globalCompositeOperation = "destination-out"; dye.lineWidth = stripes.width?.[view] ?? 5; dye.lineJoin = "round"; if (stripes[view]) dye.stroke(P(stripes[view]));
  g.drawImage(p, 0, 0); g.globalCompositeOperation = "multiply"; g.drawImage(dye.canvas, 0, 0); g.globalCompositeOperation = "lighten"; g.fillStyle = INK; g.fillRect(0, 0, p.width, p.height); g.globalCompositeOperation = "destination-in"; g.drawImage(p, 0, 0);
  cache.set(key, g.canvas); return g.canvas;
}

/** A canvas with the ink, and the metal under it as soon as it's there. */
function bake(parts, { metal = 1, seed = 4, lift = 0.06 } = {}) {
  const { ink, plate, w, h } = parts, c = document.createElement("canvas"); c.width = ink.width; c.height = ink.height; c.style.width = `${w}px`; c.style.height = `${h}px`;
  const g = c.getContext("2d"); g.drawImage(ink, 0, 0); g.scale(ink.width / w, ink.height / h);
  c.parts = parts; c.ready = plate ? press(g, { plate, w, h, metal, mixed: true, seed, lift }) : Promise.resolve(); return c;
}
const key = (look) => SLOTS.map((s) => { const g = look[s]; return g ? `${g.id}${g.later?.name === g.name ? "+" : ""}${g.id === "every-sky" ? sky.stars : ""}` : "-"; }).join();

// ---------- On the sheet ----------
/** Room around the two drawings, in their own units: left, top, right, below. */
export const PAD = { left: 108, top: 190, right: 84, below: 14 }, GAP = 9.5;
/** The space between front and back. Wide clothes ask for more of it. */
export const gap = (look) => GAP + Math.max(0, ...Object.values(look).map((g) => DRAW[g?.id]?.room ?? 0));
const nameOf = (look, w, h, o) => `standing|${key(look)}|${w}|${h}|${o.front ?? ""}|${o.back ?? ""}|${o.k ?? ""}|${o.x ?? ""}|${o.y ?? ""}|${o.live ?? ""}`;
export const standing = (look, w, h, o = {}) => keep(nameOf(look, w, h, o), () => through(stand(look, w, h, o)));
/** The same in parts, one for each frame. */
export const standingSteps = (look, w, h, o = {}, pace) => inSteps(nameOf(look, w, h, o), () => stand(look, w, h, o), pace);
function* stand(look, w, h, { front = false, back = false, k, x, y, live = false } = {}) {
  const only = front !== back, space = gap(wearable(look)), wide = only ? 475 : 475 * 2 + space; look = wearable(look);
  const right = Math.max(PAD.right + (only && front ? space - GAP : 0), only ? 0 : beyond(look) + 10), left = front || !only ? Math.max(PAD.left, reach(look) + 10) : PAD.left;
  k ??= Math.min(w / (wide + left + right), h / (900 + (lift(look) ? tallest(look) + 8 : PAD.top) + PAD.below)); x ??= (w - (wide + left + right) * k) / 2 + left * k; y ??= h - (900 + PAD.below) * k;
  const d = new Desk(w, h, k, x, y);
  const up = lift(look), fore = function* () { if (only && !front) return; d.push(0, -up, 0, 1); yield* dress(d, "front", look, live); d.pop(); }, rear = function* (on = d) { if (only && !back) return; on.push(only ? 0 : 475 + space, 900 - 862 * 1.0106 - up, 0, 1.0106); yield* dress(on, "back", look); on.pop(); };
  if (up) for (const X of [...(!only || front ? [232] : []), ...(!only ? [475 + space + 228] : back ? [228] : [])]) d.glow((g) => { g.save(); g.translate(X, 893); g.scale(1, 0.085); const s = g.createRadialGradient(0, 0, 20, 0, 0, 236); for (const [k, a] of [[0, 0.42], [0.55, 0.26], [1, 0]]) s.addColorStop(k, `rgba(29,25,22,${a})`); g.fillStyle = s; g.fillRect(-240, -240, 480, 480); g.restore(); });
  // What goes around the hero in front lies over the figure beside it, and something very long goes around both.
  const ring = !only && DRAW[look.companion?.id]?.around;
  if (ring) { look = { ...look, companion: null }; d.at(0, -up, 0, 1, () => ring.under(d)); yield; const other = new Desk(w, h, k, x, y); yield* rear(other); yield* d.lay(other); yield; yield* fore(); d.at(0, -up, 0, 1, () => ring.over(d)); yield; }
  else for (const part of DRAW[look.companion?.id]?.wraps ? [rear, fore] : [fore, rear]) yield* part(); return yield* d.finish(6);
}
/** What can move on its own, drawn apart: { slot, sort, x, y, ink, ...} with x and y as the point it hangs or swims from, and the eyes of the companion. All of it in units of the drawing. Ask `standing` for the rest with `live`. */
export function loose(look, view, k) {
  const out = []; look = wearable(look);
  for (const slot of ["pen", "companion"]) {
    const m = DRAW[look[slot]?.id]?.loose?.[view]; if (!m) continue;
    const [l, t, r, b] = m.box, w = Math.ceil((r - l) * k), h = Math.ceil((b - t) * k), c = keep(`loose|${look[slot].id}|${view}|${k.toFixed(4)}`, () => { const d = new Desk(w, h, k, -l * k, -t * k); d.at(0, 0, m.turn ?? 0, m.size ?? 1, () => m.draw(d)); return d.done(m.size ? 0 : 6); });
    out.push({ ...m, x: m.x - (slot === "companion" && view === "front" ? aside(look) : 0), y: m.y - (view === "front" ? lift(look) : 0), canvas: bake(c), left: l, top: t });
  }
  return out;
}
/** The two eyes that follow the pointer, in units of the drawing: [{ x, y, r }], or null. */
export function eyesOf(look, view) {
  const all = DRAW[wearable(look).companion?.id]?.eyes?.[view]; if (!all) return null;
  const m = all.reduce((t, [x, y, turn, size]) => t.translate(x, y).rotate(turn).scale(size), new DOMMatrix()), size = all.reduce((s, a) => s * a[3], 1);
  return (DRAW[wearable(look).companion.id].pupils ?? EYES).map(([x, y, r]) => { const p = m.transformPoint(new DOMPoint(x, y)); return { x: p.x - (view === "front" ? aside(look) : 0), y: p.y - (view === "front" ? lift(look) : 0), r: r * size }; });
}
/** The colour of its eyelids, if it blinks. */
export const lidOf = (look) => DRAW[wearable(look).companion?.id]?.lid;
/** How the companion looks when nobody moves the pointer. */
export const GAZE = { front: [0, 0], face: [0.9, -0.75] };
const made = new Map(), keep = (k, make) => { let v = made.get(k); if (!v) { made.set(k, (v = make())); if (made.size > 40) made.delete(made.keys().next().value); } return v; };
export const figure = (look, w, h, opt = {}) => bake(standing(look, w, h, opt));

// ---------- On the card ----------
/** The hero reaches over the edge of the card by this much of its width, on every side. */
export const OVER = 0.16;
/** The hero on a card of w by h, on a canvas that's larger by `margin` on every side. */
export const bust = (look, w, h) => keep(`bust|${key(look)}|${w}|${h}`, () => through(drawBust(look, w, h)));
/** The same, but in parts: a list of functions, one for each frame. After the last one, `bust` has it at once. */
export const bustSteps = (look, w, h, pace) => inSteps(`bust|${key(look)}|${w}|${h}`, () => drawBust(look, w, h), pace);
const inSteps = (name, make, pace) => share(make, () => made.has(name), (value) => keep(name, () => value), pace);
/** In two parts, when something behind the hero opens: the result is what lies behind, and its `front` lies on it. */
export const bustParts = (look, w, h) => keep(`parts|${key(look)}|${w}|${h}`, () => through(drawBust(look, w, h, true)));
export const hasParts = (look, w, h) => made.has(`parts|${key(look)}|${w}|${h}`);
export const partsSteps = (look, w, h, pace) => inSteps(`parts|${key(look)}|${w}|${h}`, () => drawBust(look, w, h, true), pace);
function* drawBust(look, w, h, parted = false) {
  look = wearable(look); const s = shape(w, h), m = Math.ceil(w * OVER), k = (w * 0.96) / 1000, desk = () => new Desk(w + 2 * m, Math.ceil(m + s.foot + Math.max(2, w * 0.0058)), k, m + s.cx - w * 0.48, m + s.foot - 879 * k), d = desk(), on = parted ? desk() : d;
  yield* dress(d, "face", look, false, on); const r = footed(yield* d.finish(6, parted ? on : null), s, m, w), place = { margin: m, k, x: m + s.cx - w * 0.48, y: m + s.foot - 879 * k }; if (!parted) return { ...r, ...place };
  yield; const front = footed(yield* on.finish(0), s, m, w); return { ...r, ...place, front: { ...front, ...place } };
}
/** The picture's lower edge cuts the hero off. */
function footed(r, s, m, w) {
  const cut = m + s.foot, g = r.ink.getContext("2d"), q = r.ink.width / r.w; g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, cut, r.w, r.h - cut); g.fillStyle = INK; g.fillRect(m + s.x, cut - 1, s.pw, Math.max(2, w * 0.0058));
  if (r.plate) { const p = r.plate.getContext("2d"); p.globalCompositeOperation = "source-over"; p.fillStyle = "#000"; p.fillRect(0, cut * 2, r.plate.width, r.plate.height); }
  return r;
}
/** The picture behind the hero, and the frame: what lies under the gold, the gold, and what lies over it. */
export const backdrop = (look) => { const g = wearable(look).card; return CARDS[g?.later && g.name === g.later.name ? `${g.id}-later` : g?.id] ?? CARDS[g?.id] ?? CARDS.sun; };
/** Does the cloak answer when the pointer crosses it? */
export const ripples = (look) => !!DRAW[look.cloak?.id]?.ripples;
export function portrait(look, w, h, { hero = false, level = 1, numeral = "", title = "" } = {}) {
  const b = bust(look, w, h), c = document.createElement("canvas"), q = b.ink.width / b.w, m = b.margin;
  c.width = Math.round(w * q); c.height = Math.round(h * q); c.style.width = `${w}px`; c.style.height = `${h}px`; c.parts = b;
  const g = c.getContext("2d"); g.scale(q, q); const card = backdrop(look);
  const heroOver = async (ctx) => { const t = document.createElement("canvas"); t.width = b.ink.width; t.height = b.ink.height; const x = t.getContext("2d"); x.drawImage(b.ink, 0, 0); x.scale(q, q); if (b.plate) await press(x, { plate: b.plate, w: b.w, h: b.h, metal: 1, mixed: true, seed: 4, lift: 0.06 }); ctx.drawImage(t, -m, -m, b.w, b.h); };
  if (hero) { c.ready = heroOver(g); return c; }
  c.ready = (async () => {
    const top = document.createElement("canvas"); top.width = c.width; top.height = c.height; const x = top.getContext("2d"); x.scale(q, q); card.over(x, w, h, level);
    const gold = document.createElement("canvas"); gold.width = c.width; gold.height = c.height; const y = gold.getContext("2d"); y.scale(q, q); await press(y, { plate: card.plate(w, h, level), w, h, metal: 3, mixed: !!card.mixed, seed: 9, lift: 0.06, at: [w * 0.35, h * 0.25] });
    g.fillStyle = "#efe7d3"; g.fillRect(0, 0, w, h); card.under(g, w, h); g.drawImage(gold, 0, 0, w, h); g.drawImage(top, 0, 0, w, h); await heroOver(g);
    const s = shape(w, h); g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; if (numeral) { g.font = `700 ${w * 0.078}px Brygada`; g.fillText(numeral, w / 2, (s.numeral[0] + s.numeral[1]) / 2); } if (title) { g.font = `700 ${Math.min(w * 0.083, (w * 0.8) / (title.length * 0.82))}px Brygada`; g.letterSpacing = "0.07em"; g.fillText(title.toUpperCase(), w / 2, (s.title[0] + s.title[1]) / 2); }
  })();
  return c;
}

// ---------- One piece ----------
/** Where each slot's things are, so that one piece can fill a small card: view, left, top, right, lower edge. A piece can have its own `frame`. Some need a part of the old drawing under them. */
const BOOTS = "M124 612 L196 612 L205 770 L210 900 L50 900 L50 770 L124 740Z M258 612 L345 612 L415 800 L415 900 L258 900Z", SHOES = "M50 738 L415 738 L415 900 L50 900Z", CLOAK = "M96 262 L376 262 L400 300 L440 420 L475 632 L455 622 L389 603 L354 633 L329 603 L293 592 L263 595 L228 625 L200 586 L164 553 L131 556 L107 581 L76 540 L66 512 L8 520 L-10 470Z", SHAFT = poly(398, -5, 470, -5, 470, 130, 455, 190, 446, 372, 412, 372, 412, 190, 400, 130);
const cloakBack = (d, old) => d.clip(CLOAK, () => d.old(old)).over("M58 262 L150 262 L150 452 L64 452Z").ink("M122 262 L340 262 L312 528 L122 528Z").ink(join(wedge(176, 330, 158, 420, 166, 540, 7), wedge(262, 320, 278, 420, 264, 540, 7)), CREAM);
const FRAME = { head: ["front", -14, 6, 478, 262], scarf: ["back", 50, 205, 400, 460], cloak: ["back", -16, 250, 486, 680], body: ["front", 40, 312, 420, 606], limbs: ["front", 44, 730, 420, 896], pen: ["front", 372, -34, 548, 380], back: ["back", 60, 228, 380, 546], companion: ["front", -56, 774, 66, 896], light: ["front", 400, 130, 606, 372] };
const FRAMES = { hood: ["front", 84, 36, 380, 262], coat: ["front", 110, 320, 356, 612], board: ["back", 110, 270, 330, 540], scarf: ["back", 50, 205, 400, 460], "bronze-greaves": ["front", 44, 600, 420, 896], "drum-shield": ["back", 44, 222, 408, 586], "blot-fish": ["front", -100, 650, 74, 776], "plumed-helmet": ["front", 14, -222, 380, 264], "courier-hat": ["front", -18, 20, 482, 200], "sunrise-helmet": ["front", 44, 14, 420, 190] };
/** A piece that has changed by now has `-later` after its id. */
export function piece(id, w, h) {
  const first = GEAR.find((x) => x.id === id.replace(/-later$/, "")), g = first.id === id ? first : { ...first, ...first.later }, slot = g.slot; if (slot === "card") return emptyCard(id, w, h);
  return bake(keep(`piece|${id}|${w}|${h}`, () => {
    const [view, l, t, r, b] = FRAMES[g.id] ?? DRAW[g.id]?.frame ?? FRAME[slot], k = Math.min((w - 4) / (r - l), (h - 4) / (b - t)), d = new Desk(w, h, k, (w - (r - l) * k) / 2 - l * k, (h - (b - t) * k) / 2 - t * k);
    alone(d, view, { ...Object.fromEntries(SLOTS.map((s) => [s, null])), [slot]: g }, g); return d.done(6);
  }));
}
/** A small card with only its picture. */
function emptyCard(id, w, h) {
  const k = Math.min(w, h / 1.68), W = Math.round(k), H = Math.round(k * 1.68), c = document.createElement("canvas"), q = Math.min(2, devicePixelRatio || 1), card = CARDS[id] ?? CARDS[id.replace(/-later$/, "")] ?? CARDS.sun, big = 260, B = Math.round(big * 1.68);
  c.width = Math.round(w * q); c.height = Math.round(h * q); c.style.width = `${w}px`; c.style.height = `${h}px`; const g = c.getContext("2d"); g.scale(q, q); g.translate((w - W) / 2, (h - H) / 2); g.scale(W / big, H / B); g.imageSmoothingQuality = "high";
  c.ready = (async () => { const part = (paint) => { const t = document.createElement("canvas"); t.width = big * 2; t.height = B * 2; const x = t.getContext("2d"); x.scale(2, 2); const r = paint(x); g.drawImage(t, 0, 0, big, B); return r; }; const gold = document.createElement("canvas"); gold.width = big * 2; gold.height = B * 2; const y = gold.getContext("2d"); y.scale(2, 2); await press(y, { plate: card.plate(big, B, 0), w: big, h: B, metal: 3, mixed: !!card.mixed, seed: 9, lift: 0.1, at: [big * 0.35, B * 0.25] }); g.fillStyle = "#efe7d3"; g.beginPath(); g.roundRect(0, 0, big, B, 9); g.fill(); part((x) => card.under(x, big, B)); g.drawImage(gold, 0, 0, big, B); part((x) => card.over(x, big, B, 0)); })();
  return c;
}
/** The piece without the hero. Those from level 1 are cut out of the old drawings. */
function alone(d, view, look, g) {
  const old = picture(`${view}-cut`), { tint, bare } = DRAW[g.id] ?? {};
  if (tint) { const all = (r) => r?.next && through(r); if (bare) all(DRAW[g.id][view].behind(d, look)); d.old(tinted(view, tint), SCARF[view]); return all(DRAW[g.id][view]?.scarf?.(d, look)); }
  if (g.id === "hood") return d.old(old, "M84 40 L384 40 L384 176 L350 190 L347 222 L325 232 C305 247 275 260 240 261 C200 262 160 250 136 236 L117 226 L115 190 L84 176Z").ink("M118 178 L344 172 L346 224 C310 262 160 268 117 228Z").line("M146 186 C148 214 162 236 190 244 M318 182 C318 208 306 232 282 242", 3.5, CREAM);
  if (g.level === 1) return g.id === "cloak" ? cloakBack(d, old) : d.old(old, { scarf: SCARF.back, coat: CHEST, boots: SHOES, pen: PEN, board: "M134 284 L304 284 L304 524 L134 524Z" }[g.id]);
  if (!bare) { if (g.slot === "limbs") d.old(old, g.id === "good-boots" ? SHOES : BOOTS); if (g.slot === "pen") d.old(old, SHAFT); if (g.slot === "cloak" && view === "back") cloakBack(d, old); if (g.slot === "light") DRAW["lantern-pen"].front.pen(d, look); }
  for (const layer of ["light", "behind", "legs", "body", "cloak", "shoulders", ...(g.slot === "cloak" ? ["strap"] : []), "back", "head", "pen", "near", "rim"]) { const more = DRAW[g.id][view]?.[layer]?.(d, look); if (more?.next) through(more); }
}
const CHEST = "M206 334 C186 366 166 410 152 462 L134 517 L130 560 L128 612 L342 612 L340 556 L339 517 L335 486 C331 440 314 390 277 334Z";
