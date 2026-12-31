import { childColor } from './color';
import type { ClusterMap, ClusterNode, OutlineRow } from './types';

export const MAX_LABEL_LENGTH = 40;
export const MAX_NOTE_LENGTH = 500;
/** Clear space kept between the edges of any two visible nodes (square blocks), in canvas points. */
export const NODE_GAP = 24;

let counter = 0;
/** Short unique id. Good enough for local data; no crypto needed. */
export function makeId(prefix = 'n'): string {
  counter = (counter + 1) % 1679616;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36).padStart(4, '0')}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/** Trim, collapse whitespace and cap the length. Returns '' if nothing is left. */
export function cleanLabel(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_LABEL_LENGTH);
}

export function cleanNote(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const note = raw.trim().slice(0, MAX_NOTE_LENGTH);
  return note.length ? note : undefined;
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

export function nodeList(map: ClusterMap): ClusterNode[] {
  return Object.values(map.nodes);
}

export function childrenOf(map: ClusterMap, id: string | null): ClusterNode[] {
  return nodeList(map).filter((n) => n.parentId === id);
}

export function roots(map: ClusterMap): ClusterNode[] {
  return childrenOf(map, null);
}

/** Depth from its cluster's centre: 0 for a centre, 1 for its children, and so on. */
export function depthOf(map: ClusterMap, id: string): number {
  let depth = 0;
  let node = map.nodes[id];
  const seen = new Set<string>();
  while (node?.parentId && !seen.has(node.id)) {
    seen.add(node.id);
    node = map.nodes[node.parentId];
    depth += 1;
  }
  return depth;
}

/** Every node under `id`, not including `id` itself. Safe against cycles. */
export function descendantIds(map: ClusterMap, id: string): string[] {
  const byParent = new Map<string, string[]>();
  for (const n of nodeList(map)) {
    if (n.parentId) {
      const list = byParent.get(n.parentId) ?? [];
      list.push(n.id);
      byParent.set(n.parentId, list);
    }
  }
  const out: string[] = [];
  const seen = new Set<string>([id]);
  const stack = [...(byParent.get(id) ?? [])];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    out.push(next);
    stack.push(...(byParent.get(next) ?? []));
  }
  return out;
}

/** A node is visible when none of its ancestors is collapsed. */
export function isVisible(map: ClusterMap, id: string): boolean {
  let node = map.nodes[id];
  const seen = new Set<string>();
  while (node?.parentId && !seen.has(node.id)) {
    seen.add(node.id);
    const parent = map.nodes[node.parentId];
    if (!parent) return true;
    if (parent.collapsed) return false;
    node = parent;
  }
  return Boolean(node);
}

export function visibleNodes(map: ClusterMap): ClusterNode[] {
  return nodeList(map).filter((n) => isVisible(map, n.id));
}

/** Count of nodes hidden under a collapsed node, for its badge. */
export function hiddenCount(map: ClusterMap, id: string): number {
  return map.nodes[id]?.collapsed ? descendantIds(map, id).length : 0;
}

/** Radius of a node on the canvas, shrinking with depth. */
export function nodeRadius(depth: number): number {
  return [58, 44, 36, 31][Math.min(depth, 3)];
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function boundsOf(nodes: ClusterNode[], map?: ClusterMap): Bounds | null {
  if (!nodes.length) return null;
  const b: Bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const n of nodes) {
    const r = map ? nodeRadius(depthOf(map, n.id)) : 0;
    b.minX = Math.min(b.minX, n.x - r);
    b.minY = Math.min(b.minY, n.y - r);
    b.maxX = Math.max(b.maxX, n.x + r);
    b.maxY = Math.max(b.maxY, n.y + r);
  }
  return b;
}

// ---------------------------------------------------------------------------
// Placement
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2;
const norm = (a: number) => ((a % TAU) + TAU) % TAU;

/**
 * The angle at the middle of the widest free gap among `taken` angles.
 * With a `fan`, only angles within `halfWidth` of `center` are considered,
 * so children keep growing away from the cluster's centre.
 */
