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
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '../lib/haptics';
import type { ClusterNode } from '../model/types';
import { nodeLook, useStyles, useTheme, type Theme } from '../theme';
import { EASE_OUT, motion } from '../theme/motion';
import type { CameraValues, PositionPair, TrailValues } from './canvasTypes';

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
  /** When the theme has comet trails, the trail this node feeds while dragged. */
  trail?: TrailValues;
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
  trail,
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
      if (trail) {
        trail.x.set(position.x.get());
        trail.y.set(position.y.get());
        trail.radius.set(radius);
        trail.restart.set(trail.restart.get() + 1);
        trail.energy.set(withTiming(1, motion.quick));
      }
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
      if (trail) {
        trail.x.set(position.x.get());
        trail.y.set(position.y.get());
      }
    },
    onDeactivate: () => {
      lift.set(withTiming(1, motion.quick));
      // The tail keeps flying in after the node lands, then fades.
      if (trail) trail.energy.set(withTiming(0, { duration: 700, easing: EASE_OUT }));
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
    // A node being dragged rides above the others.
    zIndex: lift.value > 1.001 ? 10 : 0,
    opacity: appear.value,
  }));

  const veilStyle = useAnimatedStyle(() => ({ opacity: dim.value * 0.7 }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value,
    transform: [{ scale: 0.92 + ring.value * 0.08 }],
  }));

  const t = useTheme();
  const styles = useStyles(makeStyles);
  const look = useMemo(() => nodeLook(t, node.color, depth), [t, node.color, depth]);

  const size = radius * 2;
  const fontSize = labelFontSize(node.label, radius, depth);
  const outline = look.borderWidth;
  const corner = look.corner(radius);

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
            backgroundColor: look.fill,
            borderWidth: outline,
            borderColor: look.borderColor,
            borderStyle: look.borderStyle,
            borderRadius: corner,
            boxShadow: look.shadow,
          },
          style,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: size + 16,
              height: size + 16,
              left: -8 - outline,
              top: -8 - outline,
              borderRadius: look.corner(radius + 8),
            },
            ringStyle,
          ]}
        />
        <Text
          numberOfLines={3}
          style={[
            styles.label,
            {
              color: look.label,
              lineHeight: fontSize * 1.12,
              maxWidth: size * 0.8,
              fontFamily:
                t.node.labelFont === 'display'
                  ? t.fonts.displayHeavy
                  : depth === 0
                    ? t.fonts.displayHeavy
                    : t.fonts.bodyBold,
              fontSize: t.node.labelFont === 'display' ? fontSize * 1.25 : fontSize,
            },
          ]}
        >
          {node.label}
        </Text>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.veil,
            {
              left: -outline - 1,
              top: -outline - 1,
              right: -outline - 1,
              bottom: -outline - 1,
              borderRadius: look.corner(radius + 1),
            },
            veilStyle,
          ]}
        />
        {hiddenCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>+{hiddenCount}</Text>
          </View>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

export default memo(NodeOrb);

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    orb: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    ring: {
      position: 'absolute',
      borderWidth: Math.max(2, t.chrome.line),
      borderColor: t.node.ring,
      borderStyle: t.node.ringStyle,
    },
    veil: { position: 'absolute', backgroundColor: t.colors.bg },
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
      borderRadius: t.chrome.radius.pill ? 11 : 0,
      backgroundColor: t.colors.ink,
      borderWidth: 2,
      borderColor: t.colors.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      color: t.colors.bg,
      fontFamily: t.fonts.bodyBold,
      fontSize: 11,
    },
  });
