import {
  addChild,
  addRoot,
  boundsOf,
  childrenOf,
  cleanLabel,
  createMap,
  depthOf,
  descendantIds,
  findCrowded,
  freeAngle,
  hiddenCount,
  isVisible,
  makeId,
  MAX_LABEL_LENGTH,
  moveNodes,
  NODE_GAP,
  nodeRadius,
  outlineToText,
  placeChild,
  recolorBranch,
  removeSubtree,
  renameMap,
  roots,
  sampleMap,
  separateNodes,
  setAllCollapsed,
  tidyLayout,
  toggleCollapsed,
  toOutline,
  updateNode,
  visibleNodes,
} from '../model/graph';
import type { ClusterMap } from '../model/types';

/** root ─┬─ a ── a1 ── a1x
 *        └─ b                 */
function tree(): ClusterMap {
  let m = createMap('Test', 1000, 'm1');
  m = addRoot(m, { label: 'Root', color: '#1f56e0' }, { x: 0, y: 0 }, 'root').map;
  m = addChild(m, 'root', { label: 'A' }, 'a').map;
  m = addChild(m, 'root', { label: 'B' }, 'b').map;
  m = addChild(m, 'a', { label: 'A1' }, 'a1').map;
  m = addChild(m, 'a1', { label: 'A1x' }, 'a1x').map;
  return m;
}

describe('labels and ids', () => {
  it('cleans labels: trims, collapses spaces, caps length', () => {
    expect(cleanLabel('  hello   world \n')).toBe('hello world');
    expect(cleanLabel('   ')).toBe('');
    expect(cleanLabel('x'.repeat(99))).toHaveLength(MAX_LABEL_LENGTH);
  });

  it('makes unique ids', () => {
    const ids = new Set(Array.from({ length: 500 }, () => makeId()));
    expect(ids.size).toBe(500);
  });

  it('refuses empty labels', () => {
    const m = createMap('x');
    expect(() => addRoot(m, { label: '  ', color: '#fff' }, { x: 0, y: 0 })).toThrow();
  });

  it('renames maps but ignores blank names', () => {
    const m = createMap('Old');
    expect(renameMap(m, '  New  ').title).toBe('New');
    expect(renameMap(m, '   ')).toBe(m);
    expect(createMap('   ').title).toBe('Untitled map');
  });
});

describe('structure', () => {
  it('tracks parents, depth and descendants', () => {
    const m = tree();
    expect(roots(m).map((n) => n.id)).toEqual(['root']);
    expect(
      childrenOf(m, 'root')
        .map((n) => n.id)
        .sort(),
    ).toEqual(['a', 'b']);
    expect(depthOf(m, 'root')).toBe(0);
    expect(depthOf(m, 'a1x')).toBe(3);
    expect(descendantIds(m, 'a').sort()).toEqual(['a1', 'a1x']);
    expect(descendantIds(m, 'b')).toEqual([]);
  });

  it('survives a corrupted cycle without hanging', () => {
    const m = tree();
    const broken: ClusterMap = {
      ...m,
      nodes: { ...m.nodes, a: { ...m.nodes.a, parentId: 'a1x' } },
    };
    expect(() => depthOf(broken, 'a1')).not.toThrow();
    expect(descendantIds(broken, 'a').length).toBeLessThan(10);
    expect(() => isVisible(broken, 'a1')).not.toThrow();
  });

  it('shrinks nodes with depth, down to a minimum', () => {
    expect(nodeRadius(0)).toBeGreaterThan(nodeRadius(1));
    expect(nodeRadius(1)).toBeGreaterThan(nodeRadius(2));
    expect(nodeRadius(9)).toBe(nodeRadius(3));
  });

  it('children take their parent’s colour unless given one', () => {
    const m = tree();
    expect(m.nodes.a.color).toBe(m.nodes.root.color);
    const withColor = addChild(m, 'root', { label: 'C', color: '#ff0000' }, 'c').map;
    expect(withColor.nodes.c.color).toBe('#ff0000');
  });

  it('keeps notes, trimmed, and drops blank ones', () => {
    let m = addChild(tree(), 'root', { label: 'N', note: '  remember  ' }, 'n').map;
    expect(m.nodes.n.note).toBe('remember');
    m = updateNode(m, 'n', { note: '   ' });
    expect(m.nodes.n.note).toBeUndefined();
  });
});

