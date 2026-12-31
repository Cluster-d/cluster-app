import React from 'react';
import Svg, { Line, Rect } from 'react-native-svg';

import { nodeLook, useTheme, type Theme } from '../theme';

/** The Cluster·d mark: a centre idea with three satellites, drawn in the theme's style. */
export default function Logo({ size = 36, theme }: { size?: number; theme?: Theme }) {
  const current = useTheme();
  const t = theme ?? current;
  const c = size / 2;
  const stroke = size * 0.05;
  const sats = [
    { a: -90, slot: 1 },
    { a: 30, slot: 0 },
    { a: 150, slot: 9 },
  ].map((s) => ({
    ...s,
    x: c + Math.cos((s.a * Math.PI) / 180) * size * 0.36,
    y: c + Math.sin((s.a * Math.PI) / 180) * size * 0.36,
  }));
  const blob = (key: string, x: number, y: number, r: number, slot: number, depth: number) => {
    const look = nodeLook(t, t.palette[slot].hex, depth);
    return (
      <Rect
        key={key}
        x={x - r}
        y={y - r}
        width={r * 2}
        height={r * 2}
        rx={look.corner(r)}
        fill={look.fill}
        stroke={look.borderWidth ? look.borderColor : 'none'}
        strokeWidth={look.borderWidth ? stroke : 0}
      />
    );
  };
  return (
    <Svg
      width={size}
      height={size}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {sats.map((s) => (
        <Line
          key={s.a}
          x1={c}
          y1={c}
          x2={s.x}
          y2={s.y}
          stroke={t.link.color === 'ink' ? t.colors.ink : t.palette[s.slot].hex}
          strokeWidth={stroke}
        />
      ))}
      {blob('centre', c, c, size * 0.2, 2, 0)}
      {sats.map((s) => blob(`d${s.a}`, s.x, s.y, size * 0.11, s.slot, 1))}
    </Svg>
  );
}
