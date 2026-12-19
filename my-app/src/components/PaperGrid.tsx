import React, { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { colors } from '../theme';

export const GRID_CELL = 28;

interface Props {
  width: number;
  height: number;
  /** When given, the dots slide with the canvas as it pans. */
  ox?: SharedValue<number>;
  oy?: SharedValue<number>;
}

/** Warm paper with a faint dot grid. */
function PaperGrid({ width, height, ox, oy }: Props) {
  // Unique per instance: on the web, two screens can be in the page at once.
  const patternId = `dots-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const slide = useAnimatedStyle(() => {
    if (!ox || !oy) return {};
    const wrap = (v: number) => (((v % GRID_CELL) + GRID_CELL) % GRID_CELL) - GRID_CELL;
    return { transform: [{ translateX: wrap(ox.value) }, { translateY: wrap(oy.value) }] };
  });
  if (!width || !height) return <View style={[StyleSheet.absoluteFill, styles.paper]} pointerEvents="none" />;
  const w = width + GRID_CELL * 2;
  const h = height + GRID_CELL * 2;
  return (
    <View style={[StyleSheet.absoluteFill, styles.paper]} pointerEvents="none">
      <Animated.View style={[styles.layer, { width: w, height: h }, slide]}>
        <Svg width={w} height={h}>
          <Defs>
            <Pattern
              id={patternId}
              x="0"
              y="0"
              width={GRID_CELL}
              height={GRID_CELL}
              patternUnits="userSpaceOnUse"
            >
              <Circle cx={GRID_CELL / 2} cy={GRID_CELL / 2} r={1.2} fill={colors.grid} />
            </Pattern>
          </Defs>
          <Rect x="0" y="0" width={w} height={h} fill={`url(#${patternId})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

export default memo(PaperGrid);

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.bg, overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, top: 0 },
});
