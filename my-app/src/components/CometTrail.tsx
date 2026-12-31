import React, { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import type { TrailValues } from './canvasTypes';
import { WORLD_OFFSET } from './NodeOrb';

/** How many points of recent history the tail keeps. */
export const TRAIL_POINTS = 28;

/**
 * Push the head onto a flat [x0, y0, x1, y1, …] history and drop the oldest
 * point. Pure so it can be tested; runs on the UI thread each frame.
 */
export function pushTrailPoint(history: number[], x: number, y: number, points = TRAIL_POINTS): number[] {
  'worklet';
  const next = new Array<number>(points * 2);
  next[0] = x;
  next[1] = y;
  for (let i = 1; i < points; i++) {
    next[i * 2] = history[(i - 1) * 2] ?? x;
    next[i * 2 + 1] = history[(i - 1) * 2 + 1] ?? y;
  }
  return next;
}

/** A history with every point at (x, y): a trail with no length yet. */
export function freshTrail(x: number, y: number, points = TRAIL_POINTS): number[] {
  'worklet';
  const out = new Array<number>(points * 2);
  for (let i = 0; i < points; i++) {
    out[i * 2] = x;
    out[i * 2 + 1] = y;
  }
  return out;
}

/** Size and brightness of tail point `i`: biggest and brightest next to the node. */
export function trailFalloff(i: number, points = TRAIL_POINTS) {
  'worklet';
  const t = i / (points - 1);
  return { scale: Math.max(0.08, (1 - t) ** 1.2), opacity: (1 - t) ** 1.6 };
}

interface DotProps {
  index: number;
  history: SharedValue<number[]>;
  trail: TrailValues;
  color: string;
}

/** One piece of the tail: a rounded streak from point `index` to the point before it. */
const TrailSegment = memo(function TrailSegment({ index, history, trail, color }: DotProps) {
  const style = useAnimatedStyle(() => {
    const h = history.value;
    const x1 = h[(index - 1) * 2] ?? 0;
    const y1 = h[(index - 1) * 2 + 1] ?? 0;
    const x2 = h[index * 2] ?? x1;
    const y2 = h[index * 2 + 1] ?? y1;
    const { scale, opacity } = trailFalloff(index);
    const thick = Math.max(2, trail.radius.value * 1.7 * scale);
    const len = Math.hypot(x2 - x1, y2 - y1) + thick * 0.5;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    return {
      width: len,
      height: thick,
      borderRadius: thick / 2,
      opacity: opacity * 0.6 * trail.energy.value,
      transform: [
        { translateX: (x1 + x2) / 2 - len / 2 },
        { translateY: (y1 + y2) / 2 - thick / 2 },
        { rotate: `${angle}rad` },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.dot, { backgroundColor: color, boxShadow: `0 0 14px ${color}` }, style]}
    />
  );
});

/** A speck of dust thrown off to the side of the tail. */
const TrailSpark = memo(function TrailSpark({ index, history, trail, color }: DotProps) {
  const style = useAnimatedStyle(() => {
    const h = history.value;
    const x = h[index * 2] ?? 0;
    const y = h[index * 2 + 1] ?? 0;
    const px = (h[index * 2 + 2] ?? x) - x;
    const py = (h[index * 2 + 3] ?? y) - y;
    const len = Math.hypot(px, py) || 1;
    const r = trail.radius.value;
    const { opacity } = trailFalloff(index);
    const side = Math.sin(index * 12.9898) * r * (0.5 + (1.4 * index) / TRAIL_POINTS);
    const size = Math.max(2, r * 0.14 * (1.3 - index / TRAIL_POINTS));
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
      opacity: opacity * trail.energy.value,
      transform: [
        { translateX: x + (-py / len) * side - size / 2 },
        { translateY: y + (px / len) * side - size / 2 },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.dot, { backgroundColor: color, boxShadow: `0 0 6px ${color}` }, style]}
    />
  );
});

interface Props {
  trail: TrailValues;
  color: string;
}

/**
 * A comet's tail behind the node being dragged: a glowing streak that
 * tapers and fades along the node's recent path, with specks of dust to the
 * sides. It lives in world
 * coordinates under the nodes, and does nothing when no node has moved.
 */
function CometTrail({ trail, color }: Props) {
  const history = useSharedValue<number[]>(freshTrail(0, 0));
  const seen = useSharedValue(-1);

  useFrameCallback(() => {
    'worklet';
    if (seen.value !== trail.restart.value) {
      seen.value = trail.restart.value;
      history.value = freshTrail(trail.x.value, trail.y.value);
      return;
    }
    if (trail.energy.value <= 0.001) return;
    history.value = pushTrailPoint(history.value, trail.x.value, trail.y.value);
  });

  const dots = [];
  for (let i = TRAIL_POINTS - 1; i >= 1; i--) {
    dots.push(<TrailSegment key={`t${i}`} index={i} history={history} trail={trail} color={color} />);
    if (i % 2 === 0) {
      dots.push(<TrailSpark key={`s${i}`} index={i} history={history} trail={trail} color={color} />);
    }
  }
  return (
    <Animated.View pointerEvents="none" style={styles.layer} testID="comet-trail">
      {dots}
    </Animated.View>
  );
}

export default memo(CometTrail);

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: WORLD_OFFSET, top: WORLD_OFFSET, width: 0, height: 0 },
  dot: { position: 'absolute', left: 0, top: 0 },
});
