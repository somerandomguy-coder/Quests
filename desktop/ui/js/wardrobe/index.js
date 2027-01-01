// SPOILERS. Nam, please close this folder.
//
// The wardrobe takes the room of the hero page. For js/hero/index.js:
//   drawRoom(main)      first thing in draw(): `if (drawRoom(main)) return;`. False while the wardrobe is closed.
//   sheetParts(board)   { title, tale, next, door }: finished elements with their own clicks, or null. The hero page only decides where they stand.
//   lookOf(board)       what the hero wears now, with Nam's choices, and without pieces that still lie face down
//   titleOf(board)      the title that's worn ({ name, line, metal }), or null. Then the role stays.
//   momentOf(board)     the level whose moment the page tells: name, clothes and tale all belong to it
//   lookAfter(scene, board)     what the hero wears once the card was turned for this scene
//   turnedOver(board, level)    a scene has shown what was won up to this level, so it doesn't have to be turned over again
//   openWardrobe(where) "gear", "titles" or "tale"
import { board, redraw } from "../app.js";
import { motion } from "../../shared/motion.js";
import { el, px, cardBack } from "../card.js";
import { wake } from "../foil.js";
import { play } from "../sound.js";
import { nextHint, taleAt } from "../legend/data.js";
import { metalSeal, ready as sealsReady, isReady } from "./seal.js";
import { ready as drawingsReady } from "./parts.js";
import * as my from "./state.js";
import { gearRoom, pieceCard } from "./gear.js";
import { titlesRoom } from "./titles.js";
import { taleRoom } from "./tale.js";
export { lookOf, lookAfter, momentOf, titleOf, turnedOver } from "./state.js";

if (!document.querySelector('link[href$="css/wardrobe.css"]')) document.head.append(el("link", { rel: "stylesheet", href: "css/wardrobe.css" }));
const everything = () => Promise.all([sealsReady(), drawingsReady()]);
(window.requestIdleCallback ?? setTimeout)(() => everything().catch(() => {}));
// Once there's a player. If nobody has signed in yet, the next click looks again.
const look = () => { if (my.remember()) removeEventListener("pointerdown", look, true); };
addEventListener("pointerdown", look, true); setTimeout(function first() { board ? look() : setTimeout(first, 300); }, 300); // app.js loads this file before it has a board

const ROOMS = { gear: ["Gear", gearRoom], titles: ["Titles", titlesRoom], tale: ["Tale", taleRoom] };
let room = null, entering = false, cameFrom = "wardrobe", just = null; // `just` is the piece that was turned over on the sheet a moment ago

export async function openWardrobe(where = "gear") {
  cameFrom = document.activeElement?.dataset?.do ?? "wardrobe"; await everything(); play("lift"); await go(where);
}
/** Draws a room, or the hero page again with null. The cards fly in only this once, so a page that's drawn twice stays still. */
async function go(where) {
  room = where; just = null; entering = !!where; await redraw(); entering = false; scrollTo(0, 0);
  if (where === "tale") { const r = document.querySelector(".w-page strong").getBoundingClientRect(); if (r.bottom > innerHeight - 30) scrollTo(0, r.bottom - innerHeight * 0.66); }
  (document.querySelector(where ? `.w-room [data-do="room-${where}"]` : `main [data-do="${cameFrom}"]`) ?? document.querySelector('main [data-do="wardrobe"]'))?.focus({ preventScroll: true });
}
const close = () => { if (room) { play("land"); go(null); } };
addEventListener("hashchange", () => { room = just = null; });
addEventListener("keydown", (e) => { if (e.key === "Escape" && room && !e.defaultPrevented && !document.querySelector("dialog[open]")) { e.preventDefault(); close(); } });

