import React, { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useTheme } from '../theme';

interface Props {
  width?: number;
  height?: number;
  /** When given, the pattern slides with the canvas as it pans. */
  ox?: SharedValue<number>;
  oy?: SharedValue<number>;
}

/** The canvas ground: plain, a dot grid or drafting squares, depending on the theme. */
function PaperGrid({ width = 0, height = 0, ox, oy }: Props) {
  const t = useTheme();
  const { kind, color, cell } = t.ground;
  // Unique per instance: on the web, two screens can be in the page at once.
  const patternId = `ground-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const slide = useAnimatedStyle(() => {
    if (!ox || !oy) return {};
    const wrap = (v: number) => (((v % cell) + cell) % cell) - cell;
    return { transform: [{ translateX: wrap(ox.value) }, { translateY: wrap(oy.value) }] };
  });
  const paper = [StyleSheet.absoluteFill, styles.paper, { backgroundColor: t.colors.bg }];
  if (kind === 'plain' || !width || !height) return <View style={paper} pointerEvents="none" />;
  const w = width + cell * 2;
  const h = height + cell * 2;
  return (
    <View style={paper} pointerEvents="none" testID="ground-pattern">
      <Animated.View style={[styles.layer, { width: w, height: h }, slide]}>
        <Svg width={w} height={h}>
          <Defs>
            <Pattern id={patternId} x="0" y="0" width={cell} height={cell} patternUnits="userSpaceOnUse">
              {kind === 'dots' ? (
                <Circle cx={cell / 2} cy={cell / 2} r={1.2} fill={color} />
              ) : (
                <Path d={`M ${cell} 0 L 0 0 0 ${cell}`} stroke={color} strokeWidth={1} fill="none" />
              )}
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
  paper: { overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, top: 0 },
});
