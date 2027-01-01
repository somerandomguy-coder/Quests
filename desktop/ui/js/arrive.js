// How things arrive on the table: you (the first start), and quests from an AI, by file or pasted.
import { invoke } from "../shared/backend.js";
import * as Q from "../shared/quests.js";
import { motion } from "../shared/motion.js";
import { el, small, arcanum, arcanumName, cardBack, textHeight, px, ready } from "./card.js";
import { rarity } from "./plates.js";
import { foil, wake, metalReady } from "./foil.js";
import { isDragging } from "./move.js";
import { board, ui, update, tell } from "./app.js";
const $ = (s) => document.querySelector(s);
const many = (n) => `${n} new ${n === 1 ? "quest" : "quests"}.`;

// ---------- The first start: one card, one question ----------
let typed = "", shown = false;
export function start(main) {
  const k = ui.k, H = innerHeight - 40, w = Math.min(330 * k, innerWidth - 32), h = Math.min(590 * k, H), inset = 13;
  const name = el("input", { id: "my-name", autocomplete: "off", required: true, value: typed, oninput: () => (typed = name.value) }), problem = el("p", { className: "problem" }); problem.setAttribute("role", "alert");
  const panel = el("div", { className: "panel" }, el("p", { className: "line-of", textContent: arcanumName(0)[1] }), el("h1", {}, el("label", { htmlFor: name.id, textContent: "What's your name?" })), el("div", { className: "field" }, name), problem, el("button", { type: "submit", className: "main", textContent: "Start" }));
  const card = el("form", { className: "card big", noValidate: true, data: { rarity: "S", metal: 3 }, css: { width: px(w), height: px(h) } }, el("span", { className: "stock" }), panel);
  card.onsubmit = async (e) => { e.preventDefault(); problem.textContent = "";
    try { await invoke("start", { name: name.value }); location.hash = "today"; await update(); await checkFolder(); } catch (p) { problem.textContent = String(p?.message ?? p); name.focus(); } };
  main.replaceChildren(el("div", { className: "slot" }, card));
  const art = { x: inset, y: inset, w: w - inset * 2, h: h - inset * 2 - panel.offsetHeight }, c = el("canvas", { className: "foil" });
  if (art.h > 90) { const aw = Math.min((art.h - 28) / 1.75, art.w * 0.7), fool = arcanum(0, { w: aw, how: "print" }); Object.assign(fool.style, { position: "absolute", left: px((w - aw) / 2), top: px(inset + (art.h - aw * 1.75) / 2) }); card.insertBefore(fool, panel); }
  card.insertBefore(c, card.children[1]); foil(c, { plate: rarity("S", 3, w, h, art, inset), w, h, seed: 4 }); name.focus({ preventScroll: true });
  if (shown) return;
  // Never an empty frame: the card comes when the picture and the gold are there. What's typed before that isn't lost.
  card.style.opacity = 0; const show = () => { if (shown) return; shown = true; const now = main.querySelector(".card"); if (!now) return; now.style.opacity = ""; if (motion.on) now.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" }); wake(); };
  Promise.all([metalReady, ready(0)]).then(() => requestAnimationFrame(() => requestAnimationFrame(show)), show); setTimeout(show, 6000);
}

// ---------- The folder where an AI saves its files ----------
let last = "", busy = false;
/** Runs when the app opens, when its window gets focus, and every minute. Draws only if something changed. */
export async function checkFolder() {
  if (!board.player || busy) return;
  if (isDragging() || ui.landing.size) return setTimeout(checkFolder, 1500);
  busy = true;
  try {
    const r = await invoke("check_folder").catch((p) => ({ added: 0, problems: /^No command/.test(p) ? [] : [String(p?.message ?? p)] })), text = (r?.problems ?? []).join("\n");
    await update();
    if (r?.added || (text && text !== last)) tell([r.added ? many(r.added) : "", text].filter(Boolean).join("\n"), !!text, text ? "" : `${r.added} new`);
    last = text;
  } finally { busy = false; }
}
export function watchFolder() { checkFolder(); addEventListener("focus", checkFolder); setInterval(checkFolder, 60_000); }

// ---------- Asking an AI ----------
/** What's in a pasted answer, only to show it. The app itself reads it again, properly, when it's added. */
function glance(text) {
  return text.split(/^---\s*$/m).flatMap((block, i) => {
    const line = (key) => block.match(new RegExp(`^\\s*-\\s*${key}:\\s*(.+)$`, "im"))?.[1].trim(), name = block.match(/^\s*#\s*QUEST:\s*(.+)$/im)?.[1].trim(); if (!name) return [];
    const day = /^\d{4}-\d\d-\d\d$/.test(line("Deadline") ?? "") ? line("Deadline") : null, worth = parseInt(line("Important Level") ?? "50", 10);
    return [{ id: `seen${i}`, name, description: "", difficulty: Math.min(3, Math.max(1, parseInt(line("Difficulty") ?? "1", 10) || 1)), importance: Number.isNaN(worth) ? 50 : worth, deadline: day, days_left: day ? Math.round((new Date(`${day}T00:00`) - new Date(`${Q.isoDay(0)}T00:00`)) / 864e5) : null, tags: (line("Tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean), finished_on: null }];
  });
}
/** The quests in the answer, laid out beside the paper. Nothing yet: three cards, face down. */
function lay(spot, list) {
  const W = 320, H = 520, cw = 154, cols = [0, 1].map((n) => ({ y: 0, x: n * (W - cw) })), put = (card, x, y, rot = 0) => { const s = el("div", { className: "slot", css: { left: px(x), top: px(y) } }, card); if (rot) s.style.transform = `rotate(${rot}deg)`; return s; };
  if (!list.length) return spot.replaceChildren(...[1, 2, 3].map((m, i) => put(cardBack(170, 298, (i - 1) * 9, m), (W - 170) / 2 + (i - 1) * 46, (H - 298) / 2 + Math.abs(i - 1) * 10, (i - 1) * 9)));
  const out = []; let shown = 0;
  for (const q of list) { const c = cols[0].y <= cols[1].y ? cols[0] : cols[1], t = textHeight(q.name, cw, 3); if (c.y + t + 60 > H) break; const card = small(q, { w: cw, h: Math.min(t + 74, H - c.y), lines: 3, tag: "div" }); delete card.dataset.quest; out.push(put(card, c.x, c.y)); c.y += t + 2; shown++; }
  if (shown < list.length) out.push(el("p", { className: "rest", textContent: `and ${list.length - shown} more` }));
  spot.replaceChildren(...out);
}
export function openAsk() {
  const d = $("#ask"), spot = el("div", { className: "preview answer", aria: { hidden: "true" } });
  const copy = el("button", { type: "button", className: "main", textContent: "Copy the instructions" }), folder = el("button", { type: "button", className: "plain", textContent: "Open the quest folder" });
  const add = el("button", { type: "submit", textContent: "Add these quests" }), problem = el("p", { className: "problem" }), count = el("p", { className: "count" }); problem.setAttribute("role", "alert"); count.setAttribute("role", "status");
  const answer = el("textarea", { id: "ask-answer", rows: 7, spellcheck: false, placeholder: "# QUEST: ..." });
  const trouble = (p) => { problem.textContent = String(p?.message ?? p); };
  copy.onclick = async () => { problem.textContent = ""; try { await navigator.clipboard.writeText(await invoke("instructions")); copy.textContent = "Copied"; setTimeout(() => (copy.textContent = "Copy the instructions"), 2000); } catch { trouble("Copying didn't work. Click the button once more."); } };
  folder.onclick = () => invoke("open_folder").catch(trouble);
  const look = () => { const list = glance(answer.value), of = (n) => list.filter((q) => q.difficulty === n).length; lay(spot, list); wake(); problem.textContent = ""; copy.className = answer.value.trim() ? "outline" : "main"; add.className = answer.value.trim() ? "main" : "outline"; // one red button: the next thing to do
    count.textContent = list.length ? `${list.length} ${list.length === 1 ? "quest" : "quests"}: ${[[1, "easy"], [2, "medium"], [3, "hard"]].filter(([n]) => of(n)).map(([n, t]) => `${of(n)} ${t}`).join(", ")}.` : answer.value.trim() ? "No quests in this yet. Each one starts with # QUEST:" : ""; };
  answer.oninput = look;
  const f = el("form", { method: "dialog", noValidate: true }, el("h2", { id: "ask-title", textContent: "Get quests from an AI" }),
    el("p", { textContent: "Copy the instructions into any chat that knows your plans. If that AI can save files, its quests appear here by themselves. If not, paste its answer below." }),
    el("div", { className: "send" }, copy, folder), el("div", { className: "field" }, el("label", { htmlFor: answer.id, textContent: "The AI's answer" }), answer, count, problem),
    el("div", { className: "send" }, add, el("button", { type: "button", className: "plain", textContent: "Close", onclick: () => d.close() })));
  f.onsubmit = async (e) => { e.preventDefault(); problem.textContent = "";
    try {
      const r = await invoke("import_text", { file: `pasted ${new Date().toLocaleDateString("sv")}`, contents: answer.value });
      if (!r.added) throw r.problems.join("\n") || (r.already_here ? "Those quests are already here." : "Paste the AI's answer first.");
      d.close(); await update(); tell([many(r.added), ...r.problems].join("\n"), r.problems.length > 0, r.problems.length ? "" : `${r.added} new`);
    } catch (p) { trouble(p); answer.focus(); } };
  d.replaceChildren(el("div", { className: "desk" }, spot, f)); d.showModal(); look(); copy.focus();
}