export function drawRoom(main) {
  if (!room || !board?.player || !isReady()) return false;
  const W = main.clientWidth || innerWidth, H = innerHeight - main.offsetTop, { node } = ROOMS[room][1]({ W, H, entering }), news = room !== "titles" && my.fresh().length;
  const tab = ([key, [text]]) => { const b = el("button", { type: "button", className: `w-tab${key === room ? " on" : ""}`, textContent: text, data: { do: `room-${key}` }, onclick: () => { if (key !== room) { play("lift"); go(key); } } }); if (key === room) b.setAttribute("aria-current", "true"); if (key === "titles" && news) b.append(el("i", { className: "w-dot" }), el("span", { className: "w-hide", textContent: ", something new" })); return b; };
  const tabs = el("div", { className: "w-tabs", aria: { label: "Wardrobe" } }, ...Object.entries(ROOMS).map(tab)); tabs.setAttribute("role", "group");
  main.replaceChildren(el("div", { className: "w-room", data: { room } }, el("div", { className: "w-bar" }, el("button", { type: "button", className: "line", textContent: W < 800 ? "Back" : "Back to the hero", aria: { label: "Back to the hero" }, data: { do: "close-wardrobe" }, onclick: close }), tabs), node)); wake(); return true;
}

// ---------- On the sheet ----------
const small = (w, h, cls, kid) => el("span", { className: `w-piece ${cls}`, css: { width: px(w), height: px(h) } }, kid);
/** The small card with the next piece: what may be said about it, or the piece itself, face down, once it's won. */
function nextPart(b) {
  const waits = my.facedown(b), w = 74, h = 100;
  if (just) {
    const e = el("div", { className: "w-next" }, small(w, h, "", pieceCard(just, w, h)), el("p", { aria: { live: "polite" } }, el("b", { textContent: just.name }), just.line));
    if (waits.length) e.append(el("button", { type: "button", className: "w-piece down", css: { width: px(56), height: px(76) }, data: { do: "turn-piece" }, aria: { label: "There's one more. Turn it over." }, onclick: (v) => turnNext(v.currentTarget, waits[0]) }, cardBack(56, 76, 0, 3)));
    return e;
  }
  if (waits.length) { const card = small(w, h, "down", cardBack(w, h, 0, 3)); return el("button", { type: "button", className: "w-next won", data: { do: "turn-piece" }, onclick: () => turnNext(card, waits[0]) }, card, el("span", { className: "w-what" }, el("b", { textContent: "Something new" }), "Turn it over.")); }
  const level = b.player?.level ?? 1, hint = nextHint(level); if (!hint && level >= 100) return null;
  return el("div", { className: "w-next" }, hint ? small(w, h, "", cardBack(w, h, 0, 3)) : null, el("p", { textContent: hint?.text ?? "This page ends here." }));
}
let turning = false;
async function turnNext(card, g) {
  if (turning) return; turning = true; play("lift");
  if (motion.on) await card.animate([{ transform: "perspective(600px) rotateY(0deg)" }, { transform: "perspective(600px) translateY(-8px) rotateY(90deg)" }], { duration: 150, easing: "ease-in" }).finished.catch(() => {});
  my.turnPiece(g); just = g; play("land", 2); play("gold", 2); await redraw(); turning = false;
  const now = document.querySelector("main .w-next .w-piece"); if (motion.on && now) now.animate([{ transform: "perspective(600px) translateY(-8px) rotateY(-90deg)" }, { transform: "none" }], { duration: 190, easing: "ease-out" });
  (document.querySelector('main .w-next [data-do="turn-piece"]') ?? document.querySelector('main [data-do="wardrobe"]'))?.focus({ preventScroll: true });
}

export function sheetParts(b = board) {
  const t = my.titleOf(b), news = my.fresh(b).length, line = taleAt(my.momentOf(b));
  const title = t ? el("button", { type: "button", className: "w-name", data: { do: "titles" }, onclick: () => openWardrobe("titles"), aria: { label: `${t.name}. Your title. See all titles.` } }, el("span", { className: "w-small" }), el("span", { textContent: t.name })) : null;
  if (t) { const put = () => { title.firstChild.replaceChildren(metalSeal(t, 34)); wake(); }; isReady() ? put() : sealsReady().then(put, () => {}); }
  const tale = el("button", { type: "button", className: "w-tale", data: { do: "tale" }, onclick: () => openWardrobe("tale"), aria: { label: `${line} Read the tale so far.` } }, el("span", { textContent: line }));
  const door = el("button", { type: "button", className: "w-door", data: { do: "wardrobe" }, onclick: () => openWardrobe(news ? "titles" : "gear") }, el("span", { textContent: "Wardrobe" }), news ? el("em", { textContent: news > 1 ? `${news} new seals` : "A new seal" }) : null);
  return { title, tale, next: nextPart(b), door };
}
