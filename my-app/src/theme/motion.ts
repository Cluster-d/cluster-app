import { Easing } from 'react-native-reanimated';

/** Smooth ease-out with no overshoot. The app uses no springs, so nothing bounces. */
export const EASE_OUT = Easing.out(Easing.cubic);

export const motion = {
  quick: { duration: 160, easing: EASE_OUT },
  base: { duration: 220, easing: EASE_OUT },
  glide: { duration: 380, easing: EASE_OUT },
} as const;
