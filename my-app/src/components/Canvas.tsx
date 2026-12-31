import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useNodePositions } from '../hooks/useNodePositions';
import { fitCamera, screenToWorld, zoomAround, type Camera, type Insets } from '../lib/camera';
import { boundsOf, depthOf, descendantIds, hiddenCount, nodeRadius, visibleNodes } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { useTheme } from '../theme';
import type { CameraValues, TrailValues } from './canvasTypes';
import LinkLayer, { type LinkSpec } from './LinkLayer';
import NodeOrb, { WORLD_OFFSET } from './NodeOrb';
import CometTrail from './CometTrail';
import PaperGrid from './PaperGrid';

export interface CanvasHandle {
  fit: (animated?: boolean) => void;
  zoomBy: (factor: number) => void;
  /** Canvas coordinates at the middle of the visible area. */
  viewportCenter: () => { x: number; y: number };
  focus: (id: string) => void;
}

interface Props {
  map: ClusterMap;
  selectedId: string | null;
  /** Space taken by floating bars, so "fit" keeps nodes clear of them. */
  insets: Insets;
  onSelect: (id: string | null) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onMove: (positions: Record<string, { x: number; y: number }>) => void;
  onBackgroundDoubleTap: (point: { x: number; y: number }) => void;
  ref?: React.Ref<CanvasHandle>;
}

const TIMING = { duration: 420 };

