// Rules every world shares: sorting, grouping, the Eisenhower matrix, tiers, roadmaps, role and rank.
// No drawing here, so the winner can take this file into the app as it is.

/** The first tag is the group. Each group is one roadmap. */
export const group = (q) => q.tags[0] ?? "other";

export const SIZES = { 1: "Easy", 2: "Medium", 3: "Hard" };

function finishedText(iso) {
  if (iso === isoDay(0)) return "Finished today";
  if (iso === isoDay(-1)) return "Finished yesterday";
  const d = new Date(`${iso}T00:00`), sameYear = d.getFullYear() === new Date().getFullYear();
  return `Finished ${d.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(sameYear ? {} : { year: "numeric" }) })}`;
}

export function dayText(q) {
  const d = q.days_left;
  if (q.finished_on) return finishedText(q.finished_on);
  if (d === null) return "Any day";
  if (d < 0) return d === -1 ? "From yesterday" : `From ${-d} days ago`;
  return d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;
}

/** Everything that can still be done, in the backend's best order. */
export const openQuests = (board) => [...board.mission, ...board.later].sort(ORDER.best);

// ---------- Sorting ----------

const due = (q) => q.days_left !== null && q.days_left <= 0;
const day = (q) => q.days_left ?? Infinity;
const by = (...keys) => (a, b) => {
  for (const key of keys) {
    const x = key(a), y = key(b);
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};
const down = (key) => (q) => -key(q);

const ORDER = {
  best: by((q) => !due(q), down((q) => q.importance), down((q) => q.urgency), down((q) => q.difficulty)),
  day: by(day, down((q) => q.importance)),
  importance: by(down((q) => q.importance), day),
  quick: by((q) => q.difficulty, down((q) => q.importance)),
  xp: by(down((q) => q.reward_xp), down((q) => q.importance)),
  newest: (a, b) => b.created_at.localeCompare(a.created_at),
  name: (a, b) => a.name.localeCompare(b.name),
};

/** Shown in this order in a sort menu. "best" is what the old app called Magical Sorting. */
export const SORTS = {
  best: "Best order",
  day: "Day",
  importance: "Importance",
  quick: "Quickest first",
  xp: "Most XP",
  newest: "Newest",
  name: "Name",
};

export const sortBy = (quests, sort = "best") => [...quests].sort(ORDER[sort]);

// ---------- Grouping ----------

export const GROUPS = { none: "No groups", roadmap: "Roadmap", day: "Day", size: "Size", tier: "Tier" };

function dayGroup(q) {
  const d = q.days_left;
  if (d === null) return [4, "Any day"];
  if (d <= 0) return [0, "Today"];
  if (d === 1) return [1, "Tomorrow"];
  return d <= 7 ? [2, "In the next 7 days"] : [3, "Further away"];
}

/** Returns [{ key, title, quests }]. Quests keep the order they come in, so sort first. */
export function groupBy(quests, how = "none") {
  if (how === "none") return [{ key: "all", title: "", quests }];
  const place = {
    roadmap: (q) => [group(q), group(q)],
    day: dayGroup,
    size: (q) => [q.difficulty, SIZES[q.difficulty]],
    tier: (q) => [Object.keys(TIERS).indexOf(tier(q)), tier(q)],
  }[how];
  const groups = new Map();
  for (const q of quests) {
    const [key, title] = place(q);
    if (!groups.has(key)) groups.set(key, { key, title, quests: [] });
    groups.get(key).quests.push(q);
  }
  const list = [...groups.values()];
  return how === "roadmap" ? list : list.sort((a, b) => a.key - b.key);
}

// ---------- Tiers ----------

/** `from` is the lowest importance in the tier. `set` is what a quest gets when it's moved there. */
export const TIERS = {
  S: { from: 85, set: 90 },
  A: { from: 70, set: 75 },
  B: { from: 50, set: 55 },
  C: { from: 30, set: 35 },
  D: { from: 0, set: 15 },
};

export const tier = (q) => Object.keys(TIERS).find((t) => q.importance >= TIERS[t].from);

/** What to send to `edit_quest`, or null when nothing changes. */
export const toTier = (q, t) => (tier(q) === t ? null : { importance: TIERS[t].set });

// ---------- Eisenhower matrix ----------

const IMPORTANT = TIERS.A.from; // tiers S and A
const URGENT_DAYS = 2; // today, tomorrow or the day after

export const isImportant = (q) => q.importance >= IMPORTANT;
export const isUrgent = (q) => q.days_left !== null && q.days_left <= URGENT_DAYS;

export const QUADRANTS = {
  do: { title: "Do it now", important: true, urgent: true },
  plan: { title: "Plan a day for it", important: true, urgent: false },
  quick: { title: "Do it quickly, or hand it over", important: false, urgent: true },
  wait: { title: "Let it wait", important: false, urgent: false },
};

export const quadrant = (q) =>
  Object.keys(QUADRANTS).find((k) => QUADRANTS[k].important === isImportant(q) && QUADRANTS[k].urgent === isUrgent(q));

/** For worlds that place quests freely: both 0 to 100, right is more urgent, up is more important. */
export const matrixPoint = (q) => ({ urgent: q.urgency, important: q.importance });

export function isoDay(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toLocaleDateString("sv"); // 2027-01-31, in local time
}

/** Changes only what has to change. Moving to urgent sets the day to today, and away from it to next week. */
export function toQuadrant(q, key) {
  const to = QUADRANTS[key], changes = {};
  if (to.important !== isImportant(q)) changes.importance = to.important ? 80 : 45;
  if (to.urgent !== isUrgent(q)) changes.deadline = isoDay(to.urgent ? 0 : 7);
  return Object.keys(changes).length ? changes : null;
}

// ---------- Roadmaps ----------

/**
 * One roadmap per group: finished steps first (oldest first), then open ones by day.
 * `next` is the step to take now. `side` quests have no group.
 */
export function roadmaps(board) {
  const roads = new Map();
  const road = (q) => {
    const key = group(q);
    if (!roads.has(key)) roads.set(key, { key, done: [], open: [], next: null });
    return roads.get(key);
  };
  for (const q of [...board.done].reverse()) road(q).done.push(q);
  for (const q of sortBy(openQuests(board), "day")) road(q).open.push(q);
  return [...roads.values()]
    .map((r) => ({ ...r, next: r.open[0] ?? null, steps: [...r.done, ...r.open] }))
    .sort((a, b) => b.steps.length - a.steps.length);
}

// ---------- Role and rank ----------

/** One skill per group. A group that isn't here still works: it just has no role of its own. */
export const ROLES = {
  leetcode: { name: "Duelist", line: "Wins short, hard fights by practising the same move." },
  ai: { name: "Summoner", line: "Trains strange minds, then checks what they learned." },
  "read-code": { name: "Loremaster", line: "Reads old spellbooks until they make sense." },
  chinese: { name: "Envoy", line: "Learns the language before crossing the border." },
  job: { name: "Pathfinder", line: "Knocks on gates, and maps the ones that open." },
  build: { name: "Smith", line: "Makes things that didn't exist last week." },
};

/** Two strong skills make a mixed role. Keys are the two groups in alphabetical order. */
export const MIXED_ROLES = {
  "ai+build": { name: "Golem Maker", line: "Builds it first, then teaches it to think." },
  "ai+chinese": { name: "Oracle", line: "Asks good questions in two languages." },
  "ai+job": { name: "Court Mage", line: "Shows new magic to people who can hire." },
  "ai+leetcode": { name: "Spellblade", line: "Quick in small fights, patient with big spells." },
  "ai+read-code": { name: "Rune Reader", line: "Looks inside the spell before trusting it." },
  "build+chinese": { name: "Bridge Builder", line: "Makes things both sides can use." },
  "build+job": { name: "Guild Smith", line: "Lets the work on the table speak first." },
  "build+leetcode": { name: "Weaponsmith", line: "Makes the blade, then tests it alone." },
  "build+read-code": { name: "Restorer", line: "Takes old machines apart, and returns them better." },
  "chinese+job": { name: "Ambassador", line: "Gets through doors in two languages." },
  "chinese+leetcode": { name: "Wandering Blade", line: "Trains at every inn, and can ask the way." },
  "chinese+read-code": { name: "Codebreaker", line: "Reads two strange scripts until neither is strange." },
  "job+leetcode": { name: "Champion", line: "Trains for the one fight people will watch." },
  "job+read-code": { name: "Scout", line: "Studies the castle before knocking." },
  "leetcode+read-code": { name: "Tactician", line: "Studies old battles before fighting new ones." },
};

/** Rank follows level, so it never drops because of a quiet week. */
export const RANKS = [[1, "E"], [5, "D"], [10, "C"], [20, "B"], [35, "A"], [55, "S"]];
export const rank = (level) => RANKS.findLast(([from]) => level >= from)[1];
/** { name, level } of the rank that comes after, or null at the top. */
export function nextRank(level) {
  const next = RANKS.find(([from]) => from > level);
  return next ? { name: next[1], level: next[0] } : null;
}

/** `skills` comes from the board: [{ group, finished, xp }]. The role is earned, so with no finished quests there isn't one yet. */
export function role(skills) {
  const known = skills.filter((s) => s.finished > 0 && ROLES[s.group]).sort((a, b) => b.xp - a.xp);
  if (!known.length) return { name: "Wanderer", line: "The road decides. Finish a quest to find your role.", from: [] };
  const [first, second] = known;
  // Mixed only when the second skill is a real one: 3 finished quests, and at least 60% of the first one's XP.
  if (second && second.finished >= 3 && second.xp >= first.xp * 0.6) {
    const from = [first.group, second.group];
    return { ...MIXED_ROLES[[...from].sort().join("+")], from };
  }
  return { ...ROLES[first.group], from: [first.group] };
}
