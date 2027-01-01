// Names beside their places: as wide as their text, not on top of each other, and with clean paper under them.
import { clamp } from "./ink.js";

const reader = document.createRange();
/** Every line of text in a node, as boxes measured from `corner`. */
export function lines(node, [x, y] = [0, 0]) {
  const out = [], walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { reader.selectNodeContents(walk.currentNode); for (const r of reader.getClientRects()) if (r.width > 2) out.push([r.left - x, r.top - y, r.right - x, r.bottom - y]); }
  return out;
}

/** Wrapped text leaves empty paper on its right. This makes each name only as wide as its longest line. */
function snug(nodes) {
  for (const n of nodes) n.style.width = "";
  const wide = nodes.map((n) => { const l = lines(n); return Math.ceil(Math.max(...l.map((r) => r[2])) - Math.min(...l.map((r) => r[0]))) + 2 * parseFloat(getComputedStyle(n).paddingLeft) + 1; });
  nodes.forEach((n, i) => { if (wide[i] < n.offsetWidth) n.style.width = `${wide[i]}px`; });
}

const area = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** `strong(box)` says how much of a strong line, such as the coast, runs through a box.
 *  items: [{ node, x, y }], the most important first. A name that finds no room is hidden, and comes when its place is pointed at. */
export function spread(items, { left, top, right, bottom }, blocks = [], soft = [], strong = () => 0) {
  snug(items.map((i) => i.node));
  const sizes = items.map(({ node }) => [node.offsetWidth, node.offsetHeight]), taken = [...blocks], pins = items.map(({ x, y }) => [x - 10, y - 10, x + 10, y + 10]);
  items.forEach((item, i) => {
    const { node, x, y } = item, [w, h] = sizes[i], tries = [[11, -h / 2 + 2], [-w / 2, 11], [6, 8], [-w - 11, -h / 2 + 2], [-w + 6, 11], [-w / 2, 26], [12, 22], [-w - 8, 20], [10, -h - 6], [-w - 6, -h - 6], [30, -h * 1.4], [11, 0], [11, -h + 8], [-w - 11, 0], [-w - 11, -h + 8], [34, -h / 2 + 2], [-w / 2, 40], [34, 14]];
    let best = null;
    const names = taken.slice(blocks.length);
    tries.forEach(([dx, dy], n) => {
      const cx = clamp(x + dx, left, right - w), cy = clamp(y + dy, top, bottom - h), grown = [cx - 4, cy - 2, cx + w + 4, cy + h + 2];
      const cost = taken.reduce((s, t) => s + area(grown, t), 0) + soft.reduce((s, t) => s + 0.35 * area(grown, t), 0) + pins.reduce((s, p, k) => s + (k === i ? 0.4 : 3) * area(grown, p), 0) + n * 26 + Math.hypot(cx - x - dx, cy - y - dy) * 9;
      const over = names.reduce((s, t) => s + area(grown, t), 0), full = over > w * h * 0.06 || cost > w * h * 0.5 + 260, sure = cost + (full ? 1e6 : 0);
      const all = sure + (best && sure >= best.all ? 0 : 1.6 * strong([cx, cy, cx + w, cy + h]));
      if (!best || all < best.all) best = { all, full, box: [cx, cy, cx + w, cy + h] };
    });
    const out = x < left - 8 || x > right + 8 || y < top - 8 || y > bottom + 8;
    item.hidden = out || best.full;
    node.hidden = item.hidden;
    if (!item.hidden) { taken.push(best.box); node.style.transform = `translate(${Math.round(best.box[0])}px, ${Math.round(best.box[1])}px)`; }
  });
}

/** One name that has to be seen, next to its place and inside the frame. */
export function beside(node, x, y, { left, top, right, bottom }) {
  snug([node]);
  const w = node.offsetWidth, h = node.offsetHeight, cx = x + 16 + w > right ? x - 16 - w : x + 16;
  node.style.transform = `translate(${Math.round(clamp(cx, left, right - w))}px, ${Math.round(clamp(y - h / 2, top, bottom - h))}px)`;
}
