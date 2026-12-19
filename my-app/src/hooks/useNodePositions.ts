import { useEffect, useState } from 'react';
import { makeMutable, withSpring } from 'react-native-reanimated';

import type { PositionPair } from '../components/canvasTypes';
import type { ClusterNode } from '../model/types';

interface Entry extends PositionPair {
  /** The stored position this entry last matched, to spot outside changes. */
  syncedX: number;
  syncedY: number;
}

const SPRING = { damping: 18, stiffness: 160, mass: 0.8 };

/** Holds one pair of shared values per node id for the life of a canvas. */
export class PositionRegistry {
  private entries = new Map<string, Entry>();

  /** Make sure every node has shared values, creating them at the stored position. */
  ensure(nodes: ClusterNode[]): Map<string, PositionPair> {
    for (const n of nodes) {
      if (!this.entries.has(n.id)) {
        this.entries.set(n.id, { x: makeMutable(n.x), y: makeMutable(n.y), syncedX: n.x, syncedY: n.y });
      }
    }
    return this.entries;
  }

  /** Glide nodes whose stored position changed elsewhere (undo, tidy up), and forget deleted ones. */
  sync(nodes: ClusterNode[]) {
    const live = new Set<string>();
    for (const n of nodes) {
      live.add(n.id);
      const e = this.entries.get(n.id);
      if (!e) continue;
      if (e.syncedX !== n.x || e.syncedY !== n.y) {
        e.x.set(withSpring(n.x, SPRING));
        e.y.set(withSpring(n.y, SPRING));
        e.syncedX = n.x;
        e.syncedY = n.y;
      }
    }
    for (const id of [...this.entries.keys()]) if (!live.has(id)) this.entries.delete(id);
  }
}

/**
 * One pair of shared values per node, so dragging moves a node and its lines
 * on the UI thread without touching React state.
 */
export function useNodePositions(nodes: ClusterNode[]): Map<string, PositionPair> {
  const [registry] = useState(() => new PositionRegistry());
  const positions = registry.ensure(nodes);
  useEffect(() => registry.sync(nodes), [registry, nodes]);
  return positions;
}
