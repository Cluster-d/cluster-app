import { mix, readableTextColor } from '../model/color';
import { resolveColor, type Theme } from './themes';

/** Corner radius as a share of the node's half-width, per shape. */
export const SHAPE_ROUNDNESS: Record<Theme['node']['shape'], number> = {
  circle: 1,
  squircle: 0.42,
  rounded: 0.18,
  square: 0,
};

export interface NodeLook {
  fill: string;
  borderColor: string;
  borderWidth: number;
  borderStyle: 'solid' | 'dashed';
  /** Corner radius for a node of half-width `r`. */
  corner: (r: number) => number;
  label: string;
  shadow: string | undefined;
}

/** How a node with stored colour `stored` looks at `depth` under `theme`. Pure, for tests. */
export function nodeLook(theme: Theme, stored: string, depth: number): NodeLook {
  const color = resolveColor(stored, theme);
  const fill = theme.node.fill === 'tint' ? mix(theme.colors.bg, color, 0.22) : color;
  const borderWidth = theme.node.border === 'none' ? 0 : theme.node.borderWidth(depth);
  const borderColor = theme.node.border === 'ink' ? theme.colors.ink : color;
  const label =
    theme.node.label === 'auto'
      ? theme.dark
        ? readableTextColor(fill, theme.colors.bg, theme.colors.text)
        : readableTextColor(fill, theme.colors.text, '#ffffff')
      : theme.node.label;
  const k = SHAPE_ROUNDNESS[theme.node.shape];
  return {
    fill,
    borderColor,
    borderWidth,
    borderStyle: theme.node.borderStyle,
    corner: (r) => r * k,
    label,
    shadow: theme.node.shadow(color, depth),
  };
}

/** Corner radius for a small colour dot or chip of the given size, matching the node shape. */
export function dotRadius(theme: Theme, size: number): number {
  return (size / 2) * SHAPE_ROUNDNESS[theme.node.shape];
}