export function freeAngle(taken: number[], fan?: { center: number; halfWidth: number }): number {
  if (!fan) {
    if (!taken.length) return -Math.PI / 2; // first child goes straight up
    const sorted = taken.map(norm).sort((a, b) => a - b);
    let best = { gap: -1, mid: 0 };
    sorted.forEach((a, i) => {
      const next = i === sorted.length - 1 ? sorted[0] + TAU : sorted[i + 1];
      const gap = next - a;
      if (gap > best.gap) best = { gap, mid: a + gap / 2 };
    });
    return norm(best.mid);
  }
  // Try evenly spaced angles across the fan and keep the one furthest from
  // every sibling; on a tie, the one closest to the fan's centre wins.
  const steps = 24;
  let best = { score: -1, offset: 0 };
  for (let i = 0; i <= steps; i++) {
    const offset = -fan.halfWidth + (2 * fan.halfWidth * i) / steps;
    const angle = fan.center + offset;
    const score = taken.length
      ? Math.min(
          ...taken.map((a) => {
            const d = norm(a - angle);
            return Math.min(d, TAU - d);
          }),
        )
      : 0;
    const better =
      score > best.score + 1e-9 ||
      (Math.abs(score - best.score) <= 1e-9 && Math.abs(offset) < Math.abs(best.offset));
    if (better) best = { score, offset };
  }
  return norm(fan.center + best.offset);
}

/** Where a new child of `parentId` should appear. */
export function placeChild(map: ClusterMap, parentId: string): { x: number; y: number } {
  const parent = map.nodes[parentId];
  if (!parent) throw new Error(`No node ${parentId}`);
  const depth = depthOf(map, parentId);
  const kids = childrenOf(map, parentId);
  const taken = kids.map((k) => Math.atan2(k.y - parent.y, k.x - parent.x));
  let angle: number;
  if (!parent.parentId) {
    angle = freeAngle(taken);
  } else {
    const gp = map.nodes[parent.parentId];
    const center = gp ? Math.atan2(parent.y - gp.y, parent.x - gp.x) : -Math.PI / 2;
    angle = freeAngle(taken, { center, halfWidth: (Math.PI * 5) / 12 });
  }
  const distance = nodeRadius(depth) + nodeRadius(depth + 1) + 64;
  return {
    x: Math.round(parent.x + Math.cos(angle) * distance),
    y: Math.round(parent.y + Math.sin(angle) * distance),
  };
}

/** Nudge a new cluster centre away from existing nodes, spiralling out from `near`. */
export function placeRoot(map: ClusterMap, near: { x: number; y: number }): { x: number; y: number } {
  const nodes = nodeList(map);
  const clear = (p: { x: number; y: number }) =>
    nodes.every((n) => Math.hypot(n.x - p.x, n.y - p.y) > nodeRadius(0) * 2 + 40);
  if (clear(near)) return { x: Math.round(near.x), y: Math.round(near.y) };
  for (let step = 1; step < 200; step++) {
    const angle = step * 2.399963; // golden angle
    const r = 60 * Math.sqrt(step);
    const p = { x: near.x + Math.cos(angle) * r, y: near.y + Math.sin(angle) * r };
    if (clear(p)) return { x: Math.round(p.x), y: Math.round(p.y) };
  }
  return { x: Math.round(near.x), y: Math.round(near.y) };
}

// ---------------------------------------------------------------------------
// Writing (all pure: each returns a new map)
// ---------------------------------------------------------------------------

function touch(map: ClusterMap, nodes: Record<string, ClusterNode>, now = Date.now()): ClusterMap {
  return { ...map, nodes, updatedAt: now };
}

export function createMap(title: string, now = Date.now(), id = makeId('m')): ClusterMap {
  return { id, title: cleanLabel(title) || 'Untitled map', nodes: {}, createdAt: now, updatedAt: now };
}

export function renameMap(map: ClusterMap, title: string): ClusterMap {
  const clean = cleanLabel(title);
  if (!clean || clean === map.title) return map;
  return { ...map, title: clean, updatedAt: Date.now() };
}

export interface NewNode {
  label: string;
  color: string;
  note?: string;
}

/** Add a new cluster centre near `at`. Returns the map and the new node's id. */
export function addRoot(
  map: ClusterMap,
  input: NewNode,
  at: { x: number; y: number },
  id = makeId(),
): { map: ClusterMap; id: string } {
  const label = cleanLabel(input.label);
  if (!label) throw new Error('A cluster needs a label');
  const pos = placeRoot(map, at);
  const node: ClusterNode = {
    id,
    label,
    color: input.color,
    parentId: null,
    x: pos.x,
    y: pos.y,
    collapsed: false,
    note: cleanNote(input.note),
  };
  const next = touch(map, { ...map.nodes, [id]: node });
  return { map: separateNodes(next, Object.keys(map.nodes)), id };
}

