// How cards move: from place to place, under the pointer, in the hand of the person dragging, and onto the finished pile.
// With movement off, everything is simply where it belongs.
import { motion } from "../shared/motion.js";
import { run, wake, lamp } from "./foil.js";
import { el, cardBack } from "./card.js";
import { play } from "./sound.js";
const $ = (s) => document.querySelector(s);
const GO = "cubic-bezier(.22,1,.36,1)", clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - (1 - t) ** 3, both = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Where a card is now: its middle, its real width and how far it's turned. */
export function place(card) {
  const r = card.getBoundingClientRect(), slot = card.closest(".slot");
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: card.offsetWidth, h: card.offsetHeight, rot: +(slot?.dataset.rot ?? 0) };
}
const cards = () => [...document.querySelectorAll("main [data-quest]")].filter((c) => c.offsetWidth && c.closest(".slot"));
let given = null;
/** The next change starts this quest from here, for example from where it was dropped. */
export const startFrom = (id, spot) => { given = { id, spot }; };

let dealt = new Set();
/** These cards are new: the next change deals them from the deck. */
export const dealNext = (ids) => { dealt = new Set(ids); };

let turned = null;
/** The next change turns this card over: it starts face down at `spot`, and lands where it belongs. */
export const turnNext = (id, spot) => { turned = { id, spot }; };

/** Redraw, and let every card travel from where it was to where it is now. */
let resting = null;
/** This card is already lying in its new place, under the one that's leaving. So its button can be pressed at once. */
export const restNow = (id) => { resting = id; };
export async function relayout(redraw) {
  const old = new Map(motion.on ? cards().map((c) => [c.dataset.quest, place(c)]) : []);
  await redraw();
  if (given && motion.on) old.set(given.id, given.spot);
  const lies = resting, fresh = dealt, turning = turned; given = resting = turned = null; dealt = new Set();
  if (!motion.on) return wake();
  const main = $("#main"), deck = ($(".stockpile .deck") ?? $(".coming") ?? { getBoundingClientRect: () => ({ left: innerWidth / 2 - 60, top: -260, width: 120, height: 200 }) }).getBoundingClientRect(); let flying = false, n = 0, late = 0;
  for (const c of cards()) {
    const slot = c.closest(".slot"), from = old.get(c.dataset.quest), to = place(c), rest = `rotate(${to.rot}deg)`;
    if (c.dataset.quest === lies && to.w > 230) continue;
    if (c.dataset.quest === turning?.id) { turnOver(c, turning.spot, to); continue; }
    if (!from && fresh.has(c.dataset.quest)) { const delay = Math.min(late++, 12) * 70; flying = true; if (!delay) play("lift");
      slot.animate([{ transform: `translate(${deck.left + deck.width / 2 - to.x}px,${deck.top + deck.height / 2 - to.y}px) rotate(-11deg)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: rest, opacity: 1 }], { duration: 420, easing: GO, delay, fill: "backwards" }); continue; }
    if (!from) { slot.animate([{ opacity: 0, transform: `translateY(14px) ${rest}` }, { opacity: 1, transform: rest }], { duration: 240, easing: GO, delay: Math.min(n++, 8) * 14, fill: "backwards" }); continue; }
    const dx = from.x - to.x, dy = from.y - to.y, s = from.w / to.w;
    if (Math.abs(dx) + Math.abs(dy) < 2 && Math.abs(s - 1) < 0.01) continue;
    flying = true;
    slot.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(${from.rot}deg)` }, { transform: rest }], { duration: to.w > 230 ? 250 : 340, easing: GO, delay: to.w > 230 ? 0 : Math.min(n++, 10) * 7, fill: "backwards" });
  }
  if (flying) { main.classList.add("flying"); const end = performance.now() + 460 + Math.min(late, 12) * 70; run((ms, now) => { wake(); if (now < end) return true; main.classList.remove("flying"); return false; }); }
  wake();
}

/** Turning to another page: cards travel (see above), and everything else comes up from the table in the same way, on every page. */
const STAY = ".axis, .zone > h2, .zone > p, .pocket > h2, .coming > :not(.cascade), .pile > :not(.heap, .figures, .rows), .pile .what, .calm > *, .rest > :not(.goldfan)";
export function settle(main) {
  if (!motion.on) return;
  const parts = main.matches(".today, .matrix, .tiers") ? main.querySelectorAll(STAY) : main.children;
  for (const e of parts) if (!e.hidden) e.animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 240, easing: GO });
}

