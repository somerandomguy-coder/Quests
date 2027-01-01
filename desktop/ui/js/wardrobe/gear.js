// SPOILERS. Nam, please close this file.
//
// The wardrobe: the hero as a paper doll in the middle, and around it everything Nam has won, as small cards in ten hands. A click wears it.
import { motion } from "../../shared/motion.js";
import { el, px, cardBack } from "../card.js";
import { wake } from "../foil.js";
import { play } from "../sound.js";
import * as my from "./state.js";
import * as art from "./parts.js";

const LEFT = ["head", "scarf", "cloak", "body", "limbs"], RIGHT = ["pen", "back", "companion", "light", "card"];
const SAID = { head: "Head", scarf: "Scarf", cloak: "Cloak", body: "Body", limbs: "Hands and feet", pen: "Pen", back: "On the back", companion: "Company", light: "Light", card: "Your card" };
export const METAL = { ink: 0, bronze: 1, silver: 2, gold: 3, iron: 4, star: 5, daylight: 6 };

/** One piece on its card. */
export function pieceCard(g, w, h) { return el("span", { className: "w-stock", data: { metal: METAL[g.metal] } }, art.piece(g.later && g.name === g.later.name ? `${g.id}-later` : g.id, Math.round(w - 14), Math.round(h - 16))); }

/** A hand of cards around the one that's worn: every other card keeps a strip to take hold of. With too many, a second row stands behind. */
function spread(n, at, W, H, big) {
  const one = (n, w) => (n > 1 ? Math.min(w * 0.72, (W - 12 - w) / (n - 1)) : 0); let h = Math.min(big, H - 24), w = Math.round(h * 0.76), rows = [[...Array(n).keys()]];
  if (n > 1 && one(n, w) < 32) { h = Math.round(Math.min(big, H - 24) * 0.66); w = Math.round(h * 0.76); const half = Math.floor(n / 2); rows = [rows[0].slice(0, half), rows[0].slice(half)]; }
  const places = [];
  rows.forEach((row, r) => { const s = one(row.length, w), x0 = (W - w - s * (row.length - 1)) / 2, c = row.includes(at) ? row.indexOf(at) : (row.length - 1) / 2; row.forEach((i, k) => { const off = k - c; places[i] = { x: x0 + k * s, y: (rows.length > 1 ? (r ? H - h - 6 : 8) : (H - h) / 2 + 4) + Math.min(9, off * off * 0.8), rot: Math.max(-9, Math.min(9, off * 2.2)), z: 20 * r + 10 - Math.round(Math.abs(off)) }; }); });
  return { w: Math.round(w), h: Math.round(h), places };
}