describe('placement', () => {
  it('spreads a centre’s children around it without stacking them', () => {
    let m = createMap('x', 0, 'm');
    m = addRoot(m, { label: 'R', color: '#1f56e0' }, { x: 0, y: 0 }, 'r').map;
    for (let i = 0; i < 6; i++) m = addChild(m, 'r', { label: `c${i}` }, `c${i}`).map;
    const kids = childrenOf(m, 'r');
    for (let i = 0; i < kids.length; i++) {
      for (let j = i + 1; j < kids.length; j++) {
        const d = Math.hypot(kids[i].x - kids[j].x, kids[i].y - kids[j].y);
        expect(d).toBeGreaterThan(nodeRadius(1) * 1.5);
      }
    }
  });

  it('grows grandchildren away from the centre', () => {
    const m = tree();
    const root = m.nodes.root;
    const a = m.nodes.a;
    const p = placeChild(m, 'a');
    expect(Math.hypot(p.x - root.x, p.y - root.y)).toBeGreaterThan(Math.hypot(a.x - root.x, a.y - root.y));
  });

  it('finds the widest free angle', () => {
    expect(freeAngle([])).toBeCloseTo(-Math.PI / 2, 5); // first child goes straight up
    const a = freeAngle([0, Math.PI / 2, Math.PI]);
    expect(a).toBeCloseTo((3 * Math.PI) / 2, 5);
    const fan = freeAngle([0], { center: 0, halfWidth: Math.PI / 2 });
    expect(Math.abs(Math.atan2(Math.sin(fan), Math.cos(fan)))).toBeCloseTo(Math.PI / 2, 5);
  });

  it('keeps new clusters clear of existing ones', () => {
    let m = tree();
    m = addRoot(m, { label: 'Second', color: '#d92d26' }, { x: 0, y: 0 }, 'second').map;
    const s = m.nodes.second;
    expect(Math.hypot(s.x, s.y)).toBeGreaterThan(nodeRadius(0) * 2);
  });
});

