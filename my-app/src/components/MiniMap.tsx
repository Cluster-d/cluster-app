import React, { memo, useMemo } from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

import { boundsOf, depthOf, nodeRadius, visibleNodes } from '../model/graph';
import type { ClusterMap } from '../model/types';

interface Props {
  map: ClusterMap;
  width: number;
  height: number;
}

/** A tiny static constellation of a map, for the home screen cards. */
function MiniMap({ map, width, height }: Props) {
  const shapes = useMemo(() => {
    const nodes = visibleNodes(map);
    const b = boundsOf(nodes, map);
    if (!b) return null;
    const pad = 10;
    const s = Math.min(
      (width - pad * 2) / Math.max(1, b.maxX - b.minX),
      (height - pad * 2) / Math.max(1, b.maxY - b.minY),
      0.35,
    );
    const ox = width / 2 - ((b.minX + b.maxX) / 2) * s;
    const oy = height / 2 - ((b.minY + b.maxY) / 2) * s;
    const pos = (x: number, y: number) => ({ x: x * s + ox, y: y * s + oy });
    return {
      lines: nodes
        .filter((n) => n.parentId && map.nodes[n.parentId])
        .map((n) => ({
          id: n.id,
          a: pos(map.nodes[n.parentId!].x, map.nodes[n.parentId!].y),
          b: pos(n.x, n.y),
          color: n.color,
        })),
      dots: nodes.map((n) => ({
        id: n.id,
        ...pos(n.x, n.y),
        r: Math.max(2, nodeRadius(depthOf(map, n.id)) * s),
        color: n.color,
      })),
    };
  }, [map, width, height]);

  return (
    <Svg width={width} height={height}>
      {shapes?.lines.map((l) => (
        <Line
          key={l.id}
          x1={l.a.x}
          y1={l.a.y}
          x2={l.b.x}
          y2={l.b.y}
          stroke={l.color}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      ))}
      {shapes?.dots.map((d) => (
        <Circle key={d.id} cx={d.x} cy={d.y} r={d.r} fill={d.color} />
      ))}
    </Svg>
  );
}

export default memo(MiniMap);