// ---------- Drawing a card ----------
/** A card from the deck turns over on its way to the middle. */
function turnOver(card, from, to) {
  const slot = card.closest(".slot"), w = Math.round(210 * (to.w / 320)), back = el("div", { className: "carried" }, cardBack(w, Math.round((w * to.h) / to.w), 0, from.metal)), start = performance.now(), foils = foilsOf(card);
  $("#air").append(back); slot.style.visibility = "hidden"; const time = TIME[3] * 0.72;
  run((ms, now) => {
    const t = clamp((now - start) / time, 0, 1), go = both(t), angle = 180 * (1 - both(clamp((t - 0.12) / 0.7, 0, 1))), x = mix(from.x, to.x, go), y = mix(from.y, to.y, go) - Math.sin(Math.PI * go) * 40, wide = mix(from.w, to.w, go), face = angle < 90;
    slot.style.visibility = face ? "" : "hidden"; back.style.visibility = face ? "hidden" : "";
    if (face) slot.style.transform = t < 1 ? `translate(${x - to.x}px,${y - to.y}px) perspective(1100px) rotateY(${angle}deg) scale(${wide / to.w})` : ""; else back.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) perspective(1100px) rotateY(${angle - 180}deg) scale(${wide / w})`;
    for (const f of foils) f.tilt = [(angle * Math.PI) / 180 * 0.7, 0]; lamp.tx = x - 40; lamp.ty = y - 60; wake();
    if (t < 1 && slot.isConnected) return true;
    back.remove(); play("land", from.metal); lamp.tx = pointer.x; lamp.ty = pointer.y; for (const f of foils) f.tilt = [0, 0]; return false;
  });
}
/** The cards lying in `box` are gathered, cut in two halves and riffled together. Gives back where the top card lies. One key or click ends it. */
export function shuffle(box, metals, top, w) {
  const r = box.getBoundingClientRect(), at = { x: r.left + r.width / 2, y: Math.min(r.top + r.height * 0.42, innerHeight * 0.6), w, rot: 0 }, h = Math.round(w * 1.56), N = 14, main = $("#main"), slots = [...box.querySelectorAll(".slot")];
  const cards = Array.from({ length: N }, (_, i) => el("div", { className: "carried" }, cardBack(w, h, 0, i === N - 1 ? top : metals[i % metals.length]))); $("#air").append(...cards);
  slots.forEach((s, i) => { const c = place(s.firstChild); s.animate([{}, { transform: `translate(${at.x - c.x}px,${at.y - c.y}px) rotate(${(i % 5) * 3 - 6}deg) scale(${w / c.w})`, opacity: 1, offset: 0.85 }, { transform: `translate(${at.x - c.x}px,${at.y - c.y}px) scale(${w / c.w})`, opacity: 0 }], { duration: 250, easing: "ease-in", delay: Math.min(i, 8) * 12, fill: "forwards" }); });
  const start = performance.now(); let end = false, heard = 0; main.inert = true; play("lift");
  return new Promise((done) => {
    const stop = (e) => { end = true; e.preventDefault(); }; for (const n of ["pointerdown", "keydown"]) addEventListener(n, stop, true);
    run((ms, now) => {
      const t = now - start, late = 230;
      cards.forEach((c, i) => {
        const side = i % 2 ? 1 : -1, from = late + 190 + i * 30, cut = ease(clamp((t - late) / 170, 0, 1)), back = both(clamp((t - from) / 200, 0, 1)), away = cut * (1 - back), lift = Math.sin(Math.PI * back) * 16, square = Math.sin(Math.PI * clamp((t - late - 820) / 130, 0, 1));
        c.style.opacity = clamp((t - 120) / 110, 0, 1); c.style.transform = `translate(${at.x + side * away * w * 0.56}px,${at.y - i * 0.9 - lift + away * 6}px) translate(-50%,-50%) rotate(${side * away * 8}deg) scale(${1 + square * 0.03},${1 - square * 0.03})`;
      });
      if (t > late + 190 + heard * 90 && heard < 5) { heard++; play("lift"); }
      if (!end && t < late + 960) return true;
      for (const n of ["pointerdown", "keydown"]) removeEventListener(n, stop, true); main.inert = false; cards.at(-1).remove();
      for (const c of cards.slice(0, -1)) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: 150, fill: "forwards" }).onfinish = () => c.remove();
      done({ ...at, y: at.y - N * 0.9 }); return false;
    });
  });
}

// ---------- Tilt ----------
const leaning = new Map();
let under = null;
const foilsOf = (c) => [...c.querySelectorAll("canvas")].map((k) => k.foil).filter(Boolean);
function lean(ms) {
  const k = 1 - Math.exp(-ms / 85);
  for (const [c, s] of leaning) {
    if (!c.isConnected) { leaning.delete(c); continue; }
    s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k;
    const still = Math.abs(s.x) + Math.abs(s.y) < 0.05 && c !== under;
    c.style.transform = still ? "" : `perspective(900px) rotateX(${s.x.toFixed(2)}deg) rotateY(${s.y.toFixed(2)}deg)`;
    for (const f of s.foils) f.tilt = [(s.y * Math.PI) / 180 * 0.9, (-s.x * Math.PI) / 180 * 0.9];
    if (still) leaning.delete(c);
  }
  wake(); return leaning.size > 0 && [...leaning.values()].some((s) => Math.abs(s.x - s.tx) + Math.abs(s.y - s.ty) > 0.03);
}
let stopLean = null;
addEventListener("pointermove", (e) => {
  if (!motion.on || e.pointerType === "touch") return;
  const c = e.target.closest?.(".card, .leans") ?? null;
  if (under && under !== c && leaning.has(under)) Object.assign(leaning.get(under), { tx: 0, ty: 0 });
  under = c;
  if (c && !dragging) {
    const r = c.getBoundingClientRect(), big = r.width > 250, max = big ? 7 : 11;
    if (!leaning.has(c)) leaning.set(c, { x: 0, y: 0, tx: 0, ty: 0, foils: foilsOf(c) });
    Object.assign(leaning.get(c), { ty: clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1) * max, tx: -clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1) * max * (big ? 0.8 : 0.6) });
  }
  if (leaning.size) { stopLean?.(); stopLean = run(lean); }
}, { passive: true });
document.addEventListener("pointerleave", () => { if (under && leaning.has(under)) { Object.assign(leaning.get(under), { tx: 0, ty: 0 }); under = null; stopLean?.(); stopLean = run(lean); } });

// ---------- Dragging ----------
let dragging = null;
export const isDragging = () => !!dragging;
/** `copy(card)` gives a second card to carry. `can(id, zone)` says if it may be dropped there, and `drop(id, zone, spot)` whether the drop meant something. */
export function dragCards({ copy, can = () => true, drop }) {
  addEventListener("pointerdown", (e) => {
    const card = e.target.closest?.("main [data-quest][data-drag]");
    if (!card || e.button || (e.target !== card && e.target.closest("button, a, input, select") !== (card.matches("button") ? card : null))) return;
    const start = { x: e.clientX, y: e.clientY }, spot = place(card), id = card.dataset.quest;
    let air = null, state = null, zone = null, speed = 0;
    const zoneAt = (x, y) => document.elementsFromPoint(x, y).map((n) => n.closest("[data-tier],[data-quadrant],[data-drop]")).find((n) => n && !n.closest("dialog") && can(id, n)) ?? null;
    const paint = () => { air.style.transform = `translate(${state.x}px,${state.y}px) translate(-50%,-50%) rotate(${state.rot.toFixed(2)}deg) scale(${state.s})`; };
    const step = (ms) => {
      if (!air) return false;
      const k = motion.on ? 1 - Math.exp(-ms / 38) : 1, vx = (state.tx - state.x) * k, vy = (state.ty - state.y) * k;
      state.x += vx; state.y += vy;
      if (motion.on) { const want = clamp((vx / ms) * 16, -15, 15); state.rot += (want - state.rot) * (1 - Math.exp(-ms / 90)); state.s += (1.05 - state.s) * k; for (const f of state.foils) f.tilt = [clamp(vx * 0.012, -0.3, 0.3), clamp(vy * 0.012, -0.3, 0.3)]; }
      const edge = 54; if (state.ty < edge + 40) document.scrollingElement.scrollTop -= ms * 0.5; else if (state.ty > innerHeight - edge) document.scrollingElement.scrollTop += ms * 0.5;
      paint(); wake(); return true;
    };
    const move = (m) => {
      if (!air) {
        if (Math.hypot(m.clientX - start.x, m.clientY - start.y) < 6) return;
        air = el("div", { className: "carried" }, copy(card)); $("#air").append(air); air.firstChild.finishPrint?.();
        state = { x: spot.x, y: spot.y, tx: spot.x, ty: spot.y, rot: spot.rot, s: 1, foils: foilsOf(air) };
        dragging = { id }; card.closest(".slot").classList.add("away"); document.body.classList.add("dragging"); play("lift"); paint(); run(step);
      }
      state.tx = spot.x + m.clientX - start.x; state.ty = spot.y + m.clientY - start.y; speed = Math.hypot(m.movementX, m.movementY);
      const z = zoneAt(m.clientX, m.clientY); if (z !== zone) { zone?.classList.remove("over"); z?.classList.add("over"); zone = z; }
    };
    const up = async (u) => {
      for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]]) removeEventListener(n, f);
      if (!air) return;
      const mute = (c) => { c.preventDefault(); c.stopPropagation(); }; addEventListener("click", mute, true); setTimeout(() => removeEventListener("click", mute, true), 30);
      zone = u.type === "pointercancel" ? null : zoneAt(u.clientX, u.clientY); document.querySelectorAll(".over").forEach((n) => n.classList.remove("over"));
      const at = { ...spot, x: state.x, y: state.y, rot: state.rot, w: spot.w * state.s }, carried = air;
      const done = zone && (await drop(id, zone, at)); dragging = null; document.body.classList.remove("dragging");
      if (done) { air = null; carried.remove(); return; }
      const home = () => { air = null; carried.remove(); if (card.isConnected) card.closest(".slot").classList.remove("away"); wake(); };
      if (!motion.on) return home();
      air = null; const back = carried.animate([{ transform: carried.style.transform }, { transform: `translate(${spot.x}px,${spot.y}px) translate(-50%,-50%) rotate(${spot.rot}deg)` }], { duration: 260, easing: GO, fill: "forwards" }); back.onfinish = home;
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
}

// ---------- The finish ----------
// Bronze is quick and light. Silver throws one cold glint as it turns. Gold takes its time, and lights the table.
const TIME = { 1: 460, 2: 680, 3: 1050 };
export const pointer = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
/**
 * The card turns over, gold runs along the lines of the card behind it, and it lands on the pile.
 * It flies above everything and takes no clicks, so the next card can be finished at once.
 */
export function finishFlight({ size, front, behind, from, to, on, scale = 1, quick, landed }) {
  const time = quick ? TIME[1] : TIME[size], air = $("#air"), W = behind.offsetWidth || parseFloat(behind.style.width);
  const a = el("div", { className: "carried", css: { "--k": scale } }, front), b = el("div", { className: "carried" }, behind); b.style.visibility = "hidden";
  air.append(a, b); front.finishPrint?.();
  const gold = foilsOf(behind)[0]; if (gold) { gold.reveal = 0; gold.from = [0.5, 0.9]; }
  const start = performance.now(), hold = size === 3 && !quick ? 0.30 : 0.12, high = size === 3 ? 90 : 46, ux = mix(from.x, to.x, size === 3 ? 0.42 : 0.3), top = Math.max(from.h * 0.46, (from.w > from.h ? from.h * 0.62 : from.w * 0.9) * 0.88) + 14, uy = Math.max(Math.min(from.y, top), Math.min(from.y, to.y) - (size === 3 ? 16 : 6)); // large, it stays in the window, also when it lands in the top bar
  play("lift");
  run((ms, now) => {
    const t = clamp((now - start) / time, 0, 1), turn = both(clamp((t - 0.02) / 0.42, 0, 1)), go = both(clamp((t - 0.3 - hold * 0.6) / (0.7 - hold * 0.6), 0, 1)), up = ease(clamp(t / 0.35, 0, 1));
    const x = mix(mix(from.x, ux, up), to.x, go), y = mix(mix(from.y, uy, up), to.y, go) - Math.sin(Math.PI * go) * high, wide = from.w > from.h, back = wide ? from.h * 0.62 : from.w, w = mix(mix(from.w, from.w * (size === 3 ? 0.98 : 0.9), up), to.w, go), wb = wide ? mix(back, to.w, go) : w;
    const angle = turn * 180, rot = mix(from.rot, to.rot, go) + Math.sin(Math.PI * go) * 5, showBack = angle > 90;
    a.style.visibility = showBack ? "hidden" : "visible"; b.style.visibility = showBack ? "visible" : "hidden";
    const put = (n, natural, deg, w) => { n.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) perspective(1100px) rotate(${rot}deg) rotateY(${deg}deg) scale(${w / natural})`; };
    if (showBack) put(b, W, angle - 180, wb); else put(a, from.w, angle, w);
    if (gold) { gold.reveal = 1.12 * clamp((t - 0.2) / (size === 3 ? 0.42 : 0.5), 0, 1); gold.rot = rot; gold.shown = wb; const deg = ((showBack ? angle - 180 : angle) * Math.PI) / 180; gold.tilt = [deg * 0.7, Math.sin(Math.PI * go) * 0.12]; }
    lamp.tx = x - 40; lamp.ty = y - 60; lamp.power = 1 + [0.15, 0.3, 0.84][size - 1] * Math.sin(Math.PI * t) + (size === 2 ? 1.5 * Math.max(0, 1 - Math.abs(t - 0.5) / 0.14) : 0); wake();
    if (t < 1) return true;
    a.remove(); b.remove(); lamp.power = 1; lamp.tx = pointer.x; lamp.ty = pointer.y; landed(); land(to, quick ? 1 : size, size, on); return false;
  });
}

