import type { SharedValue } from 'react-native-reanimated';

export interface PositionPair {
  x: SharedValue<number>;
  y: SharedValue<number>;
}

/**
 * Where the comet trail's head is, how strong it is (0 to 1) and how big the
 * dragged node is. Written by the node being dragged, read by the trail.
 */
export interface TrailValues {
  x: SharedValue<number>;
  y: SharedValue<number>;
  energy: SharedValue<number>;
  radius: SharedValue<number>;
  /** Bumped at the start of each drag so the trail restarts at the node. */
  restart: SharedValue<number>;
}

export interface CameraValues {
  ox: SharedValue<number>;
  oy: SharedValue<number>;
  scale: SharedValue<number>;
}
