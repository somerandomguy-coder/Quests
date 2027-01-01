// SPOILERS. Nam, please close this file.
//
// The titles: one large seal to look at, and below it everything that was won, what's within reach, and what's still under wax.
import { motion } from "../../shared/motion.js";
import { el, px } from "../card.js";
import { wake, quietly } from "../foil.js";
import { play } from "../sound.js";
import { closedSeals } from "../legend/data.js";
import { metalSeal, paperSeal, waxSeal, prepareSeal } from "./seal.js";
import * as my from "./state.js";

const MONTHS = "January February March April May June July August September October November December".split(" ");
const dayOf = (iso) => { if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return `Won on ${d} ${MONTHS[m - 1]}${y === new Date().getFullYear() ? "" : ` ${y}`}.`; };
const far = (t) => (t.level ? `Level ${t.have} of ${t.need}` : `${t.have.toLocaleString("en")} of ${t.need.toLocaleString("en")}`);
const ribbon = () => el("i", { className: "w-ribbon" });

export function titlesRoom({ W, H, entering }) {
  const beside = W >= 1300 || (H < 600 && W >= 800), small = W < 800, D = small ? 104 : H < 600 ? 150 : beside ? 250 : 200, sheetW = Math.round(beside ? Math.min(W - (H < 600 ? 300 : 440) - 40, 860) : Math.min(W - 28, 860));
  const inRow = sheetW >= 620 ? 5 : sheetW >= 500 ? 4 : 3, d = sheetW >= 700 ? 72 : 64;
  const down = new Set(my.fresh().map((t) => t.id)), all = my.won(), open = my.ahead(); let busy = false;
  let shown = all.findLast((t) => down.has(t.id)) ?? my.titleOf() ?? all.at(-1) ?? open[0];

  // ---------- The one to look at ----------
  const stand = el("div", { className: "w-stand", css: { width: px(D), height: px(D), marginBottom: px(beside ? Math.round(D * 0.1) : 0) } }), name = el("h1"), line = el("p", { className: "w-line" }), day = el("p", { className: "w-day" }), act = el("button", { type: "button", data: { do: "wear-title" } });
  const words = el("div", { className: "w-words", aria: { live: "polite" } }, name, line, day), one = el("section", { className: "w-one" }, stand, el("div", { className: "w-beside" }, words, act));
  let large = null;
  function show(t) {
    shown = t; const won = all.includes(t), hidden = down.has(t.id), worn = my.titleOf()?.id === t.id;
    if (stand.now !== `${t.id}${hidden}`) { stand.now = `${t.id}${hidden}`; stand.replaceChildren((large = won ? metalSeal(t, D, hidden) : paperSeal(t, D, t.have / t.need))); stand.classList.toggle("paper", !won); wake(); }
    stand.querySelector(".w-ribbon")?.remove(); if (worn) stand.prepend(ribbon());
    name.textContent = hidden ? (down.size > 1 ? "New seals" : "A new seal") : t.name; line.textContent = hidden ? "Pressed for you. It lies on its face." : won ? t.line : t.how; day.textContent = hidden ? "" : won ? dayOf(t.day) : `${far(t)}.`;
    act.hidden = !won; act.className = hidden ? "main" : "line"; act.textContent = hidden ? "Turn it over" : worn ? "Take it off" : "Wear it"; act.onclick = () => (hidden ? turn(t) : wear(t));
  }
  function wear(t) { const on = my.titleOf()?.id === t.id; my.wearTitle(on ? null : t.id); play("land"); show(t); mark(); }

  // ---------- The sheet ----------
  const spots = new Map();
  function item(t, state) {
    const b = el("button", { type: "button", className: `w-item ${state}`, data: { do: "seal", id: t.id } }), label = el("b"), low = el("span", { className: "w-low" }); spots.set(t.id, b);
    b.paint = () => {
      const hidden = down.has(t.id), worn = my.titleOf()?.id === t.id;
      if (!b.seal) { b.seal = state === "open" ? paperSeal(t, d, t.have / t.need) : metalSeal(t, d, hidden); b.append(el("span", { className: "w-hold" }, b.seal), el("span", { className: "w-text" }, label, low)); }
      b.querySelector(".w-ribbon")?.remove(); if (worn) b.firstChild.prepend(ribbon());
      if (hidden) delete b.dataset.id; else b.dataset.id = t.id;
      label.textContent = hidden ? "" : t.name; low.textContent = state === "open" ? far(t) : worn ? "Worn" : ""; b.classList.toggle("worn", worn);
      b.setAttribute("aria-label", hidden ? "A new seal. Turn it over." : state === "open" ? `${t.name}. ${t.how} ${far(t)}.` : `${t.name}. ${t.line} ${dayOf(t.day)}`.trim()); if (state !== "open" && !hidden) b.setAttribute("aria-pressed", worn); else b.removeAttribute("aria-pressed");
    };
    b.onclick = () => (down.has(t.id) ? turn(t) : state === "open" ? show(t) : wear(t));
    b.paint(); return b;
  }
  const mark = () => { for (const b of spots.values()) b.paint(); };
  /** Turns one over, and all others follow. What can be seen is what moves: the large one and its small twin. */
  async function turn(t) {
    if (busy) return; busy = true; const order = [t, ...all.filter((x) => down.has(x.id) && x !== t)], turning = [], held = document.activeElement;
    if (shown !== t) show(t); const old = large; my.turnTitles(); if (held === act) words.tabIndex = -1, words.focus({ preventScroll: true }); act.hidden = true;
    order.forEach((x, i) => { const b = spots.get(x.id); turning.push(b.seal.turn(i * 120).then(() => { down.delete(x.id); b.paint(); })); });
    await old.turn(); down.delete(t.id); stand.now = `${t.id}false`; show(t); if (document.activeElement === words) act.focus({ preventScroll: true });
    await Promise.all(turning); busy = false; mark();
  }
  const group = (title, cls, items, close = 0) => {
    if (!items.length && !close) return null;
    const grid = el("div", { className: "w-grid", css: { gridTemplateColumns: `repeat(${inRow}, minmax(0, 1fr))` }, aria: { label: title } }, ...items); grid.setAttribute("role", items.length ? "toolbar" : "group");
    items.forEach((b, i) => (b.tabIndex = i ? -1 : 0));
    grid.onkeydown = (e) => { const i = items.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + inRow, ArrowUp: i - inRow, Home: 0, End: items.length - 1 }[e.key]; if (i < 0 || to === undefined || !items[to]) return; e.preventDefault(); for (const b of items) b.tabIndex = -1; items[to].tabIndex = 0; items[to].focus(); };
    for (let i = 0; i < close; i++) { const s = el("span", { className: "w-item closed", aria: { label: "A closed seal" } }, el("span", { className: "w-hold" }, waxSeal(items.length + i, d))); s.setAttribute("role", "img"); grid.append(s); }
    return el("section", { className: cls }, el("h2", { textContent: title }), grid);
  };
  const mine = all.filter((t) => !t.hidden).reverse().map((t) => item(t, "won")), waxed = all.filter((t) => t.hidden).map((t) => item(t, "won"));
  const next = open.map((t, i) => { const b = item(t, "open"); if (i < inRow) { b.classList.add("near"); b.querySelector(".w-text").append(el("span", { className: "w-how", textContent: t.how })); } return b; });
  const sheet = el("div", { className: "w-sheet", css: { width: px(sheetW) } }, group("Won", "w-won", mine), group("Within reach", "w-open", next), group("Under wax", "w-wax", waxed, closedSeals(waxed.length, inRow)));
  show(shown);
  if (entering && motion.on) { stand.animate([{ transform: "translateY(-14px) scale(1.05)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 230, easing: "cubic-bezier(.2,.8,.3,1)" }); sheet.animate([{ transform: "translateY(26px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 230, easing: "cubic-bezier(.2,.8,.3,1)" }); }
  for (const t of my.fresh()) quietly(() => { prepareSeal(t, d); if (t === shown) prepareSeal(t, D); });
  return { node: el("div", { className: `w-titles${beside ? " beside" : ""}${small ? " small" : ""}` }, one, sheet) };
}