/** On the roadmap the card is already in its place, so it's gilded where it lies. */
export function gild(card, size) {
  const f = foilsOf(card)[0], r = card.getBoundingClientRect(), start = performance.now(); if (!f) return;
  f.reveal = 0; f.from = [0.5, 0.95]; play("gold", size);
  run((ms, now) => { const t = clamp((now - start) / TIME[size], 0, 1); f.reveal = t * 1.12; wake(); if (t < 1) return true; f.reveal = 2; land({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, size); return false; });
}

/** The metal on a card as it looks now, as a picture of its own. */
export function still(card) { const c = card.querySelector("canvas.foil"), copy = el("canvas", { className: "foil was", width: c.width, height: c.height }); if (c.width && c.height) copy.getContext("2d").drawImage(c, 0, 0); return copy; }
/** A card went up a tier. It lands, and then the new metal grows over the old one, while the crest of its new row takes the light. */
export function promote(card, was, size, crest) {
  const f = foilsOf(card)[0], slot = card.closest(".slot"), shine = crest && foilsOf(crest)[0]; if (!f) return;
  const start = performance.now() + 250, time = [620, 760, 920][size - 1]; f.canvas.before(was); f.reveal = 0; f.from = [0.5, 1.05]; let lit = false;
  run((ms, now) => {
    const t = clamp((now - start) / time, 0, 1); if (!card.isConnected) return false; if (now < start) return true;
    if (!lit) { lit = true; const r = card.getBoundingClientRect(); land({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, size); crest?.animate([{ scale: 1 }, { scale: 1.09, offset: 0.3 }, { scale: 1 }], { duration: time, easing: "ease-in-out" }); slot.animate([{ translate: "0 0" }, { translate: "0 -12px", offset: 0.3 }, { translate: "0 -12px", offset: 0.7 }, { translate: "0 0" }], { duration: time + 120, easing: "ease-in-out" }); }
    f.reveal = t * 1.12; if (shine) { const a = Math.sin(t * Math.PI * 2) * 0.34; shine.tilt = [a, -a * 0.6]; } wake();
    if (t < 1) return true; f.reveal = 2; was.remove(); if (shine) shine.tilt = [0, 0]; return false;
  });
}

/** The table takes the weight: what it lands `on` gives a little, and a hard card lights the cloth. */
function land(at, size, metal = size, on = null) {
  play("land", size); if (size > 1) play("gold", size);
  (on?.isConnected ? on : on && $(".pile .top"))?.animate([{ scale: 1.035 }, { scale: 0.985, offset: 0.35 }, { scale: 1 }], { duration: 190, easing: "ease-out" });
  const light = el("div", { className: "flash", data: { metal }, css: { left: `${at.x}px`, top: `${at.y}px` } }); $("#glow").after(light); // under the cards, so it lights the cloth and never washes out a name
  light.animate([{ opacity: [0.28, 0.6, 0.95][size - 1], transform: "translate(-50%,-50%) scale(.35)" }, { opacity: 0, transform: `translate(-50%,-50%) scale(${[0.6, 1, 2.1][size - 1]})` }], { duration: [220, 330, 430][size - 1], easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => light.remove();
}
