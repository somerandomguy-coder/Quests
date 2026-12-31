"use strict";
const { invoke } = window.__TAURI__.core;
const $ = (s) => document.querySelector(s);

const LISTS = {
  mission: ["Mission", "The board is empty. Get quests from an AI, or write one yourself."],
  later: ["Later", "Everything fits on the mission board."],
  done: ["Finished", "Finished quests show up here."],
  put_away: ["Put away", "Quests you take off the board wait here. Nothing is deleted."],
};
const SIZES = ["Easy", "Medium", "Hard"];

let board, seen = "", list = "mission", open = null, undoId = null, noticeTimer, lastProblems = "";

function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

/** Runs a command, and shows what went wrong if it fails. */
async function run(name, args) {
  try {
    return await invoke(name, args);
  } catch (problem) {
    notice(String(problem), { stay: true });
    throw problem;
  }
}

/** Good news leaves by itself. Problems stay until they're hidden. */
function notice(message, { id = null, stay = false } = {}) {
  undoId = id;
  clearTimeout(noticeTimer);
  if (!stay) noticeTimer = setTimeout(() => ($("#notice").hidden = true), 10_000);
  $("#notice span").textContent = message;
  $("#undo").hidden = !id;
  $("#notice").hidden = false;
}

function day(q) {
  const d = q.days_left;
  if (q.finished_on) return `Finished ${q.finished_on}`;
  if (d === null || list === "put_away") return "Any day";
  if (d < 0) return `${-d} ${d === -1 ? "day" : "days"} late`;
  return d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;
}

function questRow(q) {
  const due = el("span", { textContent: day(q) });
  if (list === "mission" && q.days_left !== null && q.days_left <= 0) due.className = "now";
  const facts = el("span", { className: "facts" }, due, ` · ${SIZES[q.difficulty - 1]}${q.tags[0] ? ` · ${q.tags[0]}` : ""}`);

  const button = (textContent, className, command, args) =>
    el("button", { textContent, className, onclick: (e) => act(e.target, command, { id: q.id, ...args }) });
  const buttons = el("div", { className: "row" });
  if (list === "done") {
    if (q.can_undo) buttons.append(button("Not finished after all", "", "undo"));
  } else {
    buttons.append(button("Finish", "main", "finish"));
    buttons.append(list === "put_away" ? button("Back on the board", "", "put_away", { away: false }) : button("Put away", "", "put_away", { away: true }));
  }

  const body = el("div", { className: "body" });
  if (q.description) body.append(el("p", { textContent: q.description }));
  body.append(buttons);
  const row = el("details", { name: "quest", open: q.id === open }, el("summary", {}, el("span", { className: "name", textContent: q.name }), facts), body);
  row.dataset.id = q.id;
  row.ontoggle = () => {
    if (row.open) open = q.id;
    else if (open === q.id) open = null;
  };
  return row;
}

function drawQuests() {
  $("#lists").replaceChildren(...Object.entries(LISTS).map(([key, [title]]) => {
    const count = key === "done" ? board.finished.easy + board.finished.medium + board.finished.hard : board[key].length;
    const b = el("button", { textContent: `${title} ${count}`, onclick: () => show(key) });
    if (key === list) b.setAttribute("aria-current", "true");
    return b;
  }));
  const quests = board[list];
  $("#quests").replaceChildren(...(quests.length ? quests.map(questRow) : [el("p", { className: "empty", textContent: LISTS[list][1] })]));
}

function show(key) {
  list = key;
  open = board[key][0]?.id ?? null;
  drawQuests();
  $("#lists [aria-current]").focus();
}

