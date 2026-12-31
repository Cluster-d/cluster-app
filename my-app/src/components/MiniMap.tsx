import React, { memo, useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

import { arcPath, curvePath, elbowPath } from './LinkLayer';

import { boundsOf, depthOf, nodeRadius, visibleNodes } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { nodeLook, resolveColor, useTheme, type Theme } from '../theme';

interface Props {
  map: ClusterMap;
  width: number;
  height: number;
  /** Draw in this theme instead of the current one (theme picker previews). */
  theme?: Theme;
}

/** A tiny static picture of a map, for the home screen cards. */
function MiniMap({ map, width, height, theme }: Props) {
  const current = useTheme();
  const t = theme ?? current;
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
        depth: depthOf(map, n.id),
        r: Math.max(2, nodeRadius(depthOf(map, n.id)) * s),
        color: n.color,
      })),
    };
  }, [map, width, height]);

  const style = t.link.style;
  return (
    <Svg width={width} height={height}>
      {shapes?.lines.map((l) => (
        <Path
          key={l.id}
          d={
            style === 'elbow'
              ? elbowPath(l.a.x, l.a.y, l.b.x, l.b.y)
              : style === 'curve'
                ? curvePath(l.a.x, l.a.y, l.b.x, l.b.y)
                : arcPath(l.a.x, l.a.y, l.b.x, l.b.y)
          }
          stroke={t.link.color === 'ink' ? t.colors.ink : resolveColor(l.color, t)}
          strokeOpacity={t.link.opacity}
          strokeWidth={Math.max(1.5, t.link.width / 2)}
          strokeDasharray={t.link.dash ? '3 3' : undefined}
          fill="none"
        />
      ))}
      {shapes?.dots.map((d) => {
        const look = nodeLook(t, d.color, d.depth);
        return (
          <Rect
            key={d.id}
            x={d.x - d.r}
            y={d.y - d.r}
            width={d.r * 2}
            height={d.r * 2}
            rx={look.corner(d.r)}
            fill={look.fill}
            stroke={look.borderWidth ? look.borderColor : t.colors.ink}
            strokeOpacity={look.borderWidth ? 1 : 0.18}
            strokeWidth={look.borderWidth ? Math.min(2, look.borderWidth) : 1}
            strokeDasharray={look.borderStyle === 'dashed' ? '2 2' : undefined}
          />
        );
      })}
    </Svg>
  );
}

export default memo(MiniMap);