describe('editing', () => {
  it('deletes a node and its whole branch', () => {
    const m = removeSubtree(tree(), 'a');
    expect(Object.keys(m.nodes).sort()).toEqual(['b', 'root']);
    expect(removeSubtree(m, 'nope')).toBe(m);
  });

  it('folds and unfolds a branch, hiding everything below it', () => {
    let m = toggleCollapsed(tree(), 'a');
    expect(isVisible(m, 'a')).toBe(true);
    expect(isVisible(m, 'a1')).toBe(false);
    expect(isVisible(m, 'a1x')).toBe(false);
    expect(hiddenCount(m, 'a')).toBe(2);
    expect(
      visibleNodes(m)
        .map((n) => n.id)
        .sort(),
    ).toEqual(['a', 'b', 'root']);
    m = toggleCollapsed(m, 'a');
    expect(isVisible(m, 'a1x')).toBe(true);
  });

  it('keeps a deeper fold when the parent is unfolded', () => {
    let m = toggleCollapsed(tree(), 'a1');
    m = toggleCollapsed(m, 'a');
    m = toggleCollapsed(m, 'a');
    expect(isVisible(m, 'a1')).toBe(true);
    expect(isVisible(m, 'a1x')).toBe(false);
  });

  it('does not fold a leaf', () => {
    const m = tree();
    expect(toggleCollapsed(m, 'b')).toBe(m);
  });

  it('opens a folded parent when you add to it', () => {
    let m = toggleCollapsed(tree(), 'a');
    m = addChild(m, 'a', { label: 'New' }, 'new').map;
    expect(m.nodes.a.collapsed).toBe(false);
    expect(isVisible(m, 'new')).toBe(true);
  });

  it('folds and unfolds everything at once', () => {
    let m = setAllCollapsed(tree(), true);
    expect(visibleNodes(m).map((n) => n.id)).toEqual(['root']); // only cluster centres
    expect(m.nodes.b.collapsed).toBe(false); // leaves are never folded
    m = setAllCollapsed(m, false);
    expect(visibleNodes(m)).toHaveLength(5);
    expect(setAllCollapsed(m, false)).toBe(m);
  });

  it('updates labels and colours, and returns the same map for no-ops', () => {
    const m = tree();
    const next = updateNode(m, 'a', { label: 'Alpha', color: '#ffffff' });
    expect(next.nodes.a.label).toBe('Alpha');
    expect(next.nodes.a.color).toBe('#ffffff');
    expect(updateNode(m, 'a', { label: '   ' })).toBe(m);
    expect(updateNode(m, 'missing', { label: 'x' })).toBe(m);
  });

  it('recolours a whole branch', () => {
    const m = recolorBranch(tree(), 'a', '#f5c518');
    expect(m.nodes.a.color).toBe('#f5c518');
    expect(m.nodes.a1.color).toBe('#f5c518');
    expect(m.nodes.a1x.color).toBe('#f5c518');
    expect(m.nodes.b.color).toBe(tree().nodes.b.color);
  });

  it('moves nodes, rounding positions, and skips unchanged ones', () => {
    const m = tree();
    const moved = moveNodes(m, { a: { x: 10.4, y: -3.6 }, ghost: { x: 1, y: 1 } });
    expect(moved.nodes.a).toMatchObject({ x: 10, y: -4 });
    expect(moveNodes(m, { a: { x: m.nodes.a.x, y: m.nodes.a.y } })).toBe(m);
  });

  it('tidies into rings around each centre', () => {
    const m = tidyLayout(tree());
    const root = m.nodes.root;
    const r = (id: string) => Math.hypot(m.nodes[id].x - root.x, m.nodes[id].y - root.y);
    expect(r('a')).toBeCloseTo(r('b'), 0);
    expect(r('a1')).toBeGreaterThan(r('a'));
    expect(r('a1x')).toBeGreaterThan(r('a1'));
    expect(m.nodes.root.x).toBe(tree().nodes.root.x);
  });

  it('computes bounds including node size', () => {
    const m = tree();
    const b = boundsOf(Object.values(m.nodes), m)!;
    expect(b.minX).toBeLessThanOrEqual(m.nodes.root.x - nodeRadius(0));
    expect(boundsOf([])).toBeNull();
  });
});

describe('outline (convert to list)', () => {
  it('lists every node depth-first with depths', () => {
    const rows = toOutline(tree());
    expect(rows.map((r) => [r.label, r.depth])).toEqual(
      expect.arrayContaining([
        ['Root', 0],
        ['A', 1],
        ['A1', 2],
        ['A1x', 3],
        ['B', 1],
      ]),
    );
    expect(rows[0].label).toBe('Root');
    const ia = rows.findIndex((r) => r.id === 'a');
    expect(rows[ia + 1].id).toBe('a1');
  });

  it('can skip what is folded', () => {
    const m = toggleCollapsed(tree(), 'a');
    expect(toOutline(m, false).map((r) => r.id)).not.toContain('a1');
    expect(toOutline(m, true).map((r) => r.id)).toContain('a1');
  });

  it('exports a bulleted text list with notes', () => {
    const m = updateNode(tree(), 'b', { note: 'Bring snacks' });
    const text = outlineToText(m);
    expect(text.startsWith('Test\n')).toBe(true);
    expect(text).toContain('- Root');
    expect(text).toContain('      - A1x');
    expect(text).toContain('    Bring snacks');
  });
});

