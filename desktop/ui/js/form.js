// Writing and editing: the card itself is the preview. The size decides its metal, the importance how much of it there is, and the group draws its sign.
import * as Q from "../shared/quests.js";
import { el, big, px, RANK } from "./card.js";
import { label, tagOf } from "./signs.js";
import { act, board, ui, largeScale, putAway } from "./app.js";
import { wake } from "./foil.js";
import { dealNext } from "./move.js";
const $ = (s) => document.querySelector(s);
const WORTH = { S: "Matters most", A: "Important", B: "Useful", C: "Nice to do", D: "Can wait" };

export function openForm(q = null) {
  const d = $("#form"), groups = [...new Set([...Object.keys(Q.ROLES), "home", ...board.skills.map((s) => s.group), ...Q.openQuests(board).map(Q.group)])].filter((g) => g !== "other");
  const f = el("form", { method: "dialog", noValidate: true });
  const field = (text, input, ...more) => el("div", { className: "field" }, el("label", { textContent: text, htmlFor: input.id }), input, ...more);
  const choice = (name, legend, options, value) => el("fieldset", { className: `choice ${name}` }, el("legend", { textContent: legend }), el("div", {}, ...options.map(([v, t, small]) => el("label", {}, el("input", { type: "radio", name, value: v, checked: v === value }), el("span", { textContent: t }), small ? el("small", { textContent: small }) : null))));
  const name = el("input", { id: "f-name", name: "name", value: q?.name ?? "", autocomplete: "off", required: true });
  const about = el("textarea", { id: "f-about", name: "description", rows: 3, value: q?.description ?? "" });
  const day = el("input", { id: "f-day", name: "deadline", type: "date", value: q?.deadline ?? "" });
  const group = el("input", { id: "f-group", name: "group", value: q && Q.group(q) !== "other" ? label(Q.group(q)) : "", autocomplete: "off" }); group.setAttribute("list", "f-groups");
  const quick = (text, n) => el("button", { type: "button", className: "chip", textContent: text, onclick: () => { day.value = n === null ? "" : Q.isoDay(n); preview(); } });
  const problem = el("p", { className: "problem", id: "f-problem" }); problem.setAttribute("role", "alert");
  const spot = el("div", { className: "preview", aria: { hidden: "true" } });
  const looks = el("span", { className: "looks" }), tiers = choice("tier", "Importance", Object.entries(WORTH).map(([v, t]) => [v, v, t]), q ? Q.tier(q) : "B"); tiers.querySelector("legend").append(looks);
  f.append(el("h2", { id: "form-title", textContent: q ? "Edit this quest" : "Write a quest" }),
    field("Name", name, problem), field("Where to start", about),
    choice("difficulty", "Size", Object.entries(Q.SIZES).map(([v, t]) => [v, t, ["Bronze, one sign", "Silver, two signs", "Gold, three signs"][v - 1]]), String(q?.difficulty ?? 1)),
    tiers,
    el("div", { className: "two" }, field("Day", day, el("div", { className: "chips" }, quick("Today", 0), quick("Tomorrow", 1), quick("Any day", null))), field("Group", group, el("datalist", { id: "f-groups" }, ...groups.map((g) => el("option", { value: label(g) }))))),
    el("div", { className: "send" }, ...[el("button", { type: "submit", className: "main", textContent: q ? "Save" : "Add to my quests" }), el("button", { type: "button", className: "plain", textContent: "Cancel", onclick: () => d.close() }), q && !board.put_away.includes(q) ? el("button", { type: "button", className: "plain far", textContent: "Put away", data: { do: "put-away" }, onclick: () => { d.close(); putAway(q.id); } }) : null].filter(Boolean)));
  const read = () => { const t = f.elements.tier.value, tags = group.value.trim() ? [tagOf(group.value), ...(q?.tags.slice(1) ?? [])] : [];
    return { name: name.value, description: about.value, difficulty: +f.elements.difficulty.value, importance: q && Q.tier(q) === t ? q.importance : Q.TIERS[t].set, deadline: day.value || null, tags }; };
  const k = Math.max(1, Math.min(largeScale(), (innerWidth - 580) / 300, (innerHeight - 40) / 480)); d.style.setProperty("--k", k); // the card beside the form, as large as there's room for
  function preview() {
    looks.textContent = `: ${RANK[f.elements.tier.value].toLowerCase()}`;
    if (getComputedStyle(spot).display === "none") return;
    const v = read(), left = v.deadline ? Math.round((new Date(`${v.deadline}T00:00`) - new Date(`${Q.isoDay(0)}T00:00`)) / 864e5) : null;
    const c = big({ ...v, id: q?.id ?? "new", name: v.name.trim() || "Your quest", days_left: left, finished_on: null }, { w: Math.round(300 * k), h: Math.round(480 * k), tag: "div", title: "h3" });
    delete c.dataset.quest; spot.replaceChildren(el("div", { className: "slot" }, c)); c.finishPrint(); wake();
  }
  f.addEventListener("input", preview);
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!name.value.trim()) { problem.textContent = "A quest needs a name."; name.setAttribute("aria-invalid", "true"); name.setAttribute("aria-describedby", "f-problem"); return name.focus(); }
    const v = read();
    const changes = q ? Object.fromEntries(Object.entries(v).filter(([k, x]) => JSON.stringify(x) !== JSON.stringify(q[k]))) : null;
    d.close();
    if (q) { if (Object.keys(changes).length) act("edit_quest", { id: q.id, changes }, () => { ui.notice = { text: "Saved.", short: "Saved" }; }); }
    else act("add_quest", { quest: v }, (id) => { ui.notice = { text: `Added: ${v.name.trim()}`, short: "Added" }; dealNext([id]); });
  };
  d.replaceChildren(el("div", { className: "desk" }, spot, f)); d.showModal(); preview(); name.focus();
}
