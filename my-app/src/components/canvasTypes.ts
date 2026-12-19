import type { SharedValue } from 'react-native-reanimated';

export interface PositionPair {
  x: SharedValue<number>;
  y: SharedValue<number>;
}

export interface CameraValues {
  ox: SharedValue<number>;
  oy: SharedValue<number>;
  scale: SharedValue<number>;
}