describe('sample map', () => {
  it('is a small, valid map', () => {
    const m = sampleMap(5);
    expect(Object.keys(m.nodes).length).toBe(9);
    expect(roots(m)).toHaveLength(1);
    for (const n of Object.values(m.nodes)) {
      if (n.parentId) expect(m.nodes[n.parentId]).toBeDefined();
    }
  });
});

describe('spacing (nodes never overlap)', () => {
  // Nodes are square blocks, so the clear space is the larger of the two axis gaps.
  const gapBetween = (m: ClusterMap, a: string, b: string) =>
    Math.max(Math.abs(m.nodes[a].x - m.nodes[b].x), Math.abs(m.nodes[a].y - m.nodes[b].y)) -
    nodeRadius(depthOf(m, a)) -
    nodeRadius(depthOf(m, b));

  it('keeps at least 24 points between every pair after adding many ideas', () => {
    let m = createMap('Busy', 0, 'm');
    m = addRoot(m, { label: 'Hub', color: '#1f56e0' }, { x: 0, y: 0 }, 'hub').map;
    for (let i = 0; i < 12; i++) m = addChild(m, 'hub', { label: `k${i}` }, `k${i}`).map;
    for (let i = 0; i < 12; i++) m = addChild(m, `k${i % 3}`, { label: `g${i}` }, `g${i}`).map;
    expect(NODE_GAP).toBe(24);
    expect(findCrowded(m)).toEqual([]);
  });

  it('pushes neighbours clear when a node is dropped on top of them, leaving the dropped node in place', () => {
    const m = tree();
    const target = m.nodes.b;
    const moved = moveNodes(m, { a1x: { x: target.x, y: target.y } });
    expect(moved.nodes.a1x).toMatchObject({ x: target.x, y: target.y });
    expect(moved.nodes.b.x !== target.x || moved.nodes.b.y !== target.y).toBe(true);
    expect(findCrowded(moved)).toEqual([]);
    expect(gapBetween(moved, 'a1x', 'b')).toBeGreaterThanOrEqual(NODE_GAP - 0.5);
  });

  it('separates two nodes stacked exactly on top of each other', () => {
    let m = createMap('x', 0, 'm');
    m = addRoot(m, { label: 'One', color: '#d92d26' }, { x: 0, y: 0 }, 'one').map;
    m = addRoot(m, { label: 'Two', color: '#ffc800' }, { x: 500, y: 0 }, 'two').map;
    const stacked = moveNodes(m, { two: { x: 0, y: 0 } }, []);
    expect(findCrowded(stacked)).toEqual([]);
  });

  it('moves a folded branch together when its parent is pushed', () => {
    let m = toggleCollapsed(tree(), 'a');
    const before = { ax: m.nodes.a.x, ay: m.nodes.a.y, cx: m.nodes.a1.x, cy: m.nodes.a1.y };
    m = moveNodes(m, { b: { x: before.ax, y: before.ay } });
    const dx = m.nodes.a.x - before.ax;
    const dy = m.nodes.a.y - before.ay;
    expect(dx || dy).toBeTruthy();
    expect(m.nodes.a1.x - before.cx).toBe(dx);
    expect(m.nodes.a1.y - before.cy).toBe(dy);
  });

  it('makes room for a branch when it is unfolded', () => {
    let m = toggleCollapsed(tree(), 'a');
    // While folded, park another node where the hidden child sits.
    const hidden = m.nodes.a1;
    m = moveNodes(m, { b: { x: hidden.x, y: hidden.y } });
    m = toggleCollapsed(m, 'a');
    expect(m.nodes.b).toMatchObject({ x: hidden.x, y: hidden.y });
    expect(findCrowded(m)).toEqual([]);
  });

  it('leaves well-spaced maps untouched', () => {
    const m = tree();
    expect(separateNodes(m)).toBe(m);
  });

  it('tidies without crowding, and the sample map starts clean', () => {
    expect(findCrowded(tidyLayout(tree()))).toEqual([]);
    expect(findCrowded(sampleMap(1))).toEqual([]);
  });
});