/**
 * Add a child under `parentId`. If no colour is given, it inherits a lighter
 * shade of its parent's. A collapsed parent is opened so the new node shows.
 */
export function addChild(
  map: ClusterMap,
  parentId: string,
  input: Partial<NewNode> & { label: string },
  id = makeId(),
): { map: ClusterMap; id: string } {
  const parent = map.nodes[parentId];
  if (!parent) throw new Error(`No node ${parentId}`);
  const label = cleanLabel(input.label);
  if (!label) throw new Error('A node needs a label');
  const pos = placeChild(map, parentId);
  const node: ClusterNode = {
    id,
    label,
    color: input.color ?? childColor(parent.color, depthOf(map, parentId)),
    parentId,
    x: pos.x,
    y: pos.y,
    collapsed: false,
    note: cleanNote(input.note),
  };
  const nodes = { ...map.nodes, [id]: node };
  if (parent.collapsed) nodes[parentId] = { ...parent, collapsed: false };
  const next = touch(map, nodes);
  // Everything already on screen stays put; only the new node (and anything a
  // folded parent just revealed) moves to find clear space.
  return {
    map: separateNodes(
      next,
      visibleNodes(map).map((n) => n.id),
    ),
    id,
  };
}

export function updateNode(
  map: ClusterMap,
  id: string,
  patch: Partial<Pick<ClusterNode, 'label' | 'color' | 'note'>>,
): ClusterMap {
  const node = map.nodes[id];
  if (!node) return map;
  const next: ClusterNode = { ...node };
  if (patch.label !== undefined) {
    const label = cleanLabel(patch.label);
    if (label) next.label = label;
  }
  if (patch.color !== undefined) next.color = patch.color;
  if ('note' in patch) next.note = cleanNote(patch.note);
  if (next.label === node.label && next.color === node.color && next.note === node.note) return map;
  return touch(map, { ...map.nodes, [id]: next });
}

/** Recolour a node and give its whole branch matching, lighter shades. */
export function recolorBranch(map: ClusterMap, id: string, color: string): ClusterMap {
  const node = map.nodes[id];
  if (!node) return map;
  const nodes = { ...map.nodes, [id]: { ...node, color } };
  const baseDepth = depthOf(map, id);
  const paint = (parentId: string, parentColor: string, depth: number) => {
    for (const child of childrenOf(map, parentId)) {
      const c = childColor(parentColor, depth);
      nodes[child.id] = { ...nodes[child.id], color: c };
      paint(child.id, c, depth + 1);
    }
  };
  paint(id, color, baseDepth);
  return touch(map, nodes);
}

/** Remove a node and everything under it. */
export function removeSubtree(map: ClusterMap, id: string): ClusterMap {
  if (!map.nodes[id]) return map;
  const gone = new Set([id, ...descendantIds(map, id)]);
  const nodes: Record<string, ClusterNode> = {};
  for (const n of nodeList(map)) if (!gone.has(n.id)) nodes[n.id] = n;
  return touch(map, nodes);
}

export function toggleCollapsed(map: ClusterMap, id: string): ClusterMap {
  const node = map.nodes[id];
  if (!node || !childrenOf(map, id).length) return map;
  const next = touch(map, { ...map.nodes, [id]: { ...node, collapsed: !node.collapsed } });
  // Unfolding reveals nodes that may have been covered since: nudge only them.
  return node.collapsed
    ? separateNodes(
        next,
        visibleNodes(map).map((n) => n.id),
      )
    : next;
}

export function setAllCollapsed(map: ClusterMap, collapsed: boolean): ClusterMap {
  const nodes: Record<string, ClusterNode> = {};
  const hasKids = new Set(
    nodeList(map)
      .map((n) => n.parentId)
      .filter(Boolean) as string[],
  );
  let changed = false;
  for (const n of nodeList(map)) {
    const want = hasKids.has(n.id) ? collapsed : false;
    changed = changed || want !== n.collapsed;
    nodes[n.id] = want === n.collapsed ? n : { ...n, collapsed: want };
  }
  if (!changed) return map;
  const next = touch(map, nodes);
  return collapsed
    ? next
    : separateNodes(
        next,
        visibleNodes(map).map((n) => n.id),
      );
}

