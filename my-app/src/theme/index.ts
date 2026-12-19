/**
 * "Night sky" design tokens. The canvas is the dark between stars; nodes are
 * the stars, lit in the blue-white of the Pleiades' reflection nebula and a
 * few warmer star colours.
 */
export const colors = {
  bg: '#070b1a',
  bgDeep: '#03050d',
  bgGlow: '#121a44',
  surface: 'rgba(22, 28, 60, 0.82)',
  surfaceSolid: '#141a38',
  surfaceRaised: '#1c2350',
  border: 'rgba(170, 190, 255, 0.16)',
  borderStrong: 'rgba(170, 190, 255, 0.32)',
  text: '#eef1ff',
  textDim: '#a3abd1',
  textMuted: '#6b739a',
  accent: '#8ab4ff',
  accentInk: '#06102a',
  danger: '#ff6b81',
  dangerInk: '#2a0610',
  link: 'rgba(200, 214, 255, 0.55)',
  grid: 'rgba(170, 190, 255, 0.09)',
} as const;

/** Node colours to choose from: a range of star and nebula hues. */
export const palette = [
  { name: 'Pleiades blue', hex: '#8ab4ff' },
  { name: 'Periwinkle', hex: '#7c8cff' },
  { name: 'Nebula violet', hex: '#c3a6ff' },
  { name: 'Rose', hex: '#ff8fb1' },
  { name: 'Coral', hex: '#ff9d6b' },
  { name: 'Amber', hex: '#ffc46b' },
  { name: 'Chartreuse', hex: '#dff07a' },
  { name: 'Aurora', hex: '#5ee0c1' },
  { name: 'Cyan', hex: '#6fd3ff' },
  { name: 'Starlight', hex: '#eef1ff' },
] as const;

export const DEFAULT_NODE_COLOR = palette[0].hex;

/** Cycle through the palette so each new cluster gets its own colour. */
export function nextClusterColor(usedCount: number): string {
  return palette[usedCount % palette.length].hex;
}

export const fonts = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  body: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
export const space = (n: number) => n * 4;
