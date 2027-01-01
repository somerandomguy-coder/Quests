// One suit per group, drawn as pen lines. Each part is [kind, path]:
// o = outline filled with paper, r = outline filled with red, k = solid ink, h = thin shading, l = bold line.
const NS = "http://www.w3.org/2000/svg";
const c = (x, y, r) => `M${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
const rows = (from, to, step, line) => { let d = ""; for (let y = from, i = 0; y <= to; y += step, i++) d += line(y, i); return d; };

const LONG = { // stands upright, 170 high, centred on 0,0
  key: [
    ["o", `${c(0, -61, 17)}${c(0, -61, 8)}`], ["o", `${c(-19, -36, 15)}${c(-19, -36, 7)}`], ["o", `${c(19, -36, 15)}${c(19, -36, 7)}`],
    ["r", c(0, -42, 7.5)], ["h", rows(-72, -50, 4, (y) => `M12,${y}l4,1`) + rows(-46, -26, 4, (y) => `M28,${y}l5,1M-10,${y + 2}l4,1`)],
    ["o", "M-6,-20H6V80Q0,86 -6,80Z"], ["o", "M-11,-26H11V-17H-11Z"], ["o", "M-9,-10H9V-4H-9Z"],
    ["o", "M6,38H31V50H23V56H31V72H19V66H14V72H6Z"], ["h", rows(0, 76, 4.5, (y, i) => `M1,${y}l4.6,1`) + "M9,43H27M9,47H18M9,60H20M22,67H28"],
  ],
  arrow: [
    ["o", "M-3.4,-54H3.4V58H-3.4Z"], ["o", "M0,-86L17,-46Q8,-52 0,-52Q-8,-52 -17,-46Z"], ["h", "M0,-80V-54M4,-72l3,12M4,-64l5,10M8,-62l5,11M4,-57l2,4"],
    ["r", "M-3.4,34L-18,46V82L-3.4,68Z"], ["r", "M3.4,34L18,46V82L3.4,68Z"], ["h", rows(44, 72, 5, (y) => `M5,${y}l11,9`)],
    ["l", "M-6,28H6M-6,24H6M-6,-46H6M-6,-42H6"], ["k", "M-3,66H3V80L0,86L-3,80Z"], ["h", rows(-36, 18, 5, (y) => `M0,${y}l3,1`)],
  ],
  hammer: [
    ["o", "M-6,-40H6L8.5,80Q0,86 -8.5,80Z"], ["o", "M-36,-76H-20L-14,-72H10Q30,-72 40,-50Q24,-54 10,-44H-14L-20,-40H-36Z"],
    ["h", rows(-70, -46, 4, (y) => `M-31,${y}h7`) + "M-10,-50H8M-10,-54H14M-8,-58H22M14,-62L30,-56M-2,-62H8"],
    ["k", "M-7,-80H7V-72H-7Z"], ["r", "M-8,34H8L8.6,58H-8.6Z"], ["h", rows(-34, 28, 5, (y) => `M1,${y}l5,1`) + rows(62, 78, 4, (y) => `M1,${y}l6,1`) + "M-7,42H7M-7,50H7"],
  ],
  brush: [
    ["l", "M0,-74Q-13,-88 0,-90Q13,-88 0,-74"], ["r", "M-4,-78H4V-70H-4Z"], ["o", "M-6,-70H6V26H-6Z"], ["l", "M-7.5,-40H7.5M-7.5,-36H7.5M-7.5,-2H7.5M-7.5,2H7.5"],
    ["h", rows(-66, 20, 4.5, (y) => `M1.5,${y}l4,1`)], ["r", "M-8,24H8L10,36H-10Z"],
    ["o", "M-10,36H10Q17,54 9,68Q3,76 0,88Q-3,76 -9,68Q-17,54 -10,36Z"], ["k", "M12,60Q10,68 5,73Q2,79 0,88Q-3,76 -9,68Q-13,61 -12.4,55Q0,68 12,60Z"], ["h", "M-6,40Q-9,50 -7,58M0,40V60M6,40Q9,50 7,58M-3,40Q-4,50 -3,60M3,40Q4,50 3,59"],
  ],
};
const WIDE = { // about 120 wide and 110 high
  flask: [
    ["o", "M-11,-62H11V-20Q42,-8 42,24Q42,60 0,60Q-42,60 -42,24Q-42,-8 -11,-20Z"], ["o", "M-15,-68H15V-59H-15Z"],
    ["l", "M-39,12Q-20,18 0,12T39,12"], ["r", "M0,-10Q17,10 14,26Q12,40 0,40Q-12,40 -14,26Q-16,16 -8,8Q-7,16 -3,17Q-6,2 0,-10Z"], ["k", "M0,22Q6,29 4,35Q0,40 -4,35Q-6,29 0,22Z"],
    ["h", rows(20, 50, 5, (y) => `M${26 - Math.max(0, y - 34) * 0.7},${y}h${12 - Math.max(0, y - 34) * 0.35}`) + "M5,-54V-24M8,-54V-22M-22,30l-9,3M-21,38l-7,5M22,2l5,-5M-22,2l-5,-5M-24,46Q-14,54 0,54"],
  ],
  book: [
    ["k", "M-66,-34L-60,44Q-28,36 0,48Q28,36 60,44L66,-34Z"], ["o", "M0,-30Q-26,-50 -58,-38L-54,36Q-26,28 0,42Z"], ["o", "M0,-30Q26,-50 58,-38L54,36Q26,28 0,42Z"],
    ["h", rows(-24, 22, 8, (y) => `M-49,${y - 2}Q-28,${y - 9} -8,${y + 5}M9,${y + 5}Q28,${y - 9} ${y > 10 ? 34 : 49},${y - 2}`) + rows(-22, 36, 5, (y) => `M1,${y}l5,-2`)],
    ["r", "M-4,-32H4V52L0,46L-4,52Z"],
  ],
  cup: [
    ["l", "M36,-10Q62,-14 58,10Q54,32 26,30"], ["o", "M-40,-20H40Q40,26 14,38H-14Q-40,26 -40,-20Z"], ["o", "M-40,-20Q-40,-29 0,-29Q40,-29 40,-20Q40,-11 0,-11Q-40,-11 -40,-20Z"], ["k", "M-31,-20Q-31,-25 0,-25Q31,-25 31,-20Q31,-15 0,-15Q-31,-15 -31,-20Z"],
    ["r", "M-39,-2Q0,8 39,-2Q38,8 35,14Q0,24 -35,14Q-38,8 -39,-2Z"], ["o", "M-52,42Q-30,37 0,37Q30,37 52,42Q30,54 0,54Q-30,54 -52,42Z"],
    ["h", rows(20, 34, 4, (y) => `M${8},${y + 2}h${24 - (y - 20)}`) + "M-38,43H-10M14,48H36M4,51H24"], ["l", "M-16,-36Q-24,-46 -16,-54T-16,-72M2,-36Q-6,-46 2,-54T2,-72M20,-36Q12,-46 20,-54T20,-72"],
  ],
};
const SUIT = { leetcode: "key", job: "arrow", build: "hammer", chinese: "brush", ai: "flask", "read-code": "book", home: "cup" };
const LABEL = { leetcode: "Coding puzzles", ai: "AI", "read-code": "Reading code", chinese: "Chinese", job: "Job search", build: "Building", home: "Home", other: "No group" };
export const label = (group) => LABEL[group] ?? group.replace(/^\p{L}/u, (x) => x.toUpperCase()).replaceAll("-", " ");
/** From what somebody typed back to the tag that's stored. */
export const tagOf = (text) => { const t = text.trim(); return Object.keys(LABEL).find((k) => LABEL[k].toLowerCase() === t.toLowerCase()) ?? t.toLowerCase().replaceAll(" ", "-"); };

/** A group we've never seen gets a coin with its own rosette, always the same one for the same name. */
function coin(group) {
  let n = 7; for (const ch of group) n = (n * 31 + ch.codePointAt(0)) >>> 0;
  const petals = 5 + (n % 5), depth = 13 + ((n >> 4) % 4) * 4, dots = petals * (1 + ((n >> 7) % 2)); let rose = "", ring = "", lines = "";
  for (let i = 0; i < petals; i++) { const at = (k, r) => { const a = ((i + k) / petals) * Math.PI * 2 - Math.PI / 2; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }; rose += `${i ? "L" : "M"}${at(-0.5, 34 - depth)}Q${at(-0.42, 40)} ${at(0, 36)}Q${at(0.42, 40)} ${at(0.5, 34 - depth)}`; lines += `M${at(0, 14)}L${at(0, 30)}M${at(0.12, 16)}L${at(0.1, 27)}`; }
  for (let i = 0; i < dots; i++) { const a = (i / dots) * Math.PI * 2; ring += c(+(Math.cos(a) * 45).toFixed(1), +(Math.sin(a) * 45).toFixed(1), 2.4); }
  return [["o", c(0, 0, 54)], ["o", c(0, 0, 50)], ["k", ring], ["o", rose + "Z"], ["h", lines], ["r", c(0, 0, 9)]];
}

export function sign(group) {
  const name = SUIT[group];
  return { parts: LONG[name] ?? WIDE[name] ?? coin(group), long: !!LONG[name], wide: { flask: 92, cup: 118, book: 136, hammer: 92, key: 80, brush: 62, arrow: 70 }[name] ?? 112 };
}

const el = (tag, attributes) => { const e = document.createElementNS(NS, tag); for (const k in attributes) e.setAttribute(k, attributes[k]); return e; };
export const svg = (w, h, cls = "") => el("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: cls, "aria-hidden": "true" });

export function draw(group, transform = "", weight = 1) {
  const g = el("g", { transform, class: "sign" });
  for (const [kind, d] of sign(group).parts) g.append(el("path", { d, class: kind, "fill-rule": "evenodd", ...(weight === 1 ? {} : { "stroke-width": ({ h: 1.5, l: 4 }[kind] ?? 3.4) * weight }) }));
  return g;
}

/** Places 1, 2 or 3 signs: that's the size of the quest. Fits them in w x h, around the middle. */
export function pips(group, count, w, h, big) {
  const { long, wide } = sign(group), g = el("g", {});
  const put = (x, y, s, turn = 0) => g.append(draw(group, `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${s.toFixed(3)})`, big ? 1 : Math.min(2.4, Math.max(1, 0.42 / s))));
  if (!big) { // a row, so the number is clear at a glance
    const uw = wide, uh = long ? 184 : 142, s = Math.min(h / uh, w / (uw * 3)), step = uw * s * 1.06;
    for (let i = 0; i < count; i++) put(w / 2 + (i - (count - 1) / 2) * step, h / 2, s);
  } else if (long) {
    const s = Math.min(h / 188, w / 200);
    if (count === 1) put(w / 2, h / 2, s); else { const turn = count === 2 ? 47 : 38; put(w / 2, h / 2, s * 1.02, -turn); put(w / 2, h / 2, s * 1.02, turn); if (count === 3) put(w / 2, h / 2, s); }
  } else {
    const s = Math.min(h / (count === 3 ? 268 : 146), w / (count === 1 ? wide : wide * 2 + 14)), o = (wide / 2 + 6) * s;
    if (count === 1) put(w / 2, h / 2, s); else if (count === 2) { put(w / 2 - o, h / 2, s); put(w / 2 + o, h / 2, s); }
    else { put(w / 2, h / 2 - 62 * s, s); put(w / 2 - o, h / 2 + 62 * s, s); put(w / 2 + o, h / 2 + 62 * s, s); }
  }
  return g;
}

/** The frame says the size too: a plain line, cut corners, or a double line with pointed corners. On a small card the name starts right beside the corner, so there the corner is tighter. */
export function frame(size, x, y, w, h) {
  const little = w < 330, r = little ? Math.min(8, w * 0.048) : 14, X = x + w, Y = y + h;
  if (size === 1) return [`M${x},${y}H${X}V${Y}H${x}Z`];
  const cut = (i, q) => `M${x + i + q},${y + i}H${X - i - q}A${q},${q} 0 0 0 ${X - i},${y + i + q}V${Y - i - q}A${q},${q} 0 0 0 ${X - i - q},${Y - i}H${x + i + q}A${q},${q} 0 0 0 ${x + i},${Y - i - q}V${y + i + q}A${q},${q} 0 0 0 ${x + i + q},${y + i}Z`;
  if (size === 2) return [cut(0, r)];
  const i = little ? 3.5 : w * 0.018, p = (sx, sy, ox, oy) => `M${ox},${oy + sy * r * 1.5}L${ox + sx * r * 0.62},${oy + sy * r * 0.62}L${ox + sx * r * 1.5},${oy}`;
  return [`M${x},${y}H${X}V${Y}H${x}Z`, cut(i, r * (little ? 0.85 : 1.25)), p(1, 1, x + 1, y + 1), p(-1, 1, X - 1, y + 1), p(1, -1, x + 1, Y - 1), p(-1, -1, X - 1, Y - 1)];
}
export const path = (d, cls) => el("path", { d, class: cls });

export const ARCANA = [
  ["The Fool", "Set off before you feel ready."], ["The Magician", "Lay out the tools you have."], ["The High Priestess", "Be quiet and read."], ["The Empress", "Let it grow."],
  ["The Emperor", "Set the rules."], ["The Hierophant", "Learn from a teacher."], ["The Lovers", "Choose, and mean it."], ["The Chariot", "Push forward."], ["Strength", "Steady beats loud."],
  ["The Hermit", "Work alone for a while."], ["Wheel of Fortune", "Luck turns. Adjust."], ["Justice", "Check the work honestly."], ["The Hanged Man", "Stuck? Look at it upside down."], ["Death", "End something."],
  ["Temperance", "Mix the parts until they balance."], ["The Devil", "Name the habit that holds you."], ["The Tower", "It broke. Now you know where."], ["The Star", "Rest and refill."], ["The Moon", "Keep going without a clear view."],
  ["The Sun", "It works. Show people."], ["Judgement", "Look back and answer for it."], ["The World", "Finished. Pick the next road."],
];
export const roman = (n) => { if (!n) return "0"; let s = ""; for (const [v, t] of [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { s += t; n -= v; } return s; };