/** Set positions without any checks. Unknown ids are ignored. */
function applyPositions(map: ClusterMap, positions: Record<string, { x: number; y: number }>): ClusterMap {
  let changed = false;
  const nodes = { ...map.nodes };
  for (const [id, p] of Object.entries(positions)) {
    const n = nodes[id];
    if (!n) continue;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (n.x === x && n.y === y) continue;
    nodes[id] = { ...n, x, y };
    changed = true;
  }
  return changed ? touch(map, nodes) : map;
}

/**
 * Commit new positions (for example after a drag). The moved nodes stay where
 * they were dropped and any other node they now crowd is pushed clear.
 */
export function moveNodes(
  map: ClusterMap,
  positions: Record<string, { x: number; y: number }>,
  pinned: string[] = Object.keys(positions),
): ClusterMap {
  const next = applyPositions(map, positions);
  return next === map ? map : separateNodes(next, pinned);
}

/** True when two visible nodes are closer than `gap` at their edges. Exported for tests. */
export function findCrowded(map: ClusterMap, gap = NODE_GAP): [string, string][] {
  const nodes = visibleNodes(map);
  const out: [string, string][] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const need = nodeRadius(depthOf(map, a.id)) + nodeRadius(depthOf(map, b.id)) + gap;
      // Nodes are squares, so the gap between them is the larger of the two axis gaps.
      if (Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) < need - 0.5) out.push([a.id, b.id]);
    }
  }
  return out;
}

/**
 * Push visible nodes (square blocks) apart until every pair has at least `gap`
 * of clear space between their edges. Nodes listed in `pinned` never move; when both nodes of
 * a crowded pair can move, they share the distance. A moved node takes its
 * folded (hidden) branch with it.
 */
export function separateNodes(map: ClusterMap, pinned: Iterable<string> = [], gap = NODE_GAP): ClusterMap {
  const fixed = new Set(pinned);
  const items = visibleNodes(map).map((n) => ({
    id: n.id,
    x: n.x,
    y: n.y,
    r: nodeRadius(depthOf(map, n.id)),
    fixed: fixed.has(n.id),
  }));
  let movedAny = false;
  for (let pass = 0; pass < 120; pass++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (a.fixed && b.fixed) continue;
        const need = a.r + b.r + gap;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        // Square blocks: crowded only when they are too close on both axes.
        const overX = need - Math.abs(dx);
        const overY = need - Math.abs(dy);
        if (overX <= 0 || overY <= 0) continue;
        // Slide along whichever axis needs the shorter move, away from the other
        // node; exactly stacked nodes part sideways in a steady direction.
        let ux = 0;
        let uy = 0;
        let push: number;
        if (overX <= overY) {
          ux = dx === 0 ? ((i + j) % 2 ? 1 : -1) : Math.sign(dx);
          push = overX + 1;
        } else {
          uy = dy === 0 ? ((i + j) % 2 ? 1 : -1) : Math.sign(dy);
          push = overY + 1;
        }
        if (a.fixed) {
          b.x += ux * push;
          b.y += uy * push;
        } else if (b.fixed) {
          a.x -= ux * push;
          a.y -= uy * push;
        } else {
          a.x -= (ux * push) / 2;
          a.y -= (uy * push) / 2;
          b.x += (ux * push) / 2;
          b.y += (uy * push) / 2;
        }
        moved = true;
      }
    }
    if (!moved) break;
    movedAny = true;
  }
  if (!movedAny) return map;
  const positions: Record<string, { x: number; y: number }> = {};
  for (const it of items) {
    const n = map.nodes[it.id];
    const dx = Math.round(it.x) - n.x;
    const dy = Math.round(it.y) - n.y;
    if (!dx && !dy) continue;
    positions[it.id] = { x: it.x, y: it.y };
    // Hidden descendants travel with a moved node so its branch stays intact.
    if (n.collapsed) {
      for (const hid of descendantIds(map, it.id)) {
        const h = map.nodes[hid];
        positions[hid] = { x: h.x + dx, y: h.y + dy };
      }
    }
  }
  return applyPositions(map, positions);
}

/**
 * Lay every cluster out as a tidy radial tree around its centre. Each child
 * gets a wedge of the circle sized by how many leaves sit under it.
 */
