// The back of your card: the skill wheel from the cards version. One petal per skill, one punched dot per finished quest, and an edge gilded as far as the next level.
import { dot, raised, rays } from "../plates.js";
import { sheet } from "./ink.js";
import { group } from "../../shared/quests.js";
const TAU = Math.PI * 2;
export function heroPlate(w, h, board, part) {
  const title = h - w * 0.2, cx = w / 2, cy = (title + w * 0.035) / 2, R = w * 0.332, r0 = w * 0.12, skills = board.skills, n = Math.max(1, skills.length), arc = TAU / n;
  const sizes = skills.map((s) => board.done.filter((q) => group(q) === s.group).map((q) => q.difficulty).reverse());
  // Find a spacing where the biggest skill still fits inside the wheel.
  const seats = (gap) => { const out = []; for (let r = r0 + gap * 0.95; r <= R - gap * 0.4; r += gap) { const many = Math.max(1, Math.floor((arc * 0.8 * r) / gap)); for (let i = 0; i < many; i++) out.push([r, ((i - (many - 1) / 2) * gap) / r]); } return out; };
  let gap = w * 0.044; const most = Math.max(1, ...sizes.map((s) => s.length)); while (seats(gap).length < most && gap > 2) gap *= 0.94;
  const spots = seats(gap), signs = [], s0 = n > 8 ? 0.2 : 0.27, top = Math.max(1, ...skills.map((s) => s.xp));
  const plate = sheet(`wheel${w}|${JSON.stringify(sizes)}|${part.toFixed(3)}|${skills.map((s) => s.group)}`, w, h, (g) => {
    const e = w * 0.035, p = new Path2D(), W = w - 2 * e, H = h - 2 * e, long = (W + H) * 2 * part; p.moveTo(cx, h - e); p.lineTo(e, h - e); p.lineTo(e, e); p.lineTo(w - e, e); p.lineTo(w - e, h - e); p.lineTo(cx, h - e);
    raised(g, p, 1.2); g.save(); g.setLineDash([long, 1e5]); g.lineCap = "butt"; raised(g, p, w * 0.03); g.restore();
    const steps = Math.round(((W + H) * 2) / (w * 0.028)); for (let i = 0; i < steps * part; i++) { const d = ((i + 0.5) / steps) * (W + H) * 2, [x, y] = along(d, cx, e, w, h); dot(g, x, y, w * 0.0105); }
    for (const [x, y] of [[e, e], [w - e, e], [e, title], [w - e, title]]) { g.save(); g.beginPath(); g.rect(e, e, W, title - e); g.clip(); for (const [q, m] of [[w * 0.2, 0.2], [w * 0.1, 0.3]]) { const p = new Path2D(); for (let i = 0; i <= 700; i++) { const t = (i / 700) * TAU * 3, r = q * (1 - m + m * Math.cos((t * 31) / 3)); i ? p.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r) : p.moveTo(x + r, y); } raised(g, p, 1); } g.restore(); }
    // The petals: as long as the skill's XP, next to the strongest one.
    skills.forEach((s, k) => { const mid = -Math.PI / 2 + k * arc, half = n > 1 ? arc / 2 - 0.035 : Math.PI, count = Math.min(sizes[k].length, spots.length), need = (spots[count - 1]?.[0] ?? r0) + gap * 0.62, r = Math.min(R - 4, Math.max(need, r0 + (R - r0) * Math.sqrt(s.xp / top)));
      const p = new Path2D(); p.arc(cx, cy, r, mid - half, mid + half); p.arc(cx, cy, r0 + 5, mid + half, mid - half, true); p.closePath(); g.fillStyle = rays(g, cx, cy, 120, 40); g.fill(p); });
    for (const r of [r0, R]) { const c = new Path2D(); c.arc(cx, cy, r, 0, TAU); raised(g, c, 2.2); } const o = new Path2D(); o.arc(cx, cy, R + 5, 0, TAU); raised(g, o, 1);
    for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU, t = new Path2D(), long = i % 5 === 0; t.moveTo(cx + Math.cos(a) * (R + 7), cy + Math.sin(a) * (R + 7)); t.lineTo(cx + Math.cos(a) * (R + (long ? 14 : 10)), cy + Math.sin(a) * (R + (long ? 14 : 10))); raised(g, t, 1.2); }
    skills.forEach((s, k) => { const mid = -Math.PI / 2 + k * arc, edge = mid + arc / 2, l = new Path2D(); if (n > 1) { l.moveTo(cx + Math.cos(edge) * r0, cy + Math.sin(edge) * r0); l.lineTo(cx + Math.cos(edge) * R, cy + Math.sin(edge) * R); raised(g, l, 1.4); }
      sizes[k].slice(0, spots.length).forEach((d, i) => { const [r, a] = spots[i], x = cx + Math.cos(mid + a) * r, y = cy + Math.sin(mid + a) * r, q = gap * [0.26, 0.36, 0.47][d - 1]; dot(g, x, y, q); }); });
    const y = title; for (const Y of [y - 6, y - 2.5]) { const l = new Path2D(); l.moveTo(e * 1.9, Y); l.lineTo(w - e * 1.9, Y); raised(g, l, Y === y - 6 ? 2 : 1); }
  });
  skills.forEach((s, k) => { const a = -Math.PI / 2 + k * arc, r = R + w * 0.084; signs.push({ group: s.group, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, s: (w * s0) / 380 }); });
  return { plate, signs, cy, title };
}
function along(d, cx, e, w, h) {
  for (const [dx, dy, len, x, y] of [[-1, 0, cx - e, cx, h - e], [0, -1, h - 2 * e, e, h - e], [1, 0, w - 2 * e, e, e], [0, 1, h - 2 * e, w - e, e], [-1, 0, cx - e, w - e, h - e]]) { if (d <= len) return [x + dx * d, y + dy * d]; d -= len; }
  return [cx, h - e];
}