export function gearRoom({ W, H, entering }) {
  // Three ways to lay the table: wide, as high as half a screen, and low.
  const low = H < 600 || W < 860, wide = !low && W >= 1400, past = my.earlier(), wasH = past.length ? 132 : 0;
  const rowH = low ? 124 : Math.round(Math.max(116, Math.min(184, (H - 62 - wasH - 26) / 5))), high = rowH * 5;
  const thin = low && W < 800, dollH = Math.round(thin ? Math.max(200, Math.min(innerHeight - 222, 320)) : low ? Math.min(H - 72, 400) : wide ? high - 20 : high - 214), dollW = Math.round(dollH * 0.585), reach = Math.round(dollW * 1.18); // some things reach out to the side
  const side = wide ? 330 : low ? 128 : 0, middle = low ? (thin ? Math.max(176, dollW) : dollW + side + 14) : wide ? dollW + side + 36 : Math.max(dollW, 316), cols = low && !thin ? 2 : 1;
  const slotW = Math.floor(low ? (W - 44 - middle - 22 - (cols - 1) * 16) / cols : Math.min(430, (W - 40 - middle - 44) / 2)), face = wide ? 300 : low ? 112 : 118, tall = Math.round(face * 1.68), big = wide ? 158 : 136;
  let look = my.lookOf(), chosen = null;

  const doll = el("div", { className: "w-doll", css: { width: px(dollW), height: px(dollH) } }), card = el("div", { className: "w-portrait", css: { width: px(face), height: px(tall) }, hidden: thin });
  const name = el("b"), line = el("span"), more = el("small"), says = el("p", { className: "w-says", aria: { live: "polite" } }, name, line, more);
  const say = (title, text, last = "") => { if (name.textContent !== title) name.textContent = title; if (line.textContent !== text) line.textContent = text; more.textContent = last; };
  const tell = (g, held) => say(g.name, g.line, held && my.canTakeOff(g.slot) ? "Click again to take it off." : "");
  const rest = () => { const g = chosen ?? look.head; g ? tell(g, look[g.slot]?.id === g.id && g === chosen) : say("", ""); };
  // The old drawing stays until the metal of the new one is there. That takes a few milliseconds.
  const swap = (box, c, moves) => { const mine = (box.fitting = (box.fitting ?? 0) + 1), put = () => { if (mine !== box.fitting || c.isConnected) return; box.replaceChildren(c); if (moves) moves(); }; if (!box.firstChild) return put(); c.ready.then(put, put); };
  const dress = (moves, slot) => { if (slot !== "card") swap(doll, art.figure(look, reach, dollH), moves && motion.on && settleDown); if (!thin && slot !== "limbs") swap(card, art.portrait(look, face, tall, my.titleOf()?.name)); };
  const settleDown = () => { doll.firstChild.animate([{ transform: "translateY(-9px) rotate(-.7deg)" }, { transform: "none" }], { duration: 190, easing: "cubic-bezier(.3,1.4,.5,1)" }); };

  /** Whoever points at a card may click it next. So it's drawn already, out of sight. */
  let trying = 0;
  const tryOn = (slot, g) => { const mine = ++trying; if (look[slot]?.id !== g.id) (window.requestIdleCallback ?? setTimeout)(() => { if (mine !== trying || !doll.isConnected) return; const next = { ...look, [slot]: g }; if (slot !== "card") art.figure(next, reach, dollH); if (!thin && slot !== "limbs") setTimeout(() => mine === trying && art.portrait(next, face, tall), 30); }, { timeout: 60 }); };

  // ---------- The ten hands ----------
  const hands = [];
  function hand({ slot, pieces, down }) {
    const box = el("div", { className: `w-slot${pieces.length ? "" : " none"}`, css: { width: px(slotW), height: px(rowH) } }); if (!pieces.length) { box.setAttribute("aria-hidden", "true"); return box; }
    box.setAttribute("role", "toolbar"); box.setAttribute("aria-label", SAID[slot]);
    const cards = pieces.map((g) => {
      const b = el("button", { type: "button", className: "w-piece", data: { id: g.id, slot } });
      b.onclick = () => (down.has(g.id) ? turn(g, b) : choose(slot, look[slot]?.id === g.id ? (my.canTakeOff(slot) ? null : g) : g, g));
      b.onpointerenter = b.onfocus = () => { if (down.has(g.id)) return say("Something new", "Turn it over."); tell(g, look[slot]?.id === g.id); tryOn(slot, g); }; b.onpointerleave = b.onblur = rest;
      return b;
    });
    const lay = () => {
      const at = pieces.findIndex((g) => g.id === look[slot]?.id), { w, h, places } = spread(pieces.length, at, slotW, rowH, big), stop = at < 0 ? pieces.length - 1 : at;
      cards.forEach((b, i) => {
        const g = pieces[i], p = places[i], worn = i === at, hidden = down.has(g.id), kind = `${hidden}|${w}`;
        if (b.kind !== kind) { b.kind = kind; b.style.width = px(w); b.style.height = px(h); b.replaceChildren(hidden ? cardBack(w, h, 0, 3) : pieceCard(g, w, h)); b.classList.toggle("down", hidden); }
        b.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - (worn ? 11 : 0)).toFixed(1)}px) rotate(${worn ? 0 : p.rot.toFixed(1)}deg)`; b.style.zIndex = worn ? p.z + 1 : p.z;
        b.classList.toggle("worn", worn); b.tabIndex = i === stop ? 0 : -1; hidden ? b.removeAttribute("aria-pressed") : b.setAttribute("aria-pressed", worn);
        b.setAttribute("aria-label", hidden ? "Something new. Turn it over." : `${g.name}. ${g.line}`);
      });
    };
    box.onkeydown = (e) => { const i = cards.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cards.length - 1 }[e.key]; if (i < 0 || to === undefined) return; e.preventDefault(); cards[Math.max(0, Math.min(cards.length - 1, to))].focus(); };
    box.append(...cards); hands.push({ slot, lay }); lay(); return box;
  }
  const settle = () => { for (const h of hands) h.lay(); for (const b of was.querySelectorAll(".w-me")) b.setAttribute("aria-pressed", my.same(look, b.worn)); newest.setAttribute("aria-pressed", my.same(look, my.usual())); };
  function choose(slot, g, touched) { const before = look[slot]?.id; my.wear(slot, g?.id ?? null); look = my.lookOf(); chosen = touched; if (before !== look[slot]?.id) { play("land"); dress(true, slot); settle(); } g ? tell(g, true) : say(touched.name, "Taken off."); }
  async function turn(g, b) {
    if (b.busy) return; b.busy = true; play("lift");
    const half = (from, to, ease) => b.firstChild.animate([{ transform: `perspective(600px) rotateY(${from}deg)` }, { transform: `perspective(600px) rotateY(${to}deg)` }], { duration: 150, easing: ease, fill: "forwards" }).finished;
    if (motion.on) await half(0, 90, "ease-in"); if (!b.isConnected) return;
    my.turnPiece(g); look = my.lookOf(); downs.delete(g.id); chosen = g; dress(true); settle(); tell(g, false); play("land", 2); play("gold", 2); b.focus({ preventScroll: true });
    if (motion.on) half(-90, 0, "ease-out").catch(() => {});
  }

  // ---------- As you were ----------
  const newest = el("button", { type: "button", className: "line", textContent: "Newest", data: { do: "newest" }, onclick: () => all(null, "Newest", "Everything you won last.") });
  const was = el("div", { className: "w-was", hidden: !past.length }, el("h2", { textContent: "As you were" }), newest);
  function all(worn, title, text) { my.wearAll(worn); look = my.lookOf(); chosen = null; play("land", 2); dress(true); settle(); say(title, text); }
  const meH = 96, meW = 54;
  for (const o of past) {
    const b = el("button", { type: "button", className: "w-me", css: { width: px(meW + 8), height: px(meH + 8) }, aria: { label: `As you were: ${o.name}` }, onclick: () => all(o.worn, o.name, "As you were.") }); b.worn = o.worn;
    b.onpointerenter = b.onfocus = () => say(o.name, "As you were."); b.onpointerleave = b.onblur = rest; was.append(b); art.soon(() => b.isConnected && b.replaceChildren(art.figure(o.worn, meW, meH)));
  }

  const all10 = my.slots(), downs = all10[0].down, part = (names) => names.map((s) => hand(all10.find((x) => x.slot === s)));
  const left = el("div", { className: "w-hands" }, ...part(LEFT)), right = el("div", { className: "w-hands" }, ...part(RIGHT)), about = el("div", { className: "w-about" }, card, says), mid = el("div", { className: "w-middle", css: { width: px(middle) } }, doll, about);
  const node = low ? el("div", { className: `w-gear low${thin ? " thin" : ""}` }, mid, el("div", { className: "w-rest" }, el("div", { className: "w-both" }, left, right), was)) : el("div", { className: `w-gear${wide ? " wide" : ""}` }, el("div", { className: "w-row" }, left, mid, right), was);
  dress(false); settle(); rest();
  if (entering && motion.on) {
    doll.animate([{ transform: "translateY(-16px) scale(1.03)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" });
    [...left.children, ...right.children].forEach((s, i) => s.animate([{ transform: `translateX(${i < 5 ? 46 : -46}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 230, delay: 24 * (i % 5), easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }));
  }
  wake(); return { node };
}