export function tidyLayout(map: ClusterMap): ClusterMap {
  const positions: Record<string, { x: number; y: number }> = {};
  const leaves = new Map<string, number>();
  const countLeaves = (id: string): number => {
    const kids = childrenOf(map, id);
    const n = kids.length ? kids.reduce((s, k) => s + countLeaves(k.id), 0) : 1;
    leaves.set(id, n);
    return n;
  };
  const ring = (depth: number) =>
    depth === 0 ? 0 : nodeRadius(0) + 92 + (depth - 1) * (nodeRadius(2) * 2 + 70);
  const place = (id: string, cx: number, cy: number, a0: number, a1: number, depth: number) => {
    const kids = childrenOf(map, id).sort((a, b) => a.label.localeCompare(b.label));
    const total = kids.reduce((s, k) => s + (leaves.get(k.id) ?? 1), 0);
    let start = a0;
    for (const k of kids) {
      const span = ((a1 - a0) * (leaves.get(k.id) ?? 1)) / total;
      const mid = start + span / 2;
      const r = ring(depth + 1);
      positions[k.id] = { x: cx + Math.cos(mid) * r, y: cy + Math.sin(mid) * r };
      place(k.id, cx, cy, start, start + span, depth + 1);
      start += span;
    }
  };
  for (const root of roots(map)) {
    countLeaves(root.id);
    place(root.id, root.x, root.y, -Math.PI / 2, -Math.PI / 2 + TAU, 0);
  }
  return separateNodes(
    applyPositions(map, positions),
    roots(map).map((r) => r.id),
  );
}

// ---------------------------------------------------------------------------
// Outline (the "Convert to list" view)
// ---------------------------------------------------------------------------

/** Depth-first list of every node, clusters in creation order, children by angle. */
export function toOutline(map: ClusterMap, includeHidden = true): OutlineRow[] {
  const rows: OutlineRow[] = [];
  const walk = (node: ClusterNode, depth: number) => {
    const kids = childrenOf(map, node.id);
    rows.push({
      id: node.id,
      label: node.label,
      depth,
      color: node.color,
      childCount: kids.length,
      collapsed: node.collapsed,
      note: node.note,
    });
    if (node.collapsed && !includeHidden) return;
    kids
      .sort(
        (a, b) =>
          norm(Math.atan2(a.y - node.y, a.x - node.x) + Math.PI / 2) -
          norm(Math.atan2(b.y - node.y, b.x - node.x) + Math.PI / 2),
      )
      .forEach((k) => walk(k, depth + 1));
  };
  roots(map)
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .forEach((r) => walk(r, 0));
  return rows;
}

/** Plain-text bullet list, for sharing or pasting into notes. */
export function outlineToText(map: ClusterMap): string {
  const lines = [map.title, ''];
  for (const row of toOutline(map)) {
    lines.push(`${'  '.repeat(row.depth)}- ${row.label}`);
    if (row.note) lines.push(`${'  '.repeat(row.depth + 1)}${row.note.replace(/\n/g, ' ')}`);
  }
  return lines.join('\n');
}

/** A small sample map so the first launch is not an empty void. */
export function sampleMap(now = Date.now()): ClusterMap {
  let map = createMap('Weekend plans', now, 'm_sample');
  const root = addRoot(map, { label: 'Weekend', color: '#d42a23' }, { x: 0, y: 0 }, 'n_root');
  map = root.map;
  const add = (parent: string, label: string, id: string) => {
    const r = addChild(map, parent, { label }, id);
    map = r.map;
  };
  add('n_root', 'Saturday', 'n_sat');
  add('n_root', 'Sunday', 'n_sun');
  add('n_root', 'Errands', 'n_err');
  add('n_sat', 'Farmers market', 'n_market');
  add('n_sat', 'Hike', 'n_hike');
  add('n_sun', 'Brunch', 'n_brunch');
  add('n_err', 'Groceries', 'n_groc');
  add('n_err', 'Dry cleaning', 'n_dry');
  map = recolorBranch(map, 'n_sun', '#1d3f9e');
  map = recolorBranch(map, 'n_err', '#fbfaf6');
  map = recolorBranch(map, 'n_sat', '#f5c518');
  return { ...tidyLayout(map), createdAt: now, updatedAt: now };
}
