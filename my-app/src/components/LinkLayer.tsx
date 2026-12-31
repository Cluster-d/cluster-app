import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors } from '../theme';
import type { CameraValues, PositionPair } from './canvasTypes';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface LinkSpec {
  id: string;
  from: PositionPair;
  to: PositionPair;
  color: string;
  dimmed?: boolean;
  /** Half-widths of the parent and child blocks, in canvas points. */
  r1?: number;
  r2?: number;
}

/**
 * A Mondrian line from parent to child: only horizontal and vertical runs,
 * stepping once halfway along the longer axis. When the two blocks overlap
 * enough on one axis (`r1`, `r2` are their half-widths), the line runs straight
 * across with no step at all. Exported for tests.
 */
export function elbowPath(x1: number, y1: number, x2: number, y2: number, r1 = 0, r2 = 0): string {
  'worklet';
  const r = (n: number) => Math.round(n * 10) / 10;
  const slack = Math.min(r1, r2) * 0.7;
  if (Math.abs(y2 - y1) <= slack) {
    const y = (y1 + y2) / 2;
    return `M ${r(x1)} ${r(y)} H ${r(x2)}`;
  }
  if (Math.abs(x2 - x1) <= slack) {
    const x = (x1 + x2) / 2;
    return `M ${r(x)} ${r(y1)} V ${r(y2)}`;
  }
  if (Math.abs(x2 - x1) >= Math.abs(y2 - y1)) {
    const mx = (x1 + x2) / 2;
    return `M ${r(x1)} ${r(y1)} H ${r(mx)} V ${r(y2)} H ${r(x2)}`;
  }
  const my = (y1 + y2) / 2;
  return `M ${r(x1)} ${r(y1)} V ${r(my)} H ${r(x2)} V ${r(y2)}`;
}

function Link({ from, to, dimmed, r1 = 0, r2 = 0, camera }: Omit<LinkSpec, 'id'> & { camera: CameraValues }) {
  const line = useAnimatedProps(() => {
    const s = camera.scale.value;
    return {
      d: elbowPath(
        from.x.value * s + camera.ox.value,
        from.y.value * s + camera.oy.value,
        to.x.value * s + camera.ox.value,
        to.y.value * s + camera.oy.value,
        r1 * s,
        r2 * s,
      ),
      strokeWidth: Math.max(2, 4 * s),
    };
  });
  return (
    <AnimatedPath
      animatedProps={line}
      stroke={colors.ink}
      strokeOpacity={dimmed ? 0.15 : 1}
      fill="none"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
  );
}

const MemoLink = memo(Link);

interface Props {
  links: LinkSpec[];
  camera: CameraValues;
  width: number;
  height: number;
}

/** The black lines between nodes. Drawn in screen space under the nodes. */
function LinkLayer({ links, camera, width, height }: Props) {
  if (!width || !height) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        {links.map((l) => (
          <MemoLink
            key={l.id}
            from={l.from}
            to={l.to}
            color={l.color}
            dimmed={l.dimmed}
            r1={l.r1}
            r2={l.r2}
            camera={camera}
          />
        ))}
      </Svg>
    </View>
  );
}

export default memo(LinkLayer);
