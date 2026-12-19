import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '../theme';

/** Deterministic pseudo-random numbers, so the sky looks the same every launch. */
export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Props {
  width: number;
  height: number;
  density?: number;
}

/** The night sky behind the canvas: a soft glow and a scatter of faint stars. */
function StarField({ width, height, density = 1 }: Props) {
  const stars = useMemo(() => {
    const rand = seededRandom(7);
    const count = Math.round(((width * height) / 9000) * density);
    return Array.from({ length: Math.min(count, 260) }, () => ({
      x: rand() * width,
      y: rand() * height,
      r: rand() < 0.08 ? 1.4 : 0.4 + rand() * 0.7,
      o: 0.15 + rand() * 0.55,
    }));
  }, [width, height, density]);

  if (!width || !height) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="sky" cx="50%" cy="38%" rx="75%" ry="65%">
            <Stop offset="0" stopColor={colors.bgGlow} stopOpacity="1" />
            <Stop offset="0.55" stopColor={colors.bg} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.bgDeep} stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#sky)" />
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe6ff" opacity={s.o} />
        ))}
      </Svg>
    </View>
  );
}

export default memo(StarField);
