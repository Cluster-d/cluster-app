import React, { memo, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  useExclusiveGestures,
  useLongPressGesture,
  usePanGesture,
  useTapGesture,
  GestureDetector,
  type PanGestureConfig,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '../lib/haptics';
import { darken, lighten, readableTextColor, withAlpha } from '../model/color';
import type { ClusterNode } from '../model/types';
import { colors, fonts } from '../theme';
import { motion } from '../theme/motion';
import type { CameraValues, PositionPair } from './canvasTypes';

type AnyGesture = NonNullable<PanGestureConfig['block']>;

/** Offset of canvas (0, 0) inside the big world view, so negative positions work. */
export const WORLD_OFFSET = 10000;

/** Font size that keeps a label inside its orb. Exported for tests. */
export function labelFontSize(label: string, radius: number, depth: number): number {
  const base = depth === 0 ? radius * 0.34 : radius * 0.3;
  const longest = Math.max(...label.split(' ').map((w) => w.length), 1);
  const byWord = (radius * 1.55) / (longest * 0.58);
  const byLength = label.length > 12 ? base * Math.sqrt(12 / label.length) : base;
  return Math.max(9, Math.round(Math.min(base, byWord, byLength) * 10) / 10);
}

interface Props {
  node: ClusterNode;
  depth: number;
  radius: number;
  position: PositionPair;
  /** Ids and positions that move with this node when dragged: itself and its branch. */
  moverIds: string[];
  movers: PositionPair[];
  selected: boolean;
  dimmed: boolean;
  hiddenCount: number;
  camera: CameraValues;
  canvasGesture: AnyGesture;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onCommitMove: (ids: string[], xs: number[], ys: number[]) => void;
}

function NodeOrb({
  node,
  depth,
  radius,
  position,
  moverIds,
  movers,
  selected,
  dimmed,
  hiddenCount,
  camera,
  canvasGesture,
  onSelect,
  onToggle,
  onEdit,
  onCommitMove,
}: Props) {
  const lift = useSharedValue(1);
  const appear = useSharedValue(0);
  const ring = useSharedValue(selected ? 1 : 0);
  const dim = useSharedValue(dimmed ? 1 : 0);

  useEffect(() => {
    appear.set(withTiming(1, motion.base));
  }, [appear]);
  useEffect(() => {
    ring.set(withTiming(selected ? 1 : 0, motion.quick));
  }, [selected, ring]);
  useEffect(() => {
    dim.set(withTiming(dimmed ? 1 : 0, motion.base));
  }, [dimmed, dim]);

  const id = node.id;

  const pan = usePanGesture({
    minDistance: 4,
    maxPointers: 1,
    block: canvasGesture,
    onActivate: () => {
      lift.set(withTiming(1.06, motion.quick));
      scheduleOnRN(haptics.light);
      scheduleOnRN(onSelect, id);
    },
    onUpdate: (e) => {
      const s = camera.scale.value;
      const dx = e.changeX / s;
      const dy = e.changeY / s;
      for (let i = 0; i < movers.length; i++) {
        movers[i].x.set(movers[i].x.get() + dx);
        movers[i].y.set(movers[i].y.get() + dy);
      }
    },
    onDeactivate: () => {
      lift.set(withTiming(1, motion.quick));
      const xs: number[] = [];
      const ys: number[] = [];
      for (let i = 0; i < movers.length; i++) {
        xs.push(movers[i].x.get());
        ys.push(movers[i].y.get());
      }
      scheduleOnRN(onCommitMove, moverIds, xs, ys);
    },
  });

  const hold = useLongPressGesture({
    minDuration: 420,
    block: canvasGesture,
    onActivate: () => {
      scheduleOnRN(haptics.medium);
      scheduleOnRN(onEdit, id);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    block: canvasGesture,
    onActivate: () => {
      scheduleOnRN(haptics.tap);
      scheduleOnRN(onToggle, id);
    },
  });

  const tap = useTapGesture({
    block: canvasGesture,
    onActivate: () => {
      scheduleOnRN(haptics.tap);
      scheduleOnRN(onSelect, id);
    },
  });

  const gesture = useExclusiveGestures(pan, hold, doubleTap, tap);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: position.x.value },
      { translateY: position.y.value },
      { scale: (0.9 + appear.value * 0.1) * lift.value * (1 + ring.value * 0.05) },
    ],
    opacity: appear.value,
  }));

  const veilStyle = useAnimatedStyle(() => ({ opacity: dim.value * 0.62 }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value,
    transform: [{ scale: 0.92 + ring.value * 0.08 }],
  }));

  const palette = useMemo(
    () => ({
      hi: lighten(node.color, 0.55),
      mid: node.color,
      lo: darken(node.color, 0.42),
      rim: lighten(node.color, 0.3),
      glow: withAlpha(node.color, depth === 0 ? 0.6 : 0.42),
      text: readableTextColor(node.color),
    }),
    [node.color, depth],
  );

  const size = radius * 2;
  const fontSize = labelFontSize(node.label, radius, depth);
  const gradId = `g_${id}`;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        testID={`node-${id}`}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${node.label}${hiddenCount ? `, ${hiddenCount} hidden` : ''}`}
        accessibilityHint="Tap to select, double-tap to fold or unfold, hold to edit"
        accessibilityState={{ selected }}
        style={[
          styles.orb,
          {
            left: WORLD_OFFSET - radius,
            top: WORLD_OFFSET - radius,
            width: size,
            height: size,
            borderRadius: radius,
            boxShadow: `0 0 ${Math.round(radius * 0.7)}px ${palette.glow}`,
          },
          style,
        ]}
      >
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id={gradId} cx="38%" cy="32%" rx="70%" ry="70%" fx="34%" fy="28%">
              <Stop offset="0" stopColor={palette.hi} />
              <Stop offset="0.45" stopColor={palette.mid} />
              <Stop offset="1" stopColor={palette.lo} />
            </RadialGradient>
          </Defs>
          <Circle cx={radius} cy={radius} r={radius - 0.5} fill={`url(#${gradId})`} />
          <Circle
            cx={radius}
            cy={radius}
            r={radius - 1}
            fill="none"
            stroke={palette.rim}
            strokeOpacity={0.55}
            strokeWidth={1}
          />
        </Svg>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            { width: size + 14, height: size + 14, borderRadius: radius + 7, left: -7, top: -7 },
            ringStyle,
          ]}
        />
        <Text
          numberOfLines={3}
          style={[
            styles.label,
            {
              color: palette.text,
              fontSize,
              lineHeight: fontSize * 1.12,
              maxWidth: size * 0.8,
              fontFamily: depth === 0 ? fonts.displayHeavy : fonts.bodyBold,
            },
          ]}
        >
          {node.label}
        </Text>
        <Animated.View pointerEvents="none" style={[styles.veil, { borderRadius: radius }, veilStyle]} />
        {hiddenCount > 0 && (
          <View style={[styles.badge, { borderColor: palette.mid }]}>
            <Text style={styles.badgeText}>+{hiddenCount}</Text>
          </View>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

export default memo(NodeOrb);

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.text,
    borderStyle: 'solid',
  },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: colors.bg },
  label: {
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  badge: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    minWidth: 28,
    paddingHorizontal: 6,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceSolid,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
  },
});
