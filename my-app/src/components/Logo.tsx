import React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

import { colors, palette } from '../theme';

const INK = colors.ink;

/** The Cluster·d mark: a bright centre with three satellites. */
export default function Logo({ size = 36 }: { size?: number }) {
  const c = size / 2;
  const sats = [
    { a: -90, color: palette[1].hex },
    { a: 30, color: palette[0].hex },
    { a: 150, color: palette[9].hex },
  ].map((s) => ({
    ...s,
    x: c + Math.cos((s.a * Math.PI) / 180) * size * 0.36,
    y: c + Math.sin((s.a * Math.PI) / 180) * size * 0.36,
  }));
  return (
    <Svg
      width={size}
      height={size}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {sats.map((s) => (
        <Line key={s.a} x1={c} y1={c} x2={s.x} y2={s.y} stroke={INK} strokeWidth={size * 0.05} />
      ))}
      <Circle cx={c} cy={c} r={size * 0.2} fill={palette[2].hex} stroke={INK} strokeWidth={size * 0.05} />
      {sats.map((s) => (
        <Circle
          key={`d${s.a}`}
          cx={s.x}
          cy={s.y}
          r={size * 0.11}
          fill={s.color}
          stroke={INK}
          strokeWidth={size * 0.05}
        />
      ))}
    </Svg>
  );
}
