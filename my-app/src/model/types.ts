/** One idea on the canvas. A node without a parent is the centre of a cluster. */
export interface ClusterNode {
  id: string;
  label: string;
  /** Hex colour, `#rrggbb`. */
  color: string;
  parentId: string | null;
  /** Centre of the node in canvas coordinates. */
  x: number;
  y: number;
  /** When true, this node's children (and everything under them) are hidden. */
  collapsed: boolean;
  /** Optional longer note shown in the outline and the edit sheet. */
  note?: string;
}

/** A single mind map: one canvas that can hold several clusters. */
export interface ClusterMap {
  id: string;
  title: string;
  nodes: Record<string, ClusterNode>;
  createdAt: number;
  updatedAt: number;
}

export interface OutlineRow {
  id: string;
  label: string;
  depth: number;
  color: string;
  childCount: number;
  collapsed: boolean;
  note?: string;
}