export default function Canvas({
  map,
  selectedId,
  insets,
  onSelect,
  onToggle,
  onEdit,
  onMove,
  onBackgroundDoubleTap,
  ref,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const ox = useSharedValue(0);
  const oy = useSharedValue(0);
  const scale = useSharedValue(1);
  const camera: CameraValues = useMemo(() => ({ ox, oy, scale }), [ox, oy, scale]);
  const trailX = useSharedValue(0);
  const trailY = useSharedValue(0);
  const trailEnergy = useSharedValue(0);
  const trailRadius = useSharedValue(40);
  const trailRestart = useSharedValue(0);
  const trail: TrailValues = useMemo(
    () => ({ x: trailX, y: trailY, energy: trailEnergy, radius: trailRadius, restart: trailRestart }),
    [trailX, trailY, trailEnergy, trailRadius, trailRestart],
  );
  const t = useTheme();
  const comet = Boolean(t.effects?.comet);
  const didFit = useRef(false);
  const containerRef = useRef<React.ComponentRef<typeof View>>(null);

  const allNodes = useMemo(() => Object.values(map.nodes), [map.nodes]);
  const positions = useNodePositions(allNodes);
  const visible = useMemo(() => visibleNodes(map), [map]);

  const setCamera = useCallback(
    (cam: Camera, animated: boolean) => {
      if (animated) {
        ox.set(withTiming(cam.ox, TIMING));
        oy.set(withTiming(cam.oy, TIMING));
        scale.set(withTiming(cam.scale, TIMING));
      } else {
        ox.set(cam.ox);
        oy.set(cam.oy);
        scale.set(cam.scale);
      }
    },
    [ox, oy, scale],
  );

  const fit = useCallback(
    (animated = true) => {
      if (!size.width) return;
      setCamera(fitCamera(boundsOf(visible, map), size.width, size.height, insets), animated);
    },
    [size, visible, map, insets, setCamera],
  );

  // Frame the map once the canvas knows its size.
  useEffect(() => {
    if (size.width && !didFit.current) {
      didFit.current = true;
      fit(false);
    }
  }, [size, fit]);

  useImperativeHandle(
    ref,
    () => ({
      fit,
      zoomBy: (factor) => {
        const cam = zoomAround(
          { ox: ox.get(), oy: oy.get(), scale: scale.get() },
          factor,
          size.width / 2,
          (size.height + insets.top - insets.bottom) / 2,
        );
        setCamera(cam, true);
      },
      viewportCenter: () =>
        screenToWorld(
          { ox: ox.get(), oy: oy.get(), scale: scale.get() },
          size.width / 2,
          (size.height + insets.top - insets.bottom) / 2,
        ),
      focus: (id) => {
        const p = positions.get(id);
        const node = map.nodes[id];
        if (!node || !size.width) return;
        const x = p ? p.x.get() : node.x;
        const y = p ? p.y.get() : node.y;
        const s = Math.max(scale.get(), 0.9);
        const cy = (size.height + insets.top - insets.bottom) / 2;
        setCamera({ scale: s, ox: size.width / 2 - x * s, oy: cy - y * s }, true);
      },
    }),
    [fit, ox, oy, scale, size, insets, setCamera, positions, map.nodes],
  );

  // Desktop web: scroll to pan, pinch on a trackpad (or ctrl + scroll) to zoom.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = containerRef.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const cam = zoomAround(
          { ox: ox.get(), oy: oy.get(), scale: scale.get() },
          Math.max(0.8, Math.min(1.25, Math.exp(-e.deltaY * 0.004))),
          e.clientX - rect.left,
          e.clientY - rect.top,
        );
        setCamera(cam, false);
      } else {
        ox.set(ox.get() - e.deltaX);
        oy.set(oy.get() - e.deltaY);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [ox, oy, scale, setCamera]);

  // --- Background gestures: pan, pinch, tap to deselect, double-tap to add ---
  const pinchStart = useSharedValue({ scale: 1, ox: 0, oy: 0 });

  const pan = usePanGesture({
    minDistance: 2,
    onUpdate: (e) => {
      ox.set(ox.get() + e.changeX);
      oy.set(oy.get() + e.changeY);
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      pinchStart.set({ scale: scale.get(), ox: ox.get(), oy: oy.get() });
    },
    onUpdate: (e) => {
      const start = pinchStart.get();
      const next = Math.max(0.3, Math.min(2.5, start.scale * e.scale));
      const k = next / start.scale;
      scale.set(next);
      ox.set(e.focalX - (e.focalX - start.ox) * k);
      oy.set(e.focalY - (e.focalY - start.oy) * k);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      const p = screenToWorld({ ox: ox.get(), oy: oy.get(), scale: scale.get() }, e.x, e.y);
      scheduleOnRN(onBackgroundDoubleTap, p);
    },
  });

  const tap = useTapGesture({
    onActivate: () => {
      scheduleOnRN(onSelect, null);
    },
  });

  const background = useSimultaneousGestures(pan, pinch, useExclusiveGestures(doubleTap, tap));

  const worldStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: ox.value - WORLD_OFFSET * scale.value },
      { translateY: oy.value - WORLD_OFFSET * scale.value },
      { scale: scale.value },
    ],
  }));

  // --- Derived render data ---
  const selectedBranch = useMemo(() => {
    if (!selectedId || !map.nodes[selectedId]) return null;
    const set = new Set([selectedId, ...descendantIds(map, selectedId)]);
    let p = map.nodes[selectedId].parentId;
    while (p && !set.has(p)) {
      set.add(p);
      p = map.nodes[p]?.parentId ?? null;
    }
    return set;
  }, [map, selectedId]);

  const links: LinkSpec[] = useMemo(
    () =>
      visible
        .filter((n) => n.parentId && positions.has(n.parentId) && positions.has(n.id))
        .map((n) => ({
          id: n.id,
          from: positions.get(n.parentId!)!,
          to: positions.get(n.id)!,
          color: n.color,
          dimmed: Boolean(selectedBranch && !selectedBranch.has(n.id)),
          r1: nodeRadius(depthOf(map, n.parentId!)),
          r2: nodeRadius(depthOf(map, n.id)),
        })),
    [visible, positions, selectedBranch, map],
  );

  const commitMove = useCallback(
    (ids: string[], xs: number[], ys: number[]) => {
      const out: Record<string, { x: number; y: number }> = {};
      ids.forEach((id, i) => (out[id] = { x: xs[i], y: ys[i] }));
      onMove(out);
    },
    [onMove],
  );

  // Deepest first, so cluster centres are drawn on top of their branches.
  const ordered = useMemo(
    () => visible.map((n) => ({ node: n, depth: depthOf(map, n.id) })).sort((a, b) => b.depth - a.depth),
    [visible, map],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
  };

  return (
    <View ref={containerRef} style={styles.fill} onLayout={onLayout} testID="canvas">
      <PaperGrid width={size.width} height={size.height} ox={ox} oy={oy} />
      <GestureDetector gesture={background}>
        <View style={styles.fill}>
          <LinkLayer links={links} camera={camera} width={size.width} height={size.height} />
          <Animated.View style={[styles.world, worldStyle]} pointerEvents="box-none">
            {comet && <CometTrail trail={trail} color={t.colors.text} />}
            {ordered.map(({ node, depth }) => {
              const pos = positions.get(node.id);
              if (!pos) return null;
              const branch = [node.id, ...descendantIds(map, node.id)];
              return (
                <NodeOrb
                  key={node.id}
                  node={node}
                  depth={depth}
                  radius={nodeRadius(depth)}
                  position={pos}
                  moverIds={branch}
                  movers={branch.map((id) => positions.get(id)!).filter(Boolean)}
                  selected={node.id === selectedId}
                  dimmed={Boolean(selectedBranch && !selectedBranch.has(node.id))}
                  hiddenCount={hiddenCount(map, node.id)}
                  camera={camera}
                  trail={comet ? trail : undefined}
                  canvasGesture={background}
                  onSelect={onSelect}
                  onToggle={onToggle}
                  onEdit={onEdit}
                  onCommitMove={commitMove}
                />
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

const WORLD_SIZE = WORLD_OFFSET * 2;

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  world: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: WORLD_SIZE,
    height: WORLD_SIZE,
    transformOrigin: 'left top',
  },
});
