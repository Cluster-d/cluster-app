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
}

/** Gentle arc from parent to child, in screen space. Exported for tests. */
export function arcPath(x1: number, y1: number, x2: number, y2: number, bend = 0.14): string {
  'worklet';
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const cx = mx - (y2 - y1) * bend;
  const cy = my + (x2 - x1) * bend;
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M ${r(x1)} ${r(y1)} Q ${r(cx)} ${r(cy)} ${r(x2)} ${r(y2)}`;
}

function Link({ from, to, dimmed, camera }: Omit<LinkSpec, 'id'> & { camera: CameraValues }) {
  const line = useAnimatedProps(() => {
    const s = camera.scale.value;
    return {
      d: arcPath(
        from.x.value * s + camera.ox.value,
        from.y.value * s + camera.oy.value,
        to.x.value * s + camera.ox.value,
        to.y.value * s + camera.oy.value,
      ),
      strokeWidth: Math.max(1.5, 2.5 * s),
    };
  });
  return (
    <AnimatedPath
      animatedProps={line}
      stroke={colors.ink}
      strokeOpacity={dimmed ? 0.18 : 1}
      fill="none"
      strokeLinecap="round"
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

/** The ink lines between nodes. Drawn in screen space under the nodes. */
function LinkLayer({ links, camera, width, height }: Props) {
  if (!width || !height) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        {links.map((l) => (
          <MemoLink key={l.id} from={l.from} to={l.to} color={l.color} dimmed={l.dimmed} camera={camera} />
        ))}
      </Svg>
    </View>
  );
}

export default memo(LinkLayer);