function drawPlayer(levelledUp) {
  const p = board.player, knight = $("#knight"), fill = `${(p.xp / p.xp_full) * 100}%`;
  $("#level").textContent = `${p.name}, level ${p.level}`;
  $("#xp").textContent = `${p.xp_full - p.xp} XP to level ${p.level + 1}`;
  knight.setAttribute("aria-label", `A knight, ${Math.round((p.xp / p.xp_full) * 100)}% coloured in`);
  if (!levelledUp || matchMedia("(prefers-reduced-motion: reduce)").matches) return knight.style.setProperty("--fill", fill);
  // Fill to the top first, then start again from the ground.
  knight.style.setProperty("--fill", "100%");
  setTimeout(() => {
    knight.classList.add("still");
    knight.style.setProperty("--fill", "0%");
    knight.offsetWidth; // applies the jump before the movement is switched back on
    knight.classList.remove("still");
    knight.style.setProperty("--fill", fill);
  }, 1000);
}

async function refresh(levelledUp = false) {
  const fresh = await run("board");
  const text = JSON.stringify(fresh);
  if (text === seen) return;
  const wasEmpty = !board?.[list].length;
  seen = text;
  board = fresh;
  $("#hello").hidden = !!board.player;
  $("#app").hidden = !board.player;
  if (!board.player) return;
  if (wasEmpty || (open && !board[list].some((q) => q.id === open))) open = board[list][0]?.id ?? null;
  drawPlayer(levelledUp);
  drawQuests();
}

async function act(button, command, args) {
  button.disabled = true;
  try {
    const reward = await run(command, args);
    if (command === "finish") notice(`${reward.xp} XP.${reward.levelled_up ? ` You reached level ${reward.level}.` : ""}`, { id: args.id });
    else $("#notice").hidden = true;
    await refresh(reward?.levelled_up);
    // The button is gone, so give the keyboard somewhere to continue.
    ($("#quests details[open] summary") ?? $("#lists [aria-current]"))?.focus({ preventScroll: true });
  } catch {
    button.disabled = false;
  }
}

const added = (n) => `${n} new ${n === 1 ? "quest" : "quests"}.`;

async function checkFolder() {
  if (!board?.player) return;
  const { added: n, problems } = await run("check_folder");
  const text = problems.join("\n");
  if (n || (text && text !== lastProblems)) notice([n ? added(n) : "", text].filter(Boolean).join("\n"), { stay: !!text });
  lastProblems = text;
  await refresh();
}

/** Opens a dialog, and sends its form to `save`. A thrown sentence is shown inside it. */
function dialog(id, save) {
  const d = $(id), form = d.querySelector("form"), problem = d.querySelector(".problem");
  $(`#open-${d.id}`).onclick = () => { problem.textContent = ""; d.showModal(); };
  d.querySelector(".close").onclick = () => d.close();
  form.onsubmit = async (e) => {
    e.preventDefault();
    problem.textContent = "";
    try {
      const message = await save(form);
      form.reset();
      d.close();
      notice(message);
      await refresh();
    } catch (reason) {
      problem.textContent = String(reason);
    }
  };
}

dialog("#write", async (form) => {
  const f = Object.fromEntries(new FormData(form));
  await invoke("add_quest", { quest: { ...f, difficulty: +f.difficulty, importance: +f.importance, tags: f.tags.split(",") } });
  return added(1);
});

dialog("#ai", async () => {
  const today = new Date().toLocaleDateString("sv"); // 2027-01-31, in local time
  const r = await invoke("import_text", { file: `pasted ${today}`, contents: $("#pasted").value });
  if (r.added) return [added(r.added), ...r.problems].join("\n");
  throw r.problems.join("\n") || (r.already_here ? "Those quests are already here." : "Paste the AI's answer first.");
});

$("#copy").onclick = async (e) => {
  await navigator.clipboard.writeText(await run("instructions"));
  e.target.textContent = "Copied";
  setTimeout(() => (e.target.textContent = "Copy the instructions"), 2000);
};
$("#folder").onclick = () => run("open_folder");
$("#undo").onclick = (e) => act(e.target, "undo", { id: undoId }).finally(() => (e.target.disabled = false));
$("#hide-notice").onclick = () => ($("#notice").hidden = true);
$("#hello").onsubmit = async (e) => {
  e.preventDefault();
  await run("start", { name: $("#hello-name").value });
  await refresh();
  await checkFolder();
};

refresh().then(checkFolder);
addEventListener("focus", checkFolder);
setInterval(checkFolder, 60_000);
